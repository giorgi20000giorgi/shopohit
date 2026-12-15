import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import jpeg from "jpeg-js"
import { BaseScannerEngine, BLOCK_MESSAGE, priceOf, withRetry } from "./scanners/engine.mjs"
import { earliestSaleEnd, pricedSale } from "./scanners/sale-end.mjs"

const engine = new BaseScannerEngine({
  store: "uniqlo",
  homeUrl: "https://www.uniqlo.com/us/en/",
})

const SOURCE_PREFIX = "uniqlo:129991:"
const STORE_ID = "129991"
const API = "https://www.uniqlo.com/us/api/commerce/v5/en"
const BUCKETS = [
  { key: "women", path: "22210", genders: ["WOMEN", "UNISEX"] },
  { key: "men", path: "22211", genders: ["MEN", "UNISEX"] },
  { key: "kids", path: "22212", genders: ["KIDS"] },
]
const COLOR_HEX = [
  ["off white", "#f3efe6"],
  ["light gray", "#d5d5d5"],
  ["light grey", "#d5d5d5"],
  ["dark gray", "#4a4a4a"],
  ["dark grey", "#4a4a4a"],
  ["dark brown", "#4a3426"],
  ["light brown", "#b08968"],
  ["navy", "#1d2a44"],
  ["black", "#161616"],
  ["white", "#f4f4f4"],
  ["gray", "#8a8a8a"],
  ["grey", "#8a8a8a"],
  ["brown", "#6b4423"],
  ["beige", "#d8c3a5"],
  ["natural", "#d8c3a5"],
  ["khaki", "#c3b091"],
  ["camel", "#c19a6b"],
  ["tan", "#c4a574"],
  ["olive", "#5c6b3a"],
  ["blue", "#2f4f80"],
  ["green", "#3d6b4f"],
  ["wine", "#722f37"],
  ["burgundy", "#722f37"],
  ["red", "#9d2b2b"],
  ["pink", "#e7a6b5"],
  ["orange", "#d06a2b"],
  ["yellow", "#e2c15a"],
  ["purple", "#6d4c7d"],
  ["violet", "#6d4c7d"],
  ["gold", "#c6a15b"],
  ["silver", "#c0c0c0"],
]
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/uq-progress.json", import.meta.url)
const headers = {
  Accept: "application/json",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  Referer: "https://www.uniqlo.com/us/en/",
  Origin: "https://www.uniqlo.com",
}
const jar = new Map()
let selectedStore = null

function applyCookies(response) {
  for (const cookie of response.headers.getSetCookie?.() || []) {
    const pair = cookie.split(";")[0]
    const eq = pair.indexOf("=")
    if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim())
  }
}

function requestHeaders() {
  const cookie = [...jar.entries()].map(([name, value]) => `${name}=${value}`).join("; ")
  return cookie ? { ...headers, Cookie: cookie } : headers
}

