import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"

function applyMarkup(cost, compareCost) {
  const profit = Math.max(10, cost * 0.15)
  const priceUsd = Math.ceil((cost + profit + 0.3) / 0.955 - 1e-6)
  const compareAtUsd =
    compareCost !== null && compareCost > cost
      ? Math.ceil((compareCost + Math.max(10, compareCost * 0.15) + 0.3) / 0.955 - 1e-6)
      : null
  return {
    costUsd: Math.round(cost * 100) / 100,
    priceUsd,
    compareAtUsd: compareAtUsd !== null && compareAtUsd > priceUsd ? compareAtUsd : null,
  }
}

const SOURCE_PREFIX = "famousfootwear:03591:"
const ANGLES = ["pair", "right", "left", "top", "back", "bottom"]
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/scan-progress.json", import.meta.url)
const cacheDirectory = new URL("../data/ff-cache/", import.meta.url)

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
  const response = await fetch("https://platform.cloud.coveo.com/rest/search/v3", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ organizationId: "caleresproduction4uzryqju", searchHub: "FamousFootwear", ...body }),
  })
  if (!response.ok) throw new Error("catalog")
  return response.json()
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

function cacheFile(url) {
  return new URL(`${createHash("sha256").update(url).digest("hex")}.jpg`, cacheDirectory)
}

async function downloadImage(url) {
  try {
    const cached = await readFile(cacheFile(url))
    if (cached[0] === 0xff && cached[1] === 0xd8) return cached
  } catch {
    // The photo is not in the local cache yet.
  }
  await pause(400)
  const response = await fetch(url)
  if (!response.ok) return null
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.length < 1000 || bytes.length > 400_000) return null
  await mkdir(cacheDirectory, { recursive: true })
  await writeFile(cacheFile(url), bytes)
  return bytes
}

async function upload(site, uploadToken, body) {
  const response = await fetch(new URL("/api/scanners/famousfootwear", site), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${uploadToken}` },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error("upload")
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
  await writeProgress({ running: false, message: null, result: `განახლდა ${targets.length} მოდელი.`, error: null })
}

async function popularGroups(token, storeStyles, existing, limit) {
  const chosen = []
  const seen = new Set(existing)
  for (let first = 0; chosen.length < limit && first < 2500; first += 40) {
    await pause(900)
    const json = await search(token, {
      aq: "@objecttype==SellableItem @source==20000_FamousFootwear_Catalog @webdepartment==Shoes",
      sortCriteria: "@totalreviewcount descending",
      numberOfResults: 40,
      firstResult: first,
      fieldsToInclude: ["productgroupid", "itemnumber"],
    })
    const rows = json.results || []
    if (rows.length === 0) break
    for (const row of rows) {
      const group = String(row.raw?.productgroupid || "")
      const style = String(row.raw?.itemnumber || "")
      if (!group || seen.has(group) || !storeStyles.has(style)) continue
      seen.add(group)
      chosen.push(group)
      if (chosen.length >= limit) break
    }
  }
  return chosen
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
    ],
  )
  const variants = await allRows(token, `@objecttype==Variant @source==20000_FamousFootwear_Catalog @productgroupid==${group}`, [
    "sku",
    "productsize",
    "productwidth",
  ])
  const byStyle = new Map()
  for (const item of items) {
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
      const bytes = await downloadImage(url)
      if (!bytes) continue
      const filename = `${index}-${angle}.jpg`
      const folder = new URL(`../public/uploads/products/${id}/`, import.meta.url)
      await mkdir(folder, { recursive: true })
      await writeFile(new URL(filename, folder), bytes)
      images.push(`/uploads/products/${id}/${filename}`)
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
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: "shoes",
    categoryName: "ფეხსაცმელი",
    subcategorySlug,
    subcategoryName,
    name: name.slice(0, 120),
    brand: brandName(first.branddisplayname || first.brand).slice(0, 40),
    source: `${SOURCE_PREFIX}${group}`,
    store: "Famous Footwear — Price's Corner",
    ...applyMarkup(price, Number.isFinite(original) && original > price ? original : null),
    weightKg: weightKg(name),
    delivery: "7d",
    descriptions: { ka: "", en: "" },
    kind: "shoes",
    colors,
    tech: null,
    options: [],
  }
}

async function publish(site, uploadToken, product) {
  for (const color of product.colors) {
    for (const image of color.images) {
      const filename = image.split("/").pop()
      const bytes = await readFile(new URL(`../public${image}`, import.meta.url))
      await pause(350)
      await upload(site, uploadToken, { kind: "image", id: product.id, name: filename, data: bytes.toString("base64") })
    }
  }
  await upload(site, uploadToken, { kind: "product", product })
}

async function addNew(token, uploadToken, site, limit) {
  await writeProgress({ running: true, message: "მუშავდება 0 / …", result: null, error: null })
  const skus = await storeSkus(token)
  const styles = new Set([...skus].map(styleOf))
  const products = await readProducts()
  const existing = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length))
  const groups = await popularGroups(token, styles, existing, limit)
  let added = 0
  for (const [index, group] of groups.entries()) {
    await writeProgress({ running: true, message: `მუშავდება ${index + 1} / ${groups.length}`, result: null, error: null })
    await pause(2400)
    const product = await buildProduct(token, group, skus)
    if (!product) continue
    products.push(product)
    await writeProducts(products)
    try {
      await publish(site, uploadToken, product)
    } catch {
      // The shoe is saved on this computer. The site upload can be repeated.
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

async function addGroups(token, uploadToken, site, groups) {
  await writeProgress({ running: true, message: "მუშავდება 0 / …", result: null, error: null })
  const skus = await storeSkus(token)
  const products = await readProducts()
  const existing = new Set(products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length)))
  const pending = groups.filter((group) => group && !existing.has(group))
  let added = 0
  for (const [index, group] of pending.entries()) {
    await writeProgress({ running: true, message: `მუშავდება ${index + 1} / ${pending.length}`, result: null, error: null })
    await pause(2400)
    const product = await buildProduct(token, group, skus)
    if (!product) continue
    products.push(product)
    await writeProducts(products)
    try {
      await publish(site, uploadToken, product)
    } catch {
      // The shoe is saved on this computer. The site upload can be repeated.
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
  const existing = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length))
  const groups = await popularGroups(token, styles, existing, limit)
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
  await mkdir(cacheDirectory, { recursive: true })
  await writeFile(new URL("../data/ff-plan.json", import.meta.url), `${JSON.stringify(planned)}\n`)
  await writeProgress({ running: false, message: null, result: `მზადაა ${planned.length} მოდელი.`, error: null })
}

const mode = process.argv[2]
const limit = Math.min(50, Math.max(1, Number(process.argv[3]) || 50))
const token = readEnv("FAMOUS_COVEO_TOKEN")
const uploadToken = readEnv("SCANNER_UPLOAD_TOKEN")
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"

try {
  if (mode === "update") await updateExisting(token, uploadToken, site)
  else if (mode === "add") await addNew(token, uploadToken, site, limit)
  else if (mode === "only") await addGroups(token, uploadToken, site, process.argv.slice(3))
  else if (mode === "plan") await plan(token, limit)
  else throw new Error("mode")
} catch {
  await writeProgress({ running: false, message: null, result: null, error: "სკანერი ვერ გაეშვა. თავიდან სცადე." })
  process.exitCode = 1
}
