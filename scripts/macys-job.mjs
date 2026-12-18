import { mkdir, readFile, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"
import { BaseScannerEngine, BLOCK_MESSAGE, explainScanError, paintMatrix, priceOf, scanMessage, standardPrice, storePickup, variantMatrix } from "./scanners/engine.mjs"

const engine = new BaseScannerEngine({
  store: "macys",
  homeUrl: "https://www.macys.com/",
  geolocation: { latitude: 39.67745, longitude: -75.6537 },
  permissions: ["geolocation"],
})

const SOURCE_PREFIX = "macys:74:"
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/macys-progress.json", import.meta.url)

const PLACES = {
  wallets: { categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "wallets", subcategoryName: "საფულეები", weightKg: 0.3 },
  bags: { categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "bags", subcategoryName: "ჩანთები", weightKg: 0.9 },
  classic: { categorySlug: "watches", categoryName: "საათები", subcategorySlug: "classic", subcategoryName: "კლასიკური", weightKg: 0.2 },
  smart: { categorySlug: "watches", categoryName: "საათები", subcategorySlug: "smart", subcategoryName: "სმარტ საათები", weightKg: 0.15 },
  perfume: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "perfume", subcategoryName: "სუნამოები", weightKg: 0.4 },
  skincare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "skincare", subcategoryName: "კოსმეტიკა", weightKg: 0.4 },
  makeup: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "makeup", subcategoryName: "მაკიაჟი", weightKg: 0.3 },
  haircare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "haircare", subcategoryName: "თავის მოვლა", weightKg: 0.5 },
  shoes: { categorySlug: "shoes", categoryName: "ფეხსაცმელი", subcategorySlug: "unisex", subcategoryName: "ფეხსაცმელი", weightKg: 0.9 },
  tshirts: { categorySlug: "clothing", categoryName: "ტანსაცმელი", subcategorySlug: "tshirts", subcategoryName: "მაისურები", weightKg: 0.4 },
  pants: { categorySlug: "clothing", categoryName: "ტანსაცმელი", subcategorySlug: "pants", subcategoryName: "შარვლები", weightKg: 0.6 },
  hoodies: { categorySlug: "clothing", categoryName: "ტანსაცმელი", subcategorySlug: "hoodies", subcategoryName: "ჰუდები", weightKg: 0.6 },
  jackets: { categorySlug: "clothing", categoryName: "ტანსაცმელი", subcategorySlug: "jackets", subcategoryName: "ქურთუკები", weightKg: 0.8 },
  sale: { categorySlug: "sale", categoryName: "ფასდაკლება", subcategorySlug: "clearance", subcategoryName: "Sale / Clearance", weightKg: 0.5 },
}

const LISTINGS = {
  perfume: "https://www.macys.com/shop/makeup-and-perfume/perfume?id=277259",
  shoes: "https://www.macys.com/shop/shoes?id=13247",
  bags: "https://www.macys.com/shop/handbags-wallets-accessories?id=26846",
  watches: "https://www.macys.com/shop/jewelry-watches/watches?id=239616",
  sale: "https://www.macys.com/shop/sale/by-category?id=384073",
}

