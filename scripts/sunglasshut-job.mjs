import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"
import { BaseScannerEngine, BLOCK_MESSAGE, photoTextBlocked, priceOf as markedPrice, withRetry } from "./scanners/engine.mjs"
import { pricedSale } from "./scanners/sale-end.mjs"

const engine = new BaseScannerEngine({
  store: "sunglasshut",
  homeUrl: "https://www.sunglasshut.com/",
})

const SOURCE_PREFIX = "sunglasshut:6097:"
const STORE_ID = "6097"
const GROUPED = "prod_live_sgh_en-us__grouped"
const UNGROUPED = "prod_live_sgh_en-us__ungrouped"
const ANGLES = [
  ["Front", "front"],
  ["Quarter", "quarter"],
  ["30", "quarter"],
  ["Side", "side"],
  ["Back", "back"],
  ["Closed", "closed"],
]
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/sgh-progress.json", import.meta.url)

function readEnv(name) {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
  const line = text.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`))
  const value = line?.slice(name.length + 1).trim()
  if (!value) throw new Error(`${name} is missing`)
  return value
}

function pause(ms) {
  const wait = ms + Math.floor(Math.random() * 600)
  return new Promise((resolve) => setTimeout(resolve, wait))
}

async function writeProgress(progress) {
  await mkdir(new URL("../data/", import.meta.url), { recursive: true })
  await writeFile(progressPath, `${JSON.stringify(progress)}\n`)
}

async function readProducts() {
  return JSON.parse(await readFile(productsPath, "utf8"))
}

async function writeProducts(products) {
  await writeFile(productsPath, `${JSON.stringify(products, null, 2)}\n`)
}

function hashGroup(group) {
  return createHash("sha256").update(group).digest("hex").slice(0, 12)
}

async function algolia(app, key, index, body) {
  return withRetry(async () => {
    const response = await fetch(`https://${app}-dsn.algolia.net/1/indexes/${encodeURIComponent(index)}/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Algolia-Application-Id": app,
        "X-Algolia-API-Key": key,
        Referer: "https://www.sunglasshut.com/",
        Origin: "https://www.sunglasshut.com",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    })
    await engine.noteAccess(response.status)
    if (!response.ok) throw new Error("catalog")
    return response.json()
  })
}

async function storeQty(upc) {
  if (!/^[0-9]{8,14}$/.test(upc)) return 0
  await pause(650)
  const body = [
    "zip=19702",
    "latitude=39.6796",
    "longitude=-75.6506",
    "city=Newark",
    "state=DE",
    "storeId=10152",
    "langId=-1",
    "searchTarget=FIS",
    "parent=.find-in-store-modal",
    `partnumbers[]=${upc}`,
    `partnumbers=${upc}`,
  ].join("&")
  const response = await fetch(
    "https://www.sunglasshut.com/webapp/wcs/stores/servlet/AjaxSGHFindPhysicalStoresWithInventoryForProduct",
    { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, signal: AbortSignal.timeout(30_000) },
  )
  await engine.noteAccess(response.status)
  if (!response.ok) return 0
  let json
  try {
    json = await response.json()
  } catch {
    return 0
  }
  const store = (json.locationDetails || []).find((item) => String(item.id) === STORE_ID)
  if (!store || store.cncAvailable !== true) return 0
  const address = String(store.address || "")
  const zip = String(store.zip || "")
  if (!address.includes("411 Christiana") || !zip.startsWith("19702")) return 0
  const qty = Number.parseFloat(String(store.inventory?.[upc] || "0"))
  return qty >= 1 ? 1 : 0
}

function colorHex(name) {
  const text = String(name || "").toLowerCase()
  const pairs = [
    ["black", "#161616"],
    ["white", "#f4f4f4"],
    ["grey", "#8a8a8a"],
    ["gray", "#8a8a8a"],
    ["havana", "#6b4423"],
    ["tortoise", "#8a5a32"],
    ["brown", "#6b4423"],
    ["beige", "#d8c3a5"],
    ["navy", "#1d2a44"],
    ["blue", "#2f4f80"],
    ["green", "#3d6b4f"],
    ["red", "#9d2b2b"],
    ["pink", "#e7a6b5"],
    ["violet", "#6d4c7d"],
    ["purple", "#6d4c7d"],
    ["gold", "#c6a15b"],
    ["silver", "#c0c0c0"],
    ["crystal", "#d9d9d9"],
  ]
  return pairs.find(([key]) => text.includes(key))?.[1] ?? "#6e6e6e"
}

