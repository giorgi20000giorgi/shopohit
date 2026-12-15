import { mkdir, readFile, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"
import { BaseScannerEngine, BLOCK_MESSAGE, priceOf, withRetry } from "./scanners/engine.mjs"
import { pricedSale } from "./scanners/sale-end.mjs"

const engine = new BaseScannerEngine({
  store: "famousfootwear",
  homeUrl: "https://www.famousfootwear.com/",
})

const SOURCE_PREFIX = "famousfootwear:03591:"
const PAGE = /^https:\/\/www\.famousfootwear\.com\/product\/[a-z0-9]+(?:-[a-z0-9]+){0,24}-[0-9]{4,12}$/
const ANGLES = ["pair", "right", "left", "top", "back", "bottom"]
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/scan-progress.json", import.meta.url)
const syncedPath = new URL("../data/ff-synced-ids.json", import.meta.url)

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

async function search(token, body) {
  return withRetry(async () => {
    const response = await fetch("https://platform.cloud.coveo.com/rest/search/v3", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ organizationId: "caleresproduction4uzryqju", searchHub: "FamousFootwear", ...body }),
      signal: AbortSignal.timeout(30_000),
    })
    await engine.noteAccess(response.status)
    if (!response.ok) throw new Error("catalog")
    return response.json()
  })
}

async function storeSkus(token) {
  const json = await search(token, {
    searchHub: "FamousStoreLocator",
    aq: "@storeid==03591",
    cq: "@source==20000_FamousFootwear_Catalog",
    numberOfResults: 1,
  })
  const raw = json.results?.[0]?.raw
  if (raw?.storeid !== "03591" || !Array.isArray(raw.sku)) throw new Error("store")
  return new Set(raw.sku.map(String))
}

function styleOf(sku) {
  return String(sku).split("-")[0]
}

async function readProducts() {
  return JSON.parse(await readFile(productsPath, "utf8"))
}

async function writeProducts(products) {
  await writeFile(productsPath, `${JSON.stringify(products, null, 2)}\n`)
}