function readEnv(name) {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
  const line = text.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`))
  const value = line?.slice(name.length + 1).trim()
  if (!value) throw new Error(`${name} is missing`)
  return value
}

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms + Math.floor(Math.random() * 500)))
}

async function humanWait(page) {
  const ms = 5000 + Math.floor(Math.random() * 4001)
  if (page) await page.waitForTimeout(ms).catch(() => pause(ms))
  else await pause(ms)
}

async function connectChrome() {
  const page = await engine.open()
  await humanWait(page)
  return page
}

function onHome(url) {
  try {
    const parsed = new URL(url)
    return parsed.hostname === "www.macys.com" && (parsed.pathname === "/" || parsed.pathname === "")
  } catch {
    return false
  }
}

async function clickThrough(page, selector) {
  const link = page.locator(selector).first()
  await link.waitFor({ state: "visible", timeout: 15_000 })
  await link.scrollIntoViewIfNeeded().catch(() => {})
  await humanWait(page)
  const response = await Promise.all([
    page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 25_000 }).catch(() => null),
    link.click(),
  ]).then((result) => result[0])
  if (response) await engine.readNavigation(response)
  else if (await engine.pageBlocked()) await engine.registerBlock()
}

async function goHome(page) {
  if (onHome(page.url())) return
  await clickThrough(page, 'a[href="/"]')
}

async function openSection(page, group) {
  const listing = LISTINGS[group]
  if (!listing) throw new Error("group")
  const response = await page.goto(listing, { waitUntil: "domcontentloaded", timeout: 45_000 })
  await engine.readNavigation(response)
  await page.waitForSelector('a[href*="/shop/product/"]', { timeout: 20_000 }).catch(() => {})
}

function parseMacysLink(raw) {
  try {
    const url = new URL(raw)
    if (url.protocol !== "https:" || url.hostname !== "www.macys.com") return null
    return canonical(url.toString())
  } catch {
    return null
  }
}

async function openListedProduct(page, id) {
  const link = page.locator(`a[href*="ID=${id}"]`).first()
  if ((await link.count().catch(() => 0)) === 0) return false
  await link.scrollIntoViewIfNeeded().catch(() => {})
  await humanWait(page)
  const response = await Promise.all([
    page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 25_000 }).catch(() => null),
    link.click(),
  ]).then((result) => result[0])
  if (response) await engine.readNavigation(response)
  await page.waitForSelector("h1", { timeout: 15_000 }).catch(() => {})
  return page.url().includes(`ID=${id}`)
}

async function backToListing(page, group) {
  const response = await page.goBack({ waitUntil: "domcontentloaded", timeout: 25_000 }).catch(() => null)
  if (response) await engine.readNavigation(response)
  await humanWait(page)
  if (/\/shop\/product\//.test(page.url())) await openSection(page, group)
}

async function nextListingPage(page) {
  const next = page.locator('a[rel="next"], a[aria-label*="Next" i], button[aria-label*="Next" i]').first()
  if ((await next.count().catch(() => 0)) === 0) return false
  if (!(await next.isVisible().catch(() => false))) return false
  await humanWait(page)
  const response = await Promise.all([
    page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 25_000 }).catch(() => null),
    next.click(),
  ]).then((result) => result[0])
  if (response) await engine.readNavigation(response)
  await page.waitForSelector('a[href*="/shop/product/"]', { timeout: 15_000 }).catch(() => {})
  return true
}

function groupOf(product) {
  if (product.categorySlug === "watches") return "watches"
  if (product.categorySlug === "beauty") return "perfume"
  return "bags"
}

function phrase(text, words) {
  return words.some((word) => {
    const body = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s-]+")
    return new RegExp(`(?:^|[^a-z0-9])${body}(?=$|[^a-z0-9])`, "i").test(text)
  })
}

function placeFromPage(name, crumbs) {
  const text = `${(crumbs || []).join(" ")} ${name || ""}`.toLowerCase()
  if (phrase(text, ["smart watch", "smartwatch", "smart-watch"])) return "smart"
  if (!/\bwatch\s+(band|strap|box|winder)\b/i.test(text) && phrase(text, ["watch", "watches"])) return "classic"
  if (phrase(text, ["card case", "wristlet", "wallet", "wallets"])) return "wallets"
  if (phrase(text, ["handbag", "handbags", "tote", "totes", "crossbody", "shoulder bag", "backpack", "backpacks", "satchel", "satchels", "purse", "purses"])) return "bags"
  if (phrase(text, ["sneaker", "sneakers", "shoe", "shoes", "boot", "boots", "bootie", "booties", "sandal", "sandals", "heel", "heels", "loafer", "loafers", "slipper", "slippers", "pump", "pumps"])) return "shoes"
  if (phrase(text, ["eau de parfum", "eau de toilette", "perfume", "perfumes", "parfum", "cologne", "colognes", "fragrance", "fragrances"])) return "perfume"
  if (phrase(text, ["lipstick", "mascara", "foundation", "concealer", "blush", "eyeshadow", "makeup"])) return "makeup"
  if (phrase(text, ["shampoo", "conditioner", "hair care", "haircare"])) return "haircare"
  if (phrase(text, ["moisturizer", "moisturiser", "moisturizing", "lotion", "cream", "serum", "cleanser", "sunscreen", "skin care", "skincare", "cosmetic", "cosmetics"])) return "skincare"
  if (phrase(text, ["hoodie", "hoodies", "sweatshirt"])) return "hoodies"
  if (phrase(text, ["jacket", "jackets", "coat", "coats", "blazer"])) return "jackets"
  if (phrase(text, ["jeans", "jean", "pants", "pant", "trousers", "trouser", "shorts"])) return "pants"
  if (phrase(text, ["t-shirt", "tshirt", "tee", "shirt", "dress", "sweater", "blouse"])) return "tshirts"
  return null
}

function placeKeyFor(name, crumbs, group) {
  return placeFromPage(name, crumbs) || (group === "watches" ? "classic" : PLACES[group] ? group : null)
}

const MACYS_MARKERS = ["christiana", "19702"]

function macysPickup(text) {
  return storePickup(text, MACYS_MARKERS) === true
}

let batch = null
const batchLines = []

async function writeProgress(progress) {
  if (batch && progress?.running === false) {
    const line = progress.result || progress.error
    if (typeof line === "string" && line) batch.notes.push(line)
    return
  }
  const next = batch && progress?.running === true
    ? { ...progress, message: `მუშავდება ${batch.index} / ${batch.total}` }
    : progress
  await mkdir(new URL("../data/", import.meta.url), { recursive: true })
  await writeFile(progressPath, `${JSON.stringify(next)}\n`)
}

const inboxPath = new URL("../data/macys-inbox.json", import.meta.url)

async function readProducts() {
  return JSON.parse(await readFile(productsPath, "utf8"))
}

async function readInbox() {
  try {
    const parsed = JSON.parse(await readFile(inboxPath, "utf8"))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function writeInbox(products) {
  await mkdir(new URL("../data/", import.meta.url), { recursive: true })
  await writeFile(inboxPath, `${JSON.stringify(products, null, 2)}\n`)
}

async function inboxHas(id) {
  const inbox = await readInbox()
  return inbox.some((product) => product?.id === `p_macys74_${id}` || String(product?.source || "") === `${SOURCE_PREFIX}${id}`)
}

async function rememberInbox(product) {
  const inbox = await readInbox()
  await writeInbox([...inbox.filter((item) => item?.id !== product.id), product])
}

async function publishInbox() {
  const inbox = await readInbox()
  if (!inbox.length) return
  const products = await readProducts()
  const ids = new Set(products.map((product) => product.id))
  const fresh = inbox.filter((product) => product?.id && !ids.has(product.id))
  if (fresh.length) await writeProducts([...products, ...fresh])
  await writeInbox([])
}

async function writeProducts(products) {
  await writeFile(productsPath, `${JSON.stringify(products, null, 2)}\n`)
}

function dollars(text, label) {
  const match = text.match(new RegExp(`${label}[\\s\\S]{0,80}\\$([0-9,]+(?:\\.[0-9]{2})?)`, "i"))
  if (!match) return null
  const value = Number(match[1].replace(/,/g, ""))
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null
}

function readPrices(text) {
  const head = String(text || "").slice(0, 1600)
  const early = [...head.matchAll(/\$([0-9,]+\.[0-9]{2})/g)]
    .map((item) => Number(item[1].replace(/,/g, "")))
    .filter((value) => Number.isFinite(value) && value > 0)
  if (early.length) return standardPrice(text, early[0], early[1] > early[0] ? early[1] : null)
  const current = dollars(text, "Current price") ?? dollars(text, "Now") ?? dollars(text, "Clearance")
  const previous = dollars(text, "Previous price")
  if (current) return standardPrice(text, current, previous)
  const amounts = [...String(text || "").matchAll(/\$([0-9,]+\.[0-9]{2})/g)].map((item) => Number(item[1].replace(/,/g, "")))
  if (!amounts.length || !Number.isFinite(amounts[0]) || amounts[0] <= 0) return null
  return standardPrice(text, amounts[0], amounts[1] > amounts[0] ? amounts[1] : null)
}

function canonical(href) {
  try {
    const url = new URL(href, "https://www.macys.com")
    const id = url.searchParams.get("ID") || ""
    const slug = url.pathname.match(/\/shop\/product\/([^/]+)/)?.[1]?.toLowerCase() || ""
    if (!/^[0-9]{5,12}$/.test(id) || !/^[a-z0-9.]+(?:-[a-z0-9.]+)*$/.test(slug)) return null
    return { id, url: `https://www.macys.com/shop/product/${slug}?ID=${id}` }
  } catch {
    return null
  }
}