function colorName(front, lens) {
  const frame = String(front || "").trim()
  const glass = String(lens || "").trim()
  const name = glass && glass.toLowerCase() !== frame.toLowerCase() ? `${frame} / ${glass}` : frame || glass || "Color"
  return name.slice(0, 40)
}

function photoUrls(attachments) {
  const carousel = (attachments || []).filter((item) => item?.rule === "HP Carousel" && typeof item.url === "string")
  const urls = []
  for (const [name, angle] of ANGLES) {
    const found = carousel.find((item) => item.name === name)
    if (!found || urls.some((item) => item.url === found.url || item.angle === angle)) continue
    urls.push({ url: found.url, angle })
  }
  return urls.slice(0, 4)
}

function priceOf(hit) {
  const price = hit?.prices?.DefaultOfferPriceList_US
  const offer = Number(price?.offerPrice)
  const list = Number(price?.listPrice)
  if (!Number.isFinite(offer) || offer <= 0) return null
  return {
    offer,
    list: Number.isFinite(list) ? list : offer,
    endsAt: price?.endDate ?? price?.offerEndDate ?? price?.validUntil ?? price?.end ?? null,
  }
}

async function downloadImage(url, description = "") {
  if (photoTextBlocked(url, description)) return null
  const photo = await engine.downloadPhoto(url, { description })
  if (photo?.blocked) return null
  if (photo?.bytes) return photo
  const bytes = await engine.fetchBytes(url, 3_000_000)
  if (!bytes || (await engine.showsPerson(bytes))) return null
  const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (!png && !jpeg) return null
  return { bytes, ext: png ? "png" : "jpg" }
}

async function variantsOf(app, key, group) {
  const rows = []
  for (let page = 0; page < 5; page += 1) {
    await pause(700)
    const json = await algolia(app, key, UNGROUPED, {
      query: "",
      filters: `x_groupkey:"${group.replace(/"/g, "")}"`,
      hitsPerPage: 40,
      page,
      attributesToRetrieve: [
        "partnumberId",
        "parentPartnumberId",
        "url",
        "prices",
        "attachments",
        "attributes.FRONT_COLOR",
        "attributes.LENS_COLOR",
        "attributes.FRAME_SIZE",
        "attributes.MODEL_NAME",
        "attributes.BRAND",
        "attributes.PRODUCT_TYPE",
        "attributes.CLICK_AND_COLLECT",
      ],
    })
    const hits = json.hits || []
    rows.push(...hits)
    if (hits.length < 40) break
  }
  return rows.filter((hit) => hit?.attributes?.PRODUCT_TYPE === "SUN" && /^[0-9]{8,14}$/.test(String(hit.partnumberId || "")))
}