function readEnv(name) {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
  const line = text.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`))
  const value = line?.slice(name.length + 1).trim()
  if (!value) throw new Error(`${name} is missing`)
  return value
}

function pause(ms) {
  const wait = ms + Math.floor(Math.random() * 400)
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

function productCode(value) {
  const match = String(value || "").match(/^(E[0-9]{5,9})-([0-9]{3})$/)
  if (!match) return null
  return { code: `${match[1]}-${match[2]}`, group: match[2].slice(-2), numeric: `${match[1].slice(1)}${match[2]}` }
}

function quotas(total) {
  const women = Math.ceil(total / 3)
  const men = Math.ceil((total - women) / 2)
  return { women, men, kids: total - women - men }
}

async function getJson(url) {
  return withRetry(async () => {
    const response = await fetch(url, { headers: requestHeaders(), signal: AbortSignal.timeout(30_000) })
    applyCookies(response)
    await engine.noteAccess(response.status)
    if (!response.ok) throw new Error("http")
    const body = await response.json()
    if (body?.status !== "ok") throw new Error("status")
    return body
  })
}

function rememberStore(store) {
  const address = String(store.address || "")
  const pickup = store.clickAndCollectFlg === 1 || store.orderAndPickFlag === true
  if (
    !String(store.name || "").includes("Christiana") ||
    !String(store.postcode || "").startsWith("19702") ||
    !address.includes("132 Christiana Mall") ||
    !pickup ||
    String(store.g1ImsStoreId6) !== STORE_ID
  ) {
    throw new Error("store")
  }
  selectedStore = {
    storeId: STORE_ID,
    g1ImsStoreId6: STORE_ID,
    storeName: String(store.name),
    businessStatusShortComment: String(store.businessStatusShortComment || ""),
    irregularOpenTimeShortComment: String(store.irregularOpenTimeShortComment || ""),
    orderAndPickFlag: true,
    type: "USER_SELECTED",
  }
  jar.set("selectedStore_us", encodeURIComponent(JSON.stringify(selectedStore)))
}

async function confirmStore() {
  const stores = await getJson(`${API}/stores?keyword=19702&limit=8&httpFailure=true`)
  const store = (stores.result?.items || []).find((item) => String(item.g1ImsStoreId6) === STORE_ID)
  if (!store) throw new Error("store")
  rememberStore(store)
  const listed = await getJson(`${API}/products?path=22210&limit=1&offset=0&sort=0&httpFailure=true&imageRatio=3x4`)
  const code = productCode(listed.result?.items?.[0]?.productId)
  if (!code) throw new Error("store")
  await pause(400)
  const detail = await getJson(`${API}/products/${code.code}/price-groups/${code.group}?httpFailure=true`)
  const l2Id = String(detail.result?.l2s?.[0]?.l2Id || "")
  if (!/^[0-9]{6,14}$/.test(l2Id)) throw new Error("store")
  await pause(400)
  const near = await getJson(`${API}/l2s/${l2Id}/stores?keyword=19702&limit=8&httpFailure=true`)
  const row = (near.result?.stores || []).find((item) => String(item.storeId) === selectedStore.storeId)
  if (!row || !String(row.storeName || "").includes("Christiana") || !String(row.storeName || "").includes(selectedStore.storeName)) {
    throw new Error("store")
  }
  await pause(400)
  const stock = await getJson(
    `${API}/products/${code.code}/price-groups/${code.group}/stock?storeId=${selectedStore.storeId}&httpFailure=true`,
  )
  const variant = stock.result?.[l2Id]
  if (!variant || variant.storeStockStatus !== row.stockStatus || !jar.has("selectedStore_us")) throw new Error("store")
}

async function listPage(path, offset) {
  await pause(500)
  const body = await getJson(
    `${API}/products?path=${path}&limit=36&offset=${offset}&sort=0&httpFailure=true&imageRatio=3x4`,
  )
  return {
    items: body.result?.items || [],
    total: Number(body.result?.pagination?.total || 0),
  }
}

async function storeStock(code) {
  if (!selectedStore || selectedStore.storeId !== STORE_ID || selectedStore.type !== "USER_SELECTED") throw new Error("store")
  await pause(450)
  const body = await getJson(
    `${API}/products/${code.code}/price-groups/${code.group}/stock?storeId=${selectedStore.storeId}&httpFailure=true`,
  )
  const rows = body.result
  if (!rows || typeof rows !== "object" || Array.isArray(rows)) return null
  const stock = new Map()
  for (const [l2Id, row] of Object.entries(rows)) {
    if (!/^[0-9]{6,14}$/.test(l2Id) || !row || typeof row !== "object") continue
    const status = row.storeStockStatus
    const pickup = row.storePurchaseFlag === true && (status === "IN_STOCK" || status === "LOW_STOCK")
    stock.set(l2Id, pickup ? 1 : 0)
  }
  return stock.size > 0 ? stock : null
}

function colorHex(name, filter) {
  const text = `${name || ""} ${filter || ""}`.toLowerCase()
  return COLOR_HEX.find(([key]) => text.includes(key))?.[1] ?? "#6e6e6e"
}

function titleCase(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
    .trim()
}

function clothingSub(detail) {
  const text = [
    detail?.breadcrumbs?.class?.locale,
    detail?.breadcrumbs?.class?.name,
    detail?.breadcrumbs?.category?.locale,
    detail?.name,
  ]
    .join(" ")
    .toLowerCase()
  if (/outerwear|jacket|coat|blazer|parka|vest/.test(text)) return ["jackets", "ქურთუკები"]
  if (/hoodie|fleece|sweat/.test(text)) return ["hoodies", "ჰუდები"]
  if (/bottom|pant|jean|trouser|skirt|short|legging/.test(text)) return ["pants", "შარვლები"]
  return ["tshirts", "მაისურები"]
}

function weightKg(name, kids) {
  const text = name.toLowerCase()
  if (kids) return /jacket|coat|parka|down/.test(text) ? 0.45 : 0.3
  if (/jacket|coat|parka|down|blazer/.test(text)) return 0.9
  if (/jean|pant|trouser/.test(text)) return 0.6
  if (/hoodie|fleece|sweat/.test(text)) return 0.55
  return 0.3
}

function readPrice(prices, flags) {
  const base = Number(prices?.base?.value)
  const promo = Number(prices?.promo?.value)
  const cost = Number.isFinite(promo) && promo > 0 ? promo : base
  if (!Number.isFinite(cost) || cost <= 0 || cost > 2000) return null
  const compare = Number.isFinite(base) && base > cost + 0.009 ? base : null
  const ends = Array.isArray(flags?.priceFlags) ? flags.priceFlags.map((flag) => flag?.effectiveTime?.end) : []
  return { cost, compare, endsAt: compare ? earliestSaleEnd(ends) : null }
}

function imageUrl(entry) {
  const raw = typeof entry === "string" ? entry : entry?.image
  if (typeof raw !== "string") return null
  try {
    const url = new URL(raw)
    if (url.protocol !== "https:" || url.hostname !== "image.uniqlo.com") return null
    return url.toString()
  } catch {
    return null
  }
}

async function downloadImage(url) {
  const bytes = await engine.fetchBytes(url)
  if (!bytes || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return null
  return bytes
}

let tfApi = null
let faceModel = null
const cutoutBytes = new Map()

function photoName(url) {
  try {
    return new URL(url).pathname.split("/").pop() || ""
  } catch {
    return ""
  }
}

function isCutout(entry) {
  const url = imageUrl(entry)
  if (!url) return false
  const name = photoName(url)
  if (!name.startsWith("goods_") || !/\.jpe?g$/i.test(name)) return false
  if (Array.isArray(entry?.model) && entry.model.length > 0) return false
  if (Array.isArray(entry?.gender) && entry.gender.length > 0) return false
  if (entry?.showProductsInImageLink === true) return false
  return true
}

function cutoutRank(url) {
  const name = photoName(url)
  if (url.includes("/item/")) return 0
  const sub = Number(name.match(/_sub(\d+)/)?.[1] || 90)
  if (sub === 14) return 1
  return 10 + sub
}

function cutoutUrls(detail, display) {
  const urls = []
  const main = detail?.images?.main?.[display]
  if (isCutout(main)) urls.push(imageUrl(main))
  const subs = Array.isArray(detail?.images?.sub) ? detail.images.sub : Object.values(detail?.images?.sub || {})
  for (const entry of subs) {
    if (!isCutout(entry)) continue
    const color = String(entry?.colorCode || "")
    if (color && color !== display) continue
    const url = imageUrl(entry)
    if (url) urls.push(url)
  }
  return [...new Set(urls)].sort((a, b) => cutoutRank(a) - cutoutRank(b) || a.localeCompare(b))
}

async function faceModelReady() {
  if (faceModel) return faceModel
  const tf = await import("@tensorflow/tfjs")
  await import("@tensorflow/tfjs-backend-cpu")
  const blazeface = await import("@tensorflow-models/blazeface")
  await tf.setBackend("cpu")
  await tf.ready()
  tfApi = tf
  faceModel = await blazeface.load()
  return faceModel
}

function imageTensor(bytes) {
  const decoded = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 256 })
  const maxWidth = 480
  const scale = decoded.width > maxWidth ? maxWidth / decoded.width : 1
  const width = Math.max(1, Math.round(decoded.width * scale))
  const height = Math.max(1, Math.round(decoded.height * scale))
  const rgb = new Int32Array(width * height * 3)
  for (let y = 0; y < height; y += 1) {
    const sourceY = Math.min(decoded.height - 1, Math.floor(y / scale))
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(decoded.width - 1, Math.floor(x / scale))
      const input = (sourceY * decoded.width + sourceX) * 4
      const output = (y * width + x) * 3
      rgb[output] = decoded.data[input]
      rgb[output + 1] = decoded.data[input + 1]
      rgb[output + 2] = decoded.data[input + 2]
    }
  }
  return tfApi.tensor3d(rgb, [height, width, 3], "int32")
}

function faceProbability(face) {
  const probability = face?.probability
  const value = Array.isArray(probability) ? probability[0] : probability
  return typeof value === "number" ? value : 0
}

async function showsPerson(bytes) {
  const model = await faceModelReady()
  let image
  try {
    image = imageTensor(bytes)
    const found = await model.estimateFaces(image, false)
    return found.some((face) => faceProbability(face) >= 0.75)
  } catch {
    return true
  } finally {
    image?.dispose?.()
  }
}

async function loadCutout(url) {
  if (cutoutBytes.has(url)) return cutoutBytes.get(url)
  const bytes = await downloadImage(url)
  const keep = bytes && !(await showsPerson(bytes)) ? bytes : null
  cutoutBytes.set(url, keep)
  return keep
}

function sizeLabel(size, pld) {
  const base = String(size?.name || "").trim()
  const length = String(pld?.name || "").trim()
  if (!base) return ""
  const label = length && length !== "-" ? `${base} ${length}` : base
  return label.slice(0, 24)
}

async function buildProduct(item, bucket) {
  const code = productCode(item?.productId)
  if (!code) return null
  await pause(500)
  let detail
  let stock
  try {
    detail = (await getJson(`${API}/products/${code.code}/price-groups/${code.group}?httpFailure=true`)).result
    stock = await storeStock(code)
  } catch {
    return null
  }
  if (!detail || !stock) return null
  const gender = String(detail.genderCategory || item.genderCategory || "").toUpperCase()
  if (!bucket.genders.includes(gender)) return null
  const l2s = Array.isArray(detail.l2s) ? detail.l2s : []
  if (![...stock.values()].some((qty) => qty === 1)) return null
  const inStore = l2s.find((row) => stock.get(String(row.l2Id)) === 1)
  const priced = readPrice(inStore?.prices || detail.prices, inStore?.flags || detail.representative?.flags)
  const name = String(detail.name || item.name || "").trim()
  if (!name || name.length < 2 || !priced) return null
  const kids = bucket.key === "kids"
  const [subcategorySlug, subcategoryName] = kids ? ["clothing", "ტანსაცმელი"] : clothingSub(detail)
  const sizeOrder = new Map((detail.sizes || []).map((size, index) => [size.code, index]))
  const colorOrder = new Map((detail.colors || []).map((color, index) => [color.displayCode, index]))
  const byColor = new Map()
  for (const row of l2s) {
    const display = String(row.color?.displayCode || "")
    const sku = String(row.l2Id || "")
    const label = sizeLabel(row.size, row.pld)
    if (!display || !/^[0-9]{6,14}$/.test(sku) || !label) continue
    const list = byColor.get(display) || []
    const qty = row.sales === false ? 0 : stock.get(sku) === 1 ? 1 : 0
    const current = list.find((size) => size.label.toLowerCase() === label.toLowerCase())
    if (current) {
      if (current.qty === 0 && qty === 1) {
        current.qty = 1
        current.sku = sku
      }
      continue
    }
    list.push({
      label,
      sku,
      qty,
      order: (sizeOrder.get(row.size?.code) ?? 100) * 10 + Number(row.pld?.displayCode || 0),
    })
    byColor.set(display, list)
  }
  const id = `p_uq129991_${code.numeric}`
  const drafts = []
  for (const color of detail.colors || []) {
    const display = String(color.displayCode || "")
    const sizes = (byColor.get(display) || []).sort((a, b) => a.order - b.order).slice(0, 48)
    if (sizes.length === 0) continue
    const files = []
    for (const url of cutoutUrls(detail, display)) {
      if (files.length >= 4) break
      const bytes = await loadCutout(url)
      if (!bytes) continue
      files.push({ angle: files.length === 0 ? "main" : `s${files.length}`, url, bytes })
    }
    if (files.length === 0) continue
    const colorName = titleCase(color.name).slice(0, 40) || "Color"
    drafts.push({
      order: colorOrder.get(display) ?? 100,
      inStore: sizes.filter((size) => size.qty === 1).length,
      name: colorName,
      display,
      hex: colorHex(color.name, color.filterCode),
      files,
      sizes: sizes.map(({ label, sku, qty }) => ({ label, sku, qty })),
    })
  }
  const used = new Set()
  const ranked = drafts
    .sort((a, b) => b.inStore - a.inStore || a.order - b.order)
    .slice(0, 30)
    .map((color) => {
      let name = color.name
      if (used.has(name.toLowerCase())) name = `${name} ${color.display}`.slice(0, 40)
      used.add(name.toLowerCase())
      return { ...color, name }
    })
  if (ranked.length === 0 || !ranked.some((color) => color.sizes.some((size) => size.qty === 1))) return null
  const folder = new URL(`../public/uploads/products/${id}/`, import.meta.url)
  await mkdir(folder, { recursive: true })
  const colors = []
  for (const [index, color] of ranked.entries()) {
    const images = []
    for (const file of color.files.slice(0, 4)) {
      const webp = await engine.encodeWebp(file.bytes)
      const bytes = webp || file.bytes
      const filename = `${index}-${file.angle}.${webp ? "webp" : "jpg"}`
      await writeFile(new URL(filename, folder), bytes)
      images.push(`/uploads/products/${id}/${filename}`)
    }
    if (images.length === 0) continue
    colors.push({ name: color.name, hex: color.hex, images, mainImage: 0, sizes: color.sizes })
  }
  if (colors.length === 0 || !colors.some((color) => color.sizes.some((size) => size.qty === 1))) {
    await rm(folder, { recursive: true, force: true })
    return null
  }
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: kids ? "kids" : "clothing",
    categoryName: kids ? "საბავშვო" : "ტანსაცმელი",
    subcategorySlug,
    subcategoryName,
    name: name.slice(0, 120),
    brand: "UNIQLO",
    source: `${SOURCE_PREFIX}${code.code}`,
    sourceUrl: `https://www.uniqlo.com/us/en/products/${code.code}/${code.group}`,
    store: "UNIQLO — Christiana Mall",
    ...pricedSale(priceOf, priced.cost, priced.compare ?? priced.cost, priced.endsAt),
    weightKg: weightKg(name, kids),
    delivery: "7d",
    descriptions: { ka: "", en: "" },
    kind: kids ? "kids-apparel" : "apparel",
    colors,
    tech: null,
    options: [],
  }
}