async function snapshot(page) {
  const shot = await page.evaluate(() => {
    const id = new URL(location.href).searchParams.get("ID") || ""
    const name = (document.querySelector("h1")?.innerText || "").replace(/\s+/g, " ").trim()
    const brand =
      [...document.querySelectorAll("a")]
        .map((link) => (link.innerText || "").replace(/\s+/g, " ").trim())
        .find((text) => text.length > 1 && text.length < 40 && name.toLowerCase().startsWith(text.toLowerCase())) || ""
    const text = (document.body?.innerText || "").slice(0, 20000)
    const images = []
    const videoPhoto = (src) => /\.mp4|\.webm|\.m3u8|\/video(?:s|player)?\/|video[-_](?:thumb|poster|tile|preview)|i\.ytimg\.com/i.test(src)
    const addImage = (src) => {
      if (!/macysassets\.com|scene7\.com/i.test(src) || /swatch|sprite|logo|icon/i.test(src) || videoPhoto(src)) return
      const sized = `${src.split("?")[0]}?op_sharpen=1&wid=800&fit=fit,1&fmt=webp`
      if (!images.includes(sized) && images.length < 8) images.push(sized)
    }
    addImage(document.querySelector('meta[property="og:image"]')?.getAttribute("content") || "")
    for (const img of document.querySelectorAll("img")) {
      const slide = img.closest("li, figure, button, [role='listitem']")
      const label = `${img.getAttribute("alt") || ""} ${slide?.getAttribute("aria-label") || ""}`
      if (/\bvideo\b|play video/i.test(label) || slide?.querySelector("video, source[type^='video']")) continue
      addImage(img.currentSrc || img.src || "")
    }
    const crumbs = []
    const addCrumb = (value) => {
      const label = String(value || "").replace(/\s+/g, " ").trim()
      if (!label || label.length > 60 || /^home$/i.test(label) || crumbs.includes(label)) return
      crumbs.push(label)
    }
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const parsed = JSON.parse(script.textContent || "")
        const blocks = Array.isArray(parsed) ? parsed : [parsed]
        for (const block of blocks) {
          const type = block?.["@type"]
          const types = Array.isArray(type) ? type : [type]
          if (!types.includes("BreadcrumbList")) continue
          for (const item of block.itemListElement || []) addCrumb(item?.name || item?.item?.name)
        }
      } catch {
        /* breadcrumb json is optional */
      }
    }
    const crumbRoot = document.querySelector('[aria-label*="breadcrumb" i], [class*="breadcrumb" i], [data-auto="breadcrumbs"]')
    if (crumbRoot) {
      for (const el of crumbRoot.querySelectorAll("a, span")) addCrumb(el.textContent)
    }
    const colors = []
    for (const el of document.querySelectorAll("[aria-label]")) {
      const label = (el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim()
      if (/^colou?r\b/i.test(label)) {
        const color = label.replace(/^colou?r\s*[:\-]?\s*/i, "").trim()
        if (color && !colors.includes(color)) colors.push(color)
      }
    }
    const sizes = []
    for (const el of document.querySelectorAll("[aria-label]")) {
      const label = (el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim()
      if (!/^size\b/i.test(label)) continue
      const size = label.replace(/^size\s*[:\-]?\s*/i, "").trim()
      if (size && !/^one size$/i.test(size) && !sizes.includes(size)) sizes.push(size)
    }
    for (const el of document.querySelectorAll("button, [role='radio'], [role='option'], label")) {
      const label = (el.getAttribute("aria-label") || el.innerText || "").replace(/\s+/g, " ").trim()
      const volume = label.match(/(\d+(?:\.\d+)?)\s*(fl\.?\s*oz|oz|ml)\b/i)
      if (!volume) continue
      const size = `${volume[1]} ${/ml/i.test(volume[2]) ? "ml" : "oz"}`
      if (!sizes.includes(size)) sizes.push(size)
    }
    const selected = text.match(/Color:\s*([A-Za-z][A-Za-z0-9 /-]{1,40})/)
    if (!colors.length && selected?.[1]) colors.push(selected[1].trim())
    return { id, name, brand, text, images, crumbs, colors, sizes }
  })
  const pickup = macysPickup(shot.text)
  let variants = []
  if (shot.colors.length && shot.sizes.length) {
    variants = shot.colors.flatMap((color) => shot.sizes.map((size) => ({ color, size, pickup, images: shot.images })))
  } else if (shot.colors.length) {
    variants = shot.colors.map((color) => ({ color, size: "", pickup, images: shot.images }))
  } else if (shot.sizes.length) {
    variants = shot.sizes.map((size) => ({ color: "", size, pickup, images: shot.images }))
  } else {
    variants = [{ color: "", size: "", pickup, images: shot.images }]
  }
  return { ...shot, variants, pagePickup: pickup }
}