function readStorePage(value, group) {
  if (typeof value !== "string") return ""
  const path = value.split("?")[0].replace(/^https:\/\/www\.famousfootwear\.com\/product\//, "").split("/")[0]
  if (!path || path === value) return ""
  const url = `https://www.famousfootwear.com/product/${path}`
  return PAGE.test(url) && url.endsWith(`-${group}`) ? url : ""
}

function productPageUrl(brand, name, group) {
  const label = String(brand || "").trim()
  const title = String(name || "").trim()
  const id = String(group || "")
  if (!label || !title || !/^[0-9]{4,12}$/.test(id)) return ""
  const heading = title.toLowerCase().startsWith(label.toLowerCase()) ? title : `${label} ${title}`
  const slug = heading
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  const url = `https://www.famousfootwear.com/product/${slug}-${id}`
  return PAGE.test(url) ? url : ""
}

function brandName(value) {
  const raw = String(Array.isArray(value) ? value[0] : value || "").trim()
  if (!raw) return "Shoe"
  return raw.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function audience(name, gender) {
  const text = `${name} ${Array.isArray(gender) ? gender.join(" ") : gender || ""}`.toLowerCase()
  if (/women|woman/.test(text)) return ["womens", "ქალის"]
  if (/girl|kid|boy|youth|child|toddler|infant/.test(text)) return ["kids", "საბავშვო"]
  if (/men|man/.test(text)) return ["mens", "მამაკაცის"]
  return ["unisex", "უნისექსი"]
}

function weightKg(name) {
  const text = name.toLowerCase()
  if (text.includes("boot")) return 1.4
  if (/clog|sandal|slide|flip/.test(text)) return 0.6
  return 0.9
}

function colorHex(name, primary) {
  const text = `${Array.isArray(primary) ? primary.join(" ") : primary || ""} ${name || ""}`.toLowerCase()
  const pairs = [
    ["black", "#161616"],
    ["white", "#f4f4f4"],
    ["grey", "#8a8a8a"],
    ["gray", "#8a8a8a"],
    ["brown", "#6b4423"],
    ["beige", "#d8c3a5"],
    ["tan", "#c4a574"],
    ["navy", "#1d2a44"],
    ["blue", "#2f4f80"],
    ["green", "#3d6b4f"],
    ["red", "#9d2b2b"],
    ["pink", "#e7a6b5"],
    ["orange", "#d06a2b"],
    ["yellow", "#e2c15a"],
    ["purple", "#6d4c7d"],
    ["gold", "#c6a15b"],
    ["silver", "#c0c0c0"],
  ]
  return pairs.find(([key]) => text.includes(key))?.[1] ?? "#6e6e6e"
}

function widthSuffix(width) {
  const text = String(width || "").toLowerCase()
  if (!text || text.startsWith("med") || text === "m" || text === "regular") return ""
  if (text.includes("extra") || text.includes("2w") || text.includes("xx")) return "2W"
  if (text.includes("wide") || text === "w") return "W"
  return ""
}

function sizeLabel(raw, width) {
  const number = Number(String(raw ?? "").trim())
  const base = Number.isFinite(number) ? String(number) : String(raw || "").trim()
  const suffix = widthSuffix(width)
  return suffix ? `${base} ${suffix}` : base
}

function feedUrl(value) {
  if (typeof value !== "string" || !value.includes("_large.")) return null
  return value.replace("_large.", "_feed1000.")
}

let photoBlocked = 0

async function downloadImage(url, description = "") {
  const photo = await engine.downloadPhoto(url, { description })
  if (photo?.blocked) return { blocked: true }
  if (!photo?.bytes) {
    photoBlocked += 1
    return null
  }
  return photo
}

async function upload(site, uploadToken, body) {
  const response = await fetch(new URL("/api/scanners/famousfootwear", site), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${uploadToken}` },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(response.status === 404 ? "missing" : "upload")
}

async function readSynced() {
  try {
    const parsed = JSON.parse(await readFile(syncedPath, "utf8"))
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [])
  } catch {
    return new Set()
  }
}

async function markSynced(id) {
  const ids = await readSynced()
  if (ids.has(id)) return
  ids.add(id)
  await writeFile(syncedPath, JSON.stringify([...ids]))
}

function savedStyles(products) {
  const styles = new Set()
  for (const product of products) {
    if (!String(product.source || "").startsWith(SOURCE_PREFIX)) continue
    for (const color of product.colors || []) {
      for (const size of color.sizes || []) {
        if (size?.sku) styles.add(styleOf(size.sku))
      }
    }
  }
  return styles
}

function stockOf(colors, skus) {
  return colors.map((color) => ({
    ...color,
    sizes: color.sizes.map((size) => ({ ...size, qty: skus.has(size.sku) ? 1 : 0 })),
  }))
}

async function updateExisting(token, uploadToken, site) {
  await writeProgress({ running: true, message: "მუშავდება 0 / …", result: null, error: null })
  const skus = await storeSkus(token)
  const products = await readProducts()
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX))
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    await pause(2200)
    product.colors = stockOf(product.colors, skus)
    const sizes = product.colors.flatMap((color) => color.sizes.filter((size) => size.sku).map((size) => ({ sku: size.sku, qty: size.qty })))
    await writeProducts(products)
    await upload(site, uploadToken, { products: [{ source: product.source, sizes }] })
  }
  const checked = []
  const stocked = []
  for (const product of targets) {
    const source = String(product.source || "")
    if (!source.startsWith(SOURCE_PREFIX)) continue
    checked.push(source)
    const available = (product.colors || []).some((color) => (color.sizes || []).some((size) => size.qty > 0))
    product.inStock = available
    if (available) stocked.push(source)
  }
  await writeProducts(products)
  if (!engine.halted) await upload(site, uploadToken, { kind: "scan-complete", checked, stocked })
  await writeProgress({ running: false, message: null, result: `განახლდა ${targets.length} მოდელი.`, error: null })
}

function reviewCount(raw) {
  const value = Array.isArray(raw?.totalreviewcount) ? raw.totalreviewcount[0] : raw?.totalreviewcount
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

async function popularGroups(token, storeStyles, existing, limit, knownStyles) {
  const pending = [...storeStyles].filter((style) => /^[A-Za-z0-9]+$/.test(style) && !knownStyles.has(style))
  const ranked = new Map()
  const batchSize = 40
  for (let index = 0; index < pending.length; index += batchSize) {
    const batch = pending.slice(index, index + batchSize)
    await writeProgress({
      running: true,
      message: `იძებნება ${limit} ახალი. ნანახია ${Math.min(index + batch.length, pending.length)} / ${pending.length}`,
      result: null,
      error: null,
    })
    await pause(700)
    const clause = batch.map((style) => `@itemnumber=="${style}"`).join(" OR ")
    const json = await search(token, {
      aq: `@objecttype==SellableItem @source==20000_FamousFootwear_Catalog @webdepartment==Shoes (${clause})`,
      sortCriteria: "@totalreviewcount descending",
      numberOfResults: 100,
      fieldsToInclude: ["productgroupid", "itemnumber", "totalreviewcount"],
    })
    for (const row of json.results || []) {
      const group = String(row.raw?.productgroupid || "")
      if (!group || existing.has(group)) continue
      const reviews = reviewCount(row.raw)
      ranked.set(group, Math.max(ranked.get(group) || 0, reviews))
    }
  }
  return [...ranked.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([group]) => group)
}

async function allRows(token, aq, fields) {
  const rows = []
  for (let first = 0; first < 600; first += 100) {
    await pause(700)
    const json = await search(token, { aq, numberOfResults: 100, firstResult: first, fieldsToInclude: fields })
    const page = json.results || []
    rows.push(...page)
    if (page.length < 100) break
  }
  return rows
}

async function buildProduct(token, group, skus) {
  const items = await allRows(
    token,
    `@objecttype==SellableItem @source==20000_FamousFootwear_Catalog @productgroupid==${group}`,
    [
      "name",
      "brand",
      "branddisplayname",
      "itemnumber",
      "currentprice",
      "originalprice",
      "webcolordescription",
      "primarycolor",
      "gender",
      "imagepairlarge",
      "imagerightlarge",
      "imageleftlarge",
      "imagetoplarge",
      "imagebacklarge",
      "imagebottomlarge",
      "clickableuri",
    ],
  )
  const variants = await allRows(token, `@objecttype==Variant @source==20000_FamousFootwear_Catalog @productgroupid==${group}`, [
    "sku",
    "productsize",
    "productwidth",
  ])
  const byStyle = new Map()
  let sourcePage = ""
  for (const item of items) {
    if (!sourcePage) {
      sourcePage = readStorePage(item.clickableUri || item.raw?.clickableuri, group)
    }
    const style = String(item.raw?.itemnumber || "")
    if (!style || byStyle.has(style)) continue
    const urls = ANGLES.map((angle, index) => {
      const field = ["imagepairlarge", "imagerightlarge", "imageleftlarge", "imagetoplarge", "imagebacklarge", "imagebottomlarge"][index]
      return [angle, feedUrl(item.raw?.[field])]
    }).filter((entry) => entry[1])
    byStyle.set(style, { raw: item.raw, urls })
  }
  const sizesByStyle = new Map()
  for (const variant of variants) {
    const sku = String(variant.raw?.sku?.[0] || variant.raw?.sku || "")
    const style = styleOf(sku)
    if (!sku || !byStyle.has(style)) continue
    const label = sizeLabel(variant.raw?.productsize?.[0] || variant.raw?.productsize, variant.raw?.productwidth)
    if (!label) continue
    const list = sizesByStyle.get(style) || []
    if (list.some((size) => size.label.toLowerCase() === label.toLowerCase())) continue
    list.push({ label, sku, qty: skus.has(sku) ? 1 : 0 })
    sizesByStyle.set(style, list)
  }
  const ranked = [...byStyle.entries()]
    .map(([style, color]) => ({ style, color, inStore: (sizesByStyle.get(style) || []).filter((size) => size.qty === 1).length }))
    .filter((color) => (sizesByStyle.get(color.style) || []).length > 0)
    .sort((a, b) => b.inStore - a.inStore)
    .slice(0, 4)
  if (ranked.length === 0 || !ranked.some((color) => color.inStore > 0)) return null
  const first = ranked[0].color.raw
  const name = String(first.name || "").trim()
  const [subcategorySlug, subcategoryName] = audience(name, first.gender)
  const price = Number(first.currentprice)
  const original = Number(first.originalprice)
  if (!name || !Number.isFinite(price) || price <= 0) return null
  const id = `p_ff03591_${group}`
  const colors = []
  for (const [index, entry] of ranked.entries()) {
    const sizes = (sizesByStyle.get(entry.style) || [])
      .sort((a, b) => {
        const width = (label) => (label.endsWith("2W") ? 1 : label.endsWith(" W") ? 2 : 0)
        const number = (label) => Number(label.split(" ")[0])
        return number(a.label) - number(b.label) || width(a.label) - width(b.label)
      })
      .slice(0, 40)
    const images = []
    for (const [angle, url] of entry.color.urls.slice(0, 4)) {
      const photo = await downloadImage(url, angle)
      if (photo?.blocked) continue
      if (photo?.bytes) {
        const filename = `${index}-${angle}.${photo.ext}`
        const folder = new URL(`../public/uploads/products/${id}/`, import.meta.url)
        await mkdir(folder, { recursive: true })
        await writeFile(new URL(filename, folder), photo.bytes)
        images.push(`/uploads/products/${id}/${filename}`)
      } else if (url.startsWith("https://www.famousfootwear.com/blob/product-images/")) {
        images.push(url)
      }
    }
    if (images.length === 0 || sizes.length === 0) continue
    colors.push({
      name: String(entry.color.raw.webcolordescription || "Color").slice(0, 40),
      hex: colorHex(entry.color.raw.webcolordescription, entry.color.raw.primarycolor),
      images,
      mainImage: 0,
      sizes,
    })
  }
  if (colors.length === 0) return null
  const brand = brandName(first.branddisplayname || first.brand).slice(0, 40)
  const title = name.slice(0, 120)
  const sourceUrl = sourcePage || productPageUrl(brand, title, group)
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: "shoes",
    categoryName: "ფეხსაცმელი",
    subcategorySlug,
    subcategoryName,
    name: title,
    brand,
    source: `${SOURCE_PREFIX}${group}`,
    ...(sourceUrl ? { sourceUrl } : {}),
    store: "Famous Footwear — Price's Corner",
    ...pricedSale(priceOf, price, Number.isFinite(original) ? original : price, null),
    weightKg: weightKg(name),
    delivery: "7d",
    descriptions: { ka: "", en: "" },
    kind: "shoes",
    colors,
    tech: null,
    options: [],
  }
}

function uploadName(image, colorIndex) {
  const filename = String(image.split("/").pop() || "")
  if (/^[0-7]-(pair|right|left|top|back|bottom)\.(jpg|webp)$/.test(filename)) return filename
  const angle = filename.match(/^(pair|right|left|top|back|bottom)\.(jpg|webp)$/)
  if (!angle || colorIndex > 7) return null
  return `${colorIndex}-${angle[1]}.jpg`
}

const STORE_PHOTO = /^https:\/\/www\.famousfootwear\.com\/blob\/product-images\/[A-Za-z0-9/_.-]+$/

function uploadProduct(product) {
  const descriptions = product.descriptions || {}
  const colors = []
  const files = []
  for (const [colorIndex, color] of product.colors.entries()) {
    const images = []
    for (const image of color.images) {
      if (STORE_PHOTO.test(image)) {
        if (!images.includes(image)) images.push(image)
        continue
      }
      const name = uploadName(image, colorIndex)
      const path = `/uploads/products/${product.id}/${name}`
      if (!name || images.includes(path)) continue
      images.push(path)
      files.push({ file: image, name })
    }
    if (images.length === 0) continue
    colors.push({ ...color, images, mainImage: 0 })
  }
  const sourceUrl = productPageUrl(product.brand, product.name, String(product.id || "").slice("p_ff03591_".length))
  return {
    product: {
      ...product,
      ...(sourceUrl ? { sourceUrl } : {}),
      descriptions: {
        ka: typeof descriptions.ka === "string" ? descriptions.ka : "",
        en: typeof descriptions.en === "string" ? descriptions.en : "",
      },
      colors,
    },
    files,
  }
}

async function publish(site, uploadToken, product) {
  const prepared = uploadProduct(product)
  if (prepared.product.colors.length === 0) throw new Error("upload")
  for (const file of prepared.files) {
    const bytes = await readFile(new URL(`../public${file.file}`, import.meta.url))
    await pause(350)
    await upload(site, uploadToken, { kind: "image", id: product.id, name: file.name, data: bytes.toString("base64") })
  }
  await upload(site, uploadToken, { kind: "product", product: prepared.product })
}

async function addNew(token, uploadToken, site, limit) {
  photoBlocked = 0
  await writeProgress({ running: true, message: "მუშავდება 0 / …", result: null, error: null })
  const skus = await storeSkus(token)
  const styles = new Set([...skus].map(styleOf))
  const products = await readProducts()
  const existing = new Set(products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length)))
  const saved = await engine.readCheckpoint()
  const resume = saved?.mode === "add" && saved.done !== true && Array.isArray(saved.groups) && saved.index < saved.groups.length
  const groups = resume ? saved.groups : await popularGroups(token, styles, existing, limit, savedStyles(products))
  const start = resume ? saved.index : 0
  if (!resume) await engine.writeCheckpoint({ mode: "add", groups, index: 0, done: false })
  let added = 0
  for (let index = start; index < groups.length; index += 1) {
    const group = groups[index]
    await writeProgress({ running: true, message: `მუშავდება ${index + 1} / ${groups.length}`, result: null, error: null })
    await engine.noteProduct()
    const product = await buildProduct(token, group, skus)
    await engine.writeCheckpoint({ mode: "add", groups, index: index + 1, done: false })
    if (!product) continue
    if (products.some((item) => item.id === product.id || item.source === product.source)) continue
    products.push(product)
    await writeProducts(products)
    try {
      await publish(site, uploadToken, product)
      await markSynced(product.id)
    } catch {
      // The shoe is saved on this computer. Sync can send it later.
    }
    added += 1
  }
  await engine.writeCheckpoint({ mode: "add", groups: [], index: 0, done: true })
  await writeProgress({
    running: false,
    message: null,
    result: added > 0 ? `დაემატა ${added} ახალი მოდელი.` : photoBlocked > 0 ? "ფოტოს სერვერმა დაბლოკა, ამიტომ ახალი მოდელი ვერ შეინახა." : "ახალი მოდელი ვერ მოიძებნა.",
    error: null,
  })
}

async function sync(site, uploadToken) {
  const products = await readProducts()
  const already = await readSynced()
  const famous = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX))
  const targets = famous.filter((product) => {
    if (!already.has(product.id)) return true
    if (PAGE.test(String(product.sourceUrl || ""))) return false
    return Boolean(productPageUrl(product.brand, product.name, String(product.id || "").slice("p_ff03591_".length)))
  })
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length}`, result: null, error: null })
  if (targets.length === 0) {
    const any = products.some((product) => String(product.source || "").startsWith(SOURCE_PREFIX))
    await writeProgress({
      running: false,
      message: null,
      result: any ? "სერვერზე უკვეა ყველა მოდელი." : "მოდელი ჯერ არ არის.",
      error: null,
    })
    return
  }
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    await pause(1200)
    const prepared = uploadProduct(product)
    if (prepared.product.sourceUrl) product.sourceUrl = prepared.product.sourceUrl
    if (already.has(product.id)) await upload(site, uploadToken, { kind: "product", product: prepared.product })
    else await publish(site, uploadToken, product)
    await writeProducts(products)
    await markSynced(product.id)
  }
  await writeProgress({ running: false, message: null, result: `სერვერზე გადავიდა ${done} მოდელი.`, error: null })
}