async function buildProduct(app, key, group) {
  const hits = await variantsOf(app, key, group)
  if (hits.length === 0) return null
  const stock = new Map()
  for (const hit of hits) {
    const upc = String(hit.partnumberId)
    const pickup = hit.attributes?.CLICK_AND_COLLECT !== "FALSE"
    stock.set(upc, pickup ? await storeQty(upc) : 0)
  }
  if (![...stock.values()].some((qty) => qty === 1)) return null
  const byColor = new Map()
  for (const hit of hits) {
    const colorKey = String(hit.parentPartnumberId || hit.partnumberId)
    const list = byColor.get(colorKey) || []
    list.push(hit)
    byColor.set(colorKey, list)
  }
  const ranked = [...byColor.values()]
    .map((items) => ({
      items,
      inStore: items.filter((item) => stock.get(String(item.partnumberId)) === 1).length,
    }))
    .sort((a, b) => b.inStore - a.inStore)
    .slice(0, 8)
  const priced = priceOf(ranked.flatMap((color) => color.items).find((item) => stock.get(String(item.partnumberId)) === 1))
  const first = ranked[0]?.items[0]
  const name = String(first?.attributes?.MODEL_NAME || "").trim()
  const brand = String(first?.attributes?.BRAND || "").trim()
  if (!name || !brand || !priced) return null
  const id = `p_sgh6097_${hashGroup(group)}`
  const colors = []
  for (const [index, color] of ranked.entries()) {
    const sample = color.items[0]
    const photos = photoUrls(sample.attachments)
    const images = []
    for (const photo of photos) {
      const file = await downloadImage(photo.url, photo.angle)
      if (!file) continue
      const filename = `${index}-${photo.angle}.${file.ext}`
      const folder = new URL(`../public/uploads/products/${id}/`, import.meta.url)
      await mkdir(folder, { recursive: true })
      await writeFile(new URL(filename, folder), file.bytes)
      images.push(`/uploads/products/${id}/${filename}`)
    }
    const sizes = []
    for (const item of color.items) {
      const label = String(item.attributes?.FRAME_SIZE || "").trim() || "OS"
      if (!label || label.length > 16 || sizes.some((size) => size.label === label)) continue
      sizes.push({ label, sku: String(item.partnumberId), qty: stock.get(String(item.partnumberId)) === 1 ? 1 : 0 })
    }
    sizes.sort((a, b) => Number(a.label) - Number(b.label))
    if (images.length === 0 || sizes.length === 0) continue
    colors.push({
      name: colorName(sample.attributes?.FRONT_COLOR, sample.attributes?.LENS_COLOR),
      hex: colorHex(`${sample.attributes?.FRONT_COLOR || ""} ${sample.attributes?.LENS_COLOR || ""}`),
      images,
      mainImage: 0,
      sizes: sizes.slice(0, 12),
    })
  }
  if (colors.length === 0 || !colors.some((color) => color.sizes.some((size) => size.qty === 1))) return null
  const page = ranked.flatMap((color) => color.items).find((item) => stock.get(String(item.partnumberId)) === 1 && item.url)?.url
  if (typeof page !== "string" || !/^[A-Za-z0-9][A-Za-z0-9/_.-]{0,180}$/.test(page)) return null
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: "bags",
    categoryName: "ჩანთები და აქსესუარები",
    subcategorySlug: "sunglasses",
    subcategoryName: "მზის სათვალეები",
    name: name.slice(0, 120),
    brand: brand.slice(0, 40),
    source: `${SOURCE_PREFIX}${hashGroup(group)}`,
    sourceUrl: `https://www.sunglasshut.com/us/${page}`,
    store: "Sunglass Hut — Christiana Mall",
    ...pricedSale(markedPrice, priced.offer, priced.list, priced.endsAt),
    weightKg: 0.25,
    delivery: "7d",
    descriptions: { ka: "", en: "" },
    kind: "sunglasses",
    colors,
    tech: null,
    options: [],
  }
}

async function updateExisting(app, key) {
  const products = await readProducts()
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX))
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length || 0}`, result: null, error: null })
  const checked = []
  const stocked = []
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    await pause(1800)
    for (const color of product.colors) {
      for (const size of color.sizes) {
        if (!size.sku) continue
        size.qty = await storeQty(String(size.sku))
      }
    }
    const source = String(product.source || "")
    checked.push(source)
    const available = product.colors.some((color) => color.sizes.some((size) => size.qty > 0))
    product.inStock = available
    if (available) stocked.push(source)
    await writeProducts(products)
  }
  if (!engine.halted) {
    const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"
    await upload(site, readEnv("SCANNER_UPLOAD_TOKEN"), { kind: "scan-complete", checked, stocked })
  }
  await writeProgress({ running: false, message: null, result: `განახლდა ${targets.length} მოდელი.`, error: null })
}

async function addNew(app, key, limit) {
  await writeProgress({ running: true, message: `მუშავდება 0 / ${limit}`, result: null, error: null })
  const products = await readProducts()
  const existing = new Set(
    products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length)),
  )
  let added = 0
  for (let page = 0; added < limit && page < 40; page += 1) {
    await pause(900)
    let json
    try {
      json = await algolia(app, key, GROUPED, {
      query: "",
      filters: "categories:Best_Seller AND attributes.PRODUCT_TYPE:SUN",
      hitsPerPage: 20,
      page,
      attributesToRetrieve: ["x_groupkey"],
    })
    } catch {
      continue
    }
    const hits = json.hits || []
    if (hits.length === 0) break
    for (const hit of hits) {
      if (added >= limit) break
      const group = String(hit.x_groupkey || "")
      const idHash = group ? hashGroup(group) : ""
      if (!group || existing.has(idHash)) continue
      await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
      await engine.noteProduct()
      await engine.writeCheckpoint({ mode: "add", group, added, done: false })
      let product = null
      try {
        product = await buildProduct(app, key, group)
      } catch (error) {
        if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
        product = null
      }
      if (!product) continue
      products.push(product)
      existing.add(idHash)
      await writeProducts(products)
      added += 1
      await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
    }
    if (page + 1 >= (json.nbPages || 1)) break
  }
  await engine.writeCheckpoint({ mode: "add", added, done: true })
  await writeProgress({
    running: false,
    message: null,
    result: added > 0 ? `დაემატა ${added} ახალი მოდელი.` : "ახალი მოდელი ვერ მოიძებნა.",
    error: null,
  })
}

async function upload(site, token, body) {
  const response = await fetch(new URL("/api/scanners/sunglasshut", site), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(response.status === 404 ? "missing" : "upload")
}

async function sync(site, token, fresh) {
  const products = await readProducts()
  let already = new Set()
  if (fresh) {
    try {
      already = new Set(JSON.parse(await readFile(new URL("../data/sgh-synced-ids.json", import.meta.url), "utf8")))
    } catch {
      already = new Set()
    }
  }
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX) && !already.has(product.id))
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length || 0}`, result: null, error: null })
  if (targets.length === 0) {
    await writeProgress({ running: false, message: null, result: "სათვალე ჯერ არ არის.", error: null })
    return
  }
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    await pause(1200)
    for (const color of product.colors) {
      for (const image of color.images) {
        const filename = image.split("/").pop()
        const bytes = await readFile(new URL(`../public${image}`, import.meta.url))
        await pause(350)
        await upload(site, token, { kind: "image", id: product.id, name: filename, data: bytes.toString("base64") })
      }
    }
    await upload(site, token, { kind: "product", product })
  }
  if (fresh) {
    const saved = [...already, ...targets.map((product) => product.id)]
    await writeFile(new URL("../data/sgh-synced-ids.json", import.meta.url), JSON.stringify(saved))
  }
  await writeProgress({ running: false, message: null, result: `სერვერზე გადავიდა ${targets.length} მოდელი.`, error: null })
}