async function openProduct(page, id, group) {
  const opened = await openListedProduct(page, id)
  if (!opened) return null
  const shot = await snapshot(page)
  await backToListing(page, group)
  return shot
}

function sizeLabel(text) {
  const match = text.match(/(\d+(?:\.\d+)?)\s*(fl\.?\s*oz|oz|ml)\b/i)
  if (!match) return ""
  return `${match[1]} ${/ml/i.test(match[2]) ? "ml" : "oz"}`.slice(0, 24)
}

async function readSizePickup(page) {
  const sizes = await page.evaluate(() => {
    const found = []
    const add = (value) => {
      const match = String(value || "").replace(/\s+/g, " ").trim().match(/(\d+(?:\.\d+)?)\s*(fl\.?\s*oz|oz|ml)\b/i)
      if (!match) return
      const size = `${match[1]} ${/ml/i.test(match[2]) ? "ml" : "oz"}`
      if (!found.includes(size)) found.push(size)
    }
    for (const el of document.querySelectorAll("button, [role='radio'], [role='option'], label")) {
      add(el.getAttribute("aria-label"))
      add(el.innerText)
    }
    return found.slice(0, 12)
  }).catch(() => [])
  const rows = []
  for (const size of sizes) {
    const escaped = size.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const button = page.locator("button, [role='radio'], label").filter({ hasText: new RegExp(escaped, "i") }).first()
    if (await button.count().catch(() => 0)) await button.click({ timeout: 4000 }).catch(() => {})
    await page.waitForTimeout(800).catch(() => {})
    const text = await page.evaluate(() => {
      let stored = ""
      try { stored = localStorage.getItem("commonstorelocation") || "" } catch { /* the radio text still counts */ }
      const radio = [...document.querySelectorAll("[role='radio']")].find((el) => /pick/i.test(el.innerText || el.getAttribute("aria-label") || ""))
      return `${stored}\n${radio?.innerText || ""}\n${radio?.getAttribute("aria-label") || ""}`
    }).catch(() => "")
    rows.push({ color: "", size, pickup: macysPickup(text), images: [] })
  }
  return rows
}