async function addGroups(token, uploadToken, site, groups) {
  await writeProgress({ running: true, message: "მუშავდება 0 / …", result: null, error: null })
  const skus = await storeSkus(token)
  const products = await readProducts()
  const existing = new Set(products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length)))
  const pending = groups.filter((group) => group && !existing.has(group))
  let added = 0
  for (const [index, group] of pending.entries()) {
    await writeProgress({ running: true, message: `მუშავდება ${index + 1} / ${pending.length}`, result: null, error: null })
    await engine.noteProduct()
    const product = await buildProduct(token, group, skus)
    if (!product) continue
    if (products.some((item) => item.id === product.id || item.source === product.source)) continue
    products.push(product)
    await writeProducts(products)
    try {
      await publish(site, uploadToken, product)
      await markSynced(product.id)
    } catch {
      // The shoe is saved on this computer. Sync can send it later.
    }
    added += 1
  }
  await writeProgress({
    running: false,
    message: null,
    result: added > 0 ? `დაემატა ${added} ახალი მოდელი.` : "ახალი მოდელი ვერ მოიძებნა.",
    error: null,
  })
}

async function plan(token, limit) {
  const skus = await storeSkus(token)
  const styles = new Set([...skus].map(styleOf))
  const products = await readProducts()
  const existing = new Set(products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length)))
  const groups = await popularGroups(token, styles, existing, limit, savedStyles(products))
  const planned = []
  for (const [index, group] of groups.entries()) {
    await writeProgress({ running: true, message: `მუშავდება ${index + 1} / ${groups.length}`, result: null, error: null })
    await pause(800)
    const items = await allRows(
      token,
      `@objecttype==SellableItem @source==20000_FamousFootwear_Catalog @productgroupid==${group}`,
      ["imagepairlarge", "imagerightlarge", "imageleftlarge", "imagetoplarge", "itemnumber", "webcolordescription"],
    )
    const urls = []
    const seen = new Set()
    const ranked = items
      .map((item) => ({
        style: String(item.raw?.itemnumber || ""),
        inStore: [...skus].some((sku) => styleOf(sku) === String(item.raw?.itemnumber || "")),
        raw: item.raw,
      }))
      .filter((item) => item.style && !seen.has(item.style) && seen.add(item.style))
      .sort((a, b) => Number(b.inStore) - Number(a.inStore))
      .slice(0, 4)
    for (const item of ranked) {
      for (const field of ["imagepairlarge", "imagerightlarge", "imageleftlarge", "imagetoplarge"]) {
        const url = feedUrl(item.raw?.[field])
        if (url) urls.push(url)
      }
    }
    planned.push({ group, urls })
  }
  await writeFile(new URL("../data/ff-plan.json", import.meta.url), `${JSON.stringify(planned)}\n`)
  await writeProgress({ running: false, message: null, result: `მზადაა ${planned.length} მოდელი.`, error: null })
}