async function updateExisting() {
  await confirmStore()
  const products = await readProducts()
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX))
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length || 0}`, result: null, error: null })
  const checked = []
  const stocked = []
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    const code = productCode(String(product.source || "").slice(SOURCE_PREFIX.length))
    if (!code) continue
    let stock
    try {
      stock = await storeStock(code)
    } catch (error) {
      if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
      stock = null
    }
    if (!stock) continue
    for (const color of product.colors) {
      for (const size of color.sizes) {
        if (!size.sku) continue
        size.qty = stock.get(String(size.sku)) === 1 ? 1 : 0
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

async function addNew(limit) {
  await writeProgress({ running: true, message: `მუშავდება 0 / ${limit}`, result: null, error: null })
  await confirmStore()
  await faceModelReady()
  const share = quotas(limit)
  const products = await readProducts()
  const existing = new Set(
    products
      .filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX))
      .map((product) => product.source.slice(SOURCE_PREFIX.length)),
  )
  const saved = await engine.readCheckpoint()
  const cursors = saved?.mode === "add" && saved.done !== true && saved.cursors && typeof saved.cursors === "object" ? saved.cursors : {}
  let added = saved?.mode === "add" && saved.done !== true && Number.isFinite(saved.added) ? saved.added : 0
  for (const bucket of BUCKETS) {
    const goal = share[bucket.key]
    let got = 0
    for (let offset = Number(cursors[bucket.key]) || 0; got < goal && offset < 2500; offset += 36) {
      let page
      try {
        page = await listPage(bucket.path, offset)
      } catch {
        break
      }
      if (page.items.length === 0) break
      for (const item of page.items) {
        if (got >= goal || added >= limit) break
        const code = productCode(item.productId)
        const gender = String(item.genderCategory || "").toUpperCase()
        if (!code || existing.has(code.code) || !bucket.genders.includes(gender)) continue
        await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
        await engine.noteProduct()
        cursors[bucket.key] = offset
        await engine.writeCheckpoint({ mode: "add", cursors, added, done: false })
        let product = null
        try {
          product = await buildProduct(item, bucket)
        } catch (error) {
          if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
          product = null
        }
        if (!product) continue
        products.push(product)
        existing.add(code.code)
        await writeProducts(products)
        added += 1
        got += 1
        await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
      }
      if (offset + page.items.length >= page.total) break
    }
  }
  await engine.writeCheckpoint({ mode: "add", cursors, added, done: true })
  await writeProgress({
    running: false,
    message: null,
    result: added > 0 ? `დაემატა ${added} ახალი მოდელი.` : "ახალი მოდელი ვერ მოიძებნა.",
    error: null,
  })
}

async function upload(site, token, body) {
  const response = await fetch(new URL("/api/scanners/uniqlo", site), {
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
      already = new Set(JSON.parse(await readFile(new URL("../data/uq-synced-ids.json", import.meta.url), "utf8")))
    } catch {
      already = new Set()
    }
  }
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX) && !already.has(product.id))
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length || 0}`, result: null, error: null })
  if (targets.length === 0) {
    await writeProgress({ running: false, message: null, result: "მოდელი ჯერ არ არის.", error: null })
    return
  }
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    await pause(800)
    for (const color of product.colors) {
      for (const image of color.images) {
        const filename = image.split("/").pop()
        const bytes = await readFile(new URL(`../public${image}`, import.meta.url))
        await pause(250)
        await upload(site, token, { kind: "image", id: product.id, name: filename, data: bytes.toString("base64") })
      }
    }
    await upload(site, token, { kind: "product", product })
  }
  if (fresh) {
    const saved = [...already, ...targets.map((product) => product.id)]
    await writeFile(new URL("../data/uq-synced-ids.json", import.meta.url), JSON.stringify(saved))
  }
  await writeProgress({ running: false, message: null, result: `სერვერზე გადავიდა ${targets.length} მოდელი.`, error: null })
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
const mode = process.argv[2]
const limit = Math.min(100, Math.max(1, Number(process.argv[3]) || 100))
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"

if (invokedDirectly) {
try {
  if (mode === "update") await updateExisting()
  else if (mode === "add") await addNew(limit)
  else if (mode === "sync") await sync(site, readEnv("SCANNER_UPLOAD_TOKEN"), process.argv[3] === "fresh")
  else throw new Error("mode")
} catch (error) {
  const message = error instanceof Error ? error.message : ""
  const store = message === "store"
  await writeProgress({
    running: false,
    message: null,
    result: null,
    error:
      message === BLOCK_MESSAGE
        ? message
        : store
          ? "Christiana Mall ვერ დადასტურდა."
          : message === "missing"
            ? "სერვერზე ეს სკანერი ჯერ არ დგას."
            : "სკანერი ვერ გაეშვა. თავიდან სცადე.",
  })
  process.exitCode = 1
} finally {
  await engine.close()
}
}