async function buildProduct(page, link, group) {
  const shot = await snapshot(page)
  if (!shot?.name || shot.id !== link.id) return null
  if (/this item is (?:currently )?unavailable/i.test(shot.text) && !shot.pagePickup) return null
  const placeKey = placeKeyFor(shot.name, shot.crumbs || [], group)
  const place = PLACES[placeKey]
  if (!place) return null
  const prices = readPrices(shot.text)
  if (!prices) return null
  const volume = sizeLabel(shot.text)
  let sourceRows = shot.variants || []
  if (!sourceRows.some((row) => row.pickup)) {
    const sized = await readSizePickup(page)
    if (sized.some((row) => row.pickup) || sourceRows.length === 0) sourceRows = sized
  }
  const rows = sourceRows.map((row) => ({
    color: row.color,
    size: row.size || volume,
    pickup: row.pickup === true,
    images: row.images?.length ? row.images : shot.images,
  }))
  const matrix = variantMatrix(rows)
  if (!matrix) return null
  const saved = await engine.saveVariantPhotos(`p_macys74_${link.id}`, matrix)
  if (!saved) return null
  const priced = priceOf(prices.current, prices.previous)
  const description = await engine.readProductCopy(page)
  return {
    id: `p_macys74_${link.id}`,
    createdAt: new Date().toISOString(),
    categorySlug: place.categorySlug,
    categoryName: place.categoryName,
    subcategorySlug: place.subcategorySlug,
    subcategoryName: place.subcategoryName,
    name: shot.name.slice(0, 120),
    brand: (shot.brand || shot.name.split(/\s+/)[0] || "Macy's").slice(0, 40),
    source: `${SOURCE_PREFIX}${link.id}`,
    sourceUrl: link.url,
    inStock: saved.inStock,
    store: "Macy's — Christiana Mall",
    ...priced,
    weightKg: place.weightKg,
    delivery: "7d",
    descriptions: { ka: description, en: description },
    kind: place.categorySlug === "shoes" ? "shoes" : "simple",
    colors: saved.colors,
    tech: null,
    options: [],
  }
}