async function probeFamous() {
  const priced = priceOf(59.99, null)
  if (priced.storePrice !== 59.99 || priced.sellingPrice !== 59.99 || priced.priceUsd !== 59.99) throw new Error("price")
  await writeProgress({ running: true, message: "Chrome იხსნება", result: null, error: null })
  const photo = await engine.downloadPhoto("https://www.famousfootwear.com/blob/product-images/20000/99/59/8/99598_pair_feed1000.jpg", { fresh: true })
  const webp = photo ? photo.bytes.toString("ascii", 0, 4) === "RIFF" && photo.bytes.toString("ascii", 8, 12) === "WEBP" : false
  await engine.writeCheckpoint({ mode: "probe", ok: Boolean(webp), bytes: photo?.bytes.length || 0 })
  const saved = await engine.readCheckpoint()
  if (!webp || saved?.ok !== true) throw new Error("probe")
  await writeProgress({ running: false, message: null, result: `ფოტო ჩამოვიდა (${photo.bytes.length} ბაიტი WebP).`, error: null })
}

const mode = process.argv[2]
const limit = Math.min(50, Math.max(1, Number(process.argv[3]) || 50))
const token = readEnv("FAMOUS_COVEO_TOKEN")
const uploadToken = readEnv("SCANNER_UPLOAD_TOKEN")
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"

try {
  if (mode === "update") await updateExisting(token, uploadToken, site)
  else if (mode === "add") await addNew(token, uploadToken, site, limit)
  else if (mode === "sync") await sync(site, uploadToken)
  else if (mode === "only") await addGroups(token, uploadToken, site, process.argv.slice(3))
  else if (mode === "plan") await plan(token, limit)
  else if (mode === "probe") await probeFamous()
  else throw new Error("mode")
} catch (error) {
  await engine.close()
  const message = error instanceof Error ? error.message : ""
  const text =
    message === BLOCK_MESSAGE
      ? message
      : message === "missing"
      ? "სერვერზე ეს სკანერი ჯერ არ დგას."
      : message === "upload"
        ? "სერვერზე ვერ გადავიდა. თავიდან სცადე."
        : message === "probe"
          ? "ფოტო Chrome-იდან ვერ ჩამოვიდა."
          : "სკანერი ვერ გაეშვა. თავიდან სცადე."
  await writeProgress({
    running: false,
    message: null,
    result: null,
    error: text,
  })
  process.exitCode = 1
} finally {
  await engine.close()
}