async function refreshPhotos(app, key) {
  const products = await readProducts()
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX))
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length || 0}`, result: null, error: null })
  let done = 0
  let filled = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    let changed = false
    for (const [index, color] of product.colors.entries()) {
      if (color.images.length >= 2) continue
      const sku = String(color.sizes.find((size) => size.sku)?.sku || "")
      if (!/^[0-9]{8,14}$/.test(sku)) continue
      await pause(400)
      let json
      try {
        json = await algolia(app, key, UNGROUPED, {
          query: "",
          filters: `partnumberId:${sku}`,
          hitsPerPage: 1,
          attributesToRetrieve: ["attachments"],
        })
      } catch {
        continue
      }
      const photos = photoUrls(json.hits?.[0]?.attachments)
      const folderIndex = String(color.images[0] || "").match(/\/(\d+)-/)?.[1] ?? String(index)
      const images = []
      for (const photo of photos) {
        const existing = color.images.find((image) => image.includes(`/${folderIndex}-${photo.angle}.`))
        if (existing) {
          images.push(existing)
          continue
        }
        const file = await downloadImage(photo.url, photo.angle)
        if (!file) continue
        const filename = `${folderIndex}-${photo.angle}.${file.ext}`
        const folder = new URL(`../public/uploads/products/${product.id}/`, import.meta.url)
        await mkdir(folder, { recursive: true })
        await writeFile(new URL(filename, folder), file.bytes)
        images.push(`/uploads/products/${product.id}/${filename}`)
      }
      if (images.length > color.images.length) {
        color.images = images
        color.mainImage = 0
        changed = true
        filled += 1
      }
    }
    if (changed) await writeProducts(products)
  }
  await writeProgress({
    running: false,
    message: null,
    result: filled > 0 ? `ფოტო დაემატა ${filled} ფერს.` : "ახალი ფოტო არ იყო.",
    error: null,
  })
}

const mode = process.argv[2]
const limit = Math.min(50, Math.max(1, Number(process.argv[3]) || 50))
const app = readEnv("SUNGLASS_ALGOLIA_APP")
const key = readEnv("SUNGLASS_ALGOLIA_KEY")
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"

try {
  if (mode === "update") await updateExisting(app, key)
  else if (mode === "add") await addNew(app, key, limit)
  else if (mode === "photos") await refreshPhotos(app, key)
  else if (mode === "sync") await sync(site, readEnv("SCANNER_UPLOAD_TOKEN"), process.argv[3] === "fresh")
  else throw new Error("mode")
} catch (error) {
  const message = error instanceof Error ? error.message : ""
  await writeProgress({
    running: false,
    message: null,
    result: null,
    error:
      message === BLOCK_MESSAGE
        ? message
        : message === "missing"
          ? "სერვერზე ეს სკანერი ჯერ არ დგას."
          : "სკანერი ვერ გაეშვა. თავიდან სცადე.",
  })
  process.exitCode = 1
} finally {
  await engine.close()
}