async function upload(site, token, body) {
  const response = await fetch(new URL("/api/scanners/macys", site), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(response.status === 404 ? "missing" : "upload")
}

function shelfPrice(product, next) {
  if (!(next > 0)) return
  const previous = product.storePrice
  product.storePrice = next
  product.costUsd = next
  if (typeof previous !== "number" || product.sellingPrice === previous) {
    product.sellingPrice = next
    product.priceUsd = next
  }
}

async function refreshOffer(page, url) {
  const opened = await page.goto(String(url), { waitUntil: "domcontentloaded", timeout: 45_000 })
  await engine.readNavigation(opened)
  const shot = await snapshot(page)
  return { status: 200, variants: shot.variants || [], priceText: shot.text || "" }
}

async function updateExisting() {
  if (engine.singleStep()) return
  engine.beginRefresh()
  const products = await readProducts()
  const targets = []
  for (const product of products) {
    if (!String(product.source || "").startsWith(SOURCE_PREFIX)) continue
    if (!engine.refreshDue(product, await engine.isPriority(product))) continue
    const url = typeof product.sourceUrl === "string" ? product.sourceUrl : ""
    const webId = String(product.source || "").slice(SOURCE_PREFIX.length)
    if (!url.startsWith("https://www.macys.com/shop/product/") || !/^[0-9]{5,12}$/.test(webId)) continue
    targets.push(product)
  }
  if (targets.length === 0) {
    await writeProgress({ running: false, message: null, result: "განახლების ვადა ჯერ არ მოსულა.", error: null })
    return
  }
  const page = await engine.open({ home: false })
  const opened = await page.goto(String(targets[0].sourceUrl), { waitUntil: "domcontentloaded", timeout: 45_000 })
  await engine.readNavigation(opened)
  const checked = []
  const stocked = []
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    const source = String(product.source || "")
    let offer = null
    try {
      offer = await refreshOffer(page, product.sourceUrl)
    } catch (error) {
      if (engine.halted || (error instanceof Error && (error.message === BLOCK_MESSAGE || scanMessage(error.message)))) throw error
      offer = null
    }
    if (!offer || offer.status !== 200) continue
    const prices = readPrices(offer.priceText || "")
    if (prices?.current) shelfPrice(product, prices.current)
    if (Array.isArray(offer.variants) && offer.variants.length) {
      paintMatrix(product, variantMatrix(offer.variants, { requirePickup: false }))
    }
    engine.stamp(product, await engine.isPriority(product))
    checked.push(source)
    if (product.inStock) stocked.push(source)
    await writeProducts(products)
  }
  await engine.close()
  if (!engine.halted && checked.length) {
    const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"
    await upload(site, readEnv("SCANNER_UPLOAD_TOKEN"), { kind: "scan-complete", checked, stocked })
  }
  await writeProgress({ running: false, message: null, result: `განახლდა ${checked.length} მოდელი.`, error: null })
}

async function addDirect(page, link, group) {
  const products = await readProducts()
  const existing = new Set(
    products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length)),
  )
  if (existing.has(link.id)) {
    await writeProgress({ running: false, message: null, result: "ეს პროდუქტი უკვე არის საიტზე", error: null })
    return
  }
  if (await inboxHas(link.id)) {
    await writeProgress({ running: false, message: null, result: "ეს პროდუქტი უკვე ჩამოტვირთულია.", error: null })
    return
  }
  await writeProgress({ running: true, message: "მუშავდება 1 / 1", result: null, error: null })
  let response = null
  for (let attempt = 0; attempt < 3 && !page.url().includes(`ID=${link.id}`); attempt += 1) {
    response = await page.goto(link.url, { waitUntil: "domcontentloaded", timeout: 45_000 }).catch(() => null)
    if (response) await engine.readNavigation(response)
    await page.waitForTimeout(1000)
  }
  await page.waitForSelector("h1", { timeout: 15_000 }).catch(() => {})
  const product = page.url().includes(`ID=${link.id}`) ? await buildProduct(page, link, group) : null
  if (!product) {
    await writeProgress({ running: false, message: null, result: "ამ ფილიალში პიკაპი არ არის.", error: null })
    return
  }
  await rememberInbox(product)
  await writeProgress({ running: false, message: null, result: "ჩამოიტვირთა 1 ახალი მოდელი.", error: null })
}

async function addNew(group, limit, productUrl) {
  const direct = productUrl ? parseMacysLink(productUrl) : null
  if (productUrl && !direct) throw new Error("link")
  if (engine.singleStep()) {
    const taken = await engine.alreadyOnSite()
    if (taken) {
      await writeProgress({ running: false, message: null, result: taken, error: null })
      return
    }
    if (direct && (await inboxHas(direct.id))) {
      await writeProgress({ running: false, message: null, result: "ეს პროდუქტი უკვე ჩამოტვირთულია.", error: null })
      return
    }
    const page = await connectChrome()
    await addDirect(page, direct, group)
    return
  }
  const page = await connectChrome()
  await openSection(page, group)
  await writeProgress({ running: true, message: `მუშავდება 0 / ${limit}`, result: null, error: null })
  const products = await readProducts()
  const existing = new Set(
    products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length)),
  )
  const seen = new Set()
  let added = 0
  for (let pageIndex = 1; added < limit && pageIndex <= 25; pageIndex += 1) {
    if (pageIndex > 1 && !(await nextListingPage(page))) break
    await page.waitForSelector('a[href*="/shop/product/"]', { timeout: 15_000 }).catch(() => {})
    await humanWait(page)
    await engine.humanize()
    for (let step = 0; step < 2; step += 1) {
      await page.mouse.wheel(0, 900).catch(() => {})
      await pause(700)
    }
    const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[href*="/shop/product/"]')].map((link) => link.href))
    const links = []
    for (const href of hrefs) {
      const link = canonical(href)
      if (!link || seen.has(link.id)) continue
      seen.add(link.id)
      links.push(link)
    }
    if (links.length === 0) break
    for (const link of links) {
      if (added >= limit) break
      if (existing.has(link.id)) continue
      await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
      await engine.writeCheckpoint({ mode: "add", group, id: link.id, added, done: false })
      let product = null
      try {
        const opened = await openListedProduct(page, link.id)
        if (opened) product = await buildProduct(page, link, group)
        if (/\/shop\/product\//.test(page.url())) await backToListing(page, group)
      } catch (error) {
        if (engine.halted || (error instanceof Error && (error.message === BLOCK_MESSAGE || scanMessage(error.message)))) throw error
        product = null
      }
      if (!product) continue
      products.push(product)
      existing.add(link.id)
      await writeProducts(products)
      added += 1
    }
  }
  await engine.writeCheckpoint({ mode: "add", group, added, done: true })
  await writeProgress({
    running: false,
    message: null,
    result: added > 0 ? `დაემატა ${added} ახალი მოდელი.` : "ახალი მოდელი ვერ მოიძებნა.",
    error: null,
  })
}

async function sync(site, token, fresh) {
  await publishInbox()
  const products = await readProducts()
  let already = new Set()
  if (fresh) {
    try {
      already = new Set(JSON.parse(await readFile(new URL("../data/macys-synced-ids.json", import.meta.url), "utf8")))
    } catch {
      already = new Set()
    }
  }
  const owned = engine.linkedTargets(products, SOURCE_PREFIX, (product) => {
    const id = canonical(engine.linkUrl || "")?.id || ""
    return Boolean(id) && String(product.source || "") === `${SOURCE_PREFIX}${id}`
  })
  const targets = engine.singleStep() ? owned : owned.filter((product) => !already.has(product.id))
  const total = engine.singleStep() ? 1 : targets.length
  await writeProgress({ running: true, message: `მუშავდება ${targets.length ? 1 : 0} / ${total}`, result: null, error: null })
  if (targets.length === 0) {
    await writeProgress({ running: false, message: null, result: "Macy's-ის ნივთი ჯერ არ არის.", error: null })
    return
  }
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${total}`, result: null, error: null })
    await pause(800)
    const names = new Set()
    for (const color of product.colors || []) {
      for (const image of color.images || []) names.add(image.split("/").pop())
    }
    for (const option of product.options || []) {
      for (const image of option.images || []) names.add(image.split("/").pop())
    }
    for (const filename of names) {
      if (!filename) continue
      const bytes = await readFile(new URL(`../public/uploads/products/${product.id}/${filename}`, import.meta.url))
      await pause(300)
      await upload(site, token, { kind: "image", id: product.id, name: filename, data: bytes.toString("base64") })
    }
    await upload(site, token, { kind: "product", product })
  }
  if (fresh) {
    const saved = [...already, ...targets.map((product) => product.id)]
    await writeFile(new URL("../data/macys-synced-ids.json", import.meta.url), JSON.stringify(saved))
  }
  await writeProgress({ running: false, message: null, result: `სერვერზე გადავიდა ${targets.length} მოდელი.`, error: null })
}

async function storeCheck() {
  const page = await engine.open({ home: false })
  const response = await page.goto("https://www.macys.com/shop/product/item?ID=13463692", { waitUntil: "domcontentloaded", timeout: 45_000 })
  await engine.readNavigation(response)
  await page.waitForSelector("h1", { timeout: 15_000 }).catch(() => {})
  const storeSet = await engine.ensureDelawareStore(page)
  const body = await page.evaluate(() => (document.body?.innerText || "").slice(0, 8000)).catch(() => "")
  const sizes = await readSizePickup(page)
  const widget = await page.evaluate(() => {
    let name = ""
    try {
      name = JSON.parse(localStorage.getItem("commonstorelocation") || "{}").name || ""
    } catch { /* the radio text is enough */ }
    const radio = [...document.querySelectorAll("[role='radio']")].find((el) => /pick/i.test(el.innerText || el.getAttribute("aria-label") || ""))
    return { name, radio: (radio?.innerText || "").replace(/\s+/g, " ").slice(0, 160) }
  }).catch(() => null)
  console.log(JSON.stringify({ url: page.url(), storeSet, widget, sizes }))
}

async function probe() {
  const page = await connectChrome()
  await openSection(page, "bags")
  const listing = await page.evaluate(() => ({
    title: document.title,
    links: document.querySelectorAll('a[href*="/shop/product/"]').length,
  }))
  const href = await page.evaluate(() => document.querySelector('a[href*="/shop/product/"]')?.href || "")
  const id = canonical(href)?.id || ""
  const shot = id ? await openProduct(page, id, "bags") : null
  console.log(
    JSON.stringify({
      listing,
      name: shot?.name || "",
      brand: shot?.brand || "",
      price: shot ? readPrices(shot.text) : null,
      place: shot ? placeFromPage(shot.name, shot.crumbs || []) : null,
      variants: shot?.variants?.length || 0,
    }),
  )
}

async function addLinks(group, links) {
  batchLines.length = 0
  batch = { index: 1, total: links.length, notes: [] }
  for (let i = 0; i < links.length; i += 1) {
    batch.index = i + 1
    batch.notes = []
    engine.bindLink(links[i])
    await writeProgress({ running: true, message: `მუშავდება ${i} / ${links.length}`, result: null, error: null })
    await addNew(group, 1, links[i])
    const note = batch.notes[batch.notes.length - 1]
    if (note) batchLines.push(`ლინკი ${i + 1}: ${note}`)
  }
  batch = null
  await writeProgress({ running: false, message: null, result: batchLines.join("\n"), error: null })
}

async function syncLinks(site, token, links) {
  batchLines.length = 0
  batch = { index: 1, total: links.length, notes: [] }
  for (let i = 0; i < links.length; i += 1) {
    batch.index = i + 1
    batch.notes = []
    engine.bindLink(links[i])
    await sync(site, token, false)
    const note = batch.notes[batch.notes.length - 1]
    if (note) batchLines.push(`ლინკი ${i + 1}: ${note}`)
  }
  batch = null
  await writeProgress({ running: false, message: null, result: batchLines.join("\n"), error: null })
}

const mode = process.argv[2]
const group = LISTINGS[process.argv[4]] ? process.argv[4] : "bags"
const links = process.argv.slice(5).filter((item) => typeof item === "string" && item.startsWith("https://")).slice(0, 5)
const productUrl = links[0] || ""
const limit = productUrl ? 1 : Math.min(50, Math.max(1, Number(process.argv[3]) || 50))
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"

try {
  if (mode === "add" && links.length > 1) await addLinks(group, links)
  else if (mode === "sync" && links.length > 1) await syncLinks(site, readEnv("SCANNER_UPLOAD_TOKEN"), links)
  else {
    engine.bindLink(productUrl)
    if (mode === "update") {
      await writeProgress({ running: false, message: null, result: null, error: "განახლება მხოლოდ გადახდისას მოწმდება." })
    }
    else if (mode === "add") await addNew(group, limit, productUrl)
    else if (mode === "sync") await sync(site, readEnv("SCANNER_UPLOAD_TOKEN"), process.argv[3] === "fresh")
    else if (mode === "probe") await probe()
    else if (mode === "storecheck") await storeCheck()
    else throw new Error("mode")
  }
} catch (error) {
  const message = error instanceof Error ? error.message : ""
  if (mode === "storecheck") console.error(message)
  if (mode !== "probe" && mode !== "storecheck") {
    batch = null
    const shown = explainScanError(message)
    console.error(shown)
    await writeProgress({
      running: false,
      message: null,
      result: batchLines.length ? batchLines.join("\n") : null,
      error: shown,
    })
  }
  process.exitCode = 1
} finally {
  await engine.close()
}
