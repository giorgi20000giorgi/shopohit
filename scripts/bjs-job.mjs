import { mkdir, readFile, writeFile } from "node:fs/promises"
import { BaseScannerEngine, BLOCK_MESSAGE, explainScanError, priceOf, rowsFromChoices, scanMessage, standardPrice, storePickup, variantMatrix } from "./scanners/engine.mjs"

const engine = new BaseScannerEngine({ store: "bjs", homeUrl: "https://www.bjs.com/" })
const SOURCE_PREFIX = "bjs:"
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/bjs-progress.json", import.meta.url)
const STORE_NAME = "BJ's — New Castle / Wilmington"

const CLUBS = [
  {
    id: "0015",
    urls: ["https://www.bjs.com/cl/new%20castle/0015"],
    needles: ["124 sunset", "19720"],
    markers: ["0015", "new castle", "19720"],
  },
  {
    id: "0354",
    urls: ["https://www.bjs.com/cl/elsmere/0354", "https://www.bjs.com/cl/wilmington/0354", "https://www.bjs.com/cl/newport/0354"],
    needles: ["kirkwood", "19805"],
    markers: ["0354", "kirkwood", "19805", "wilmington"],
  },
]

const PLACES = [
  { test: /perfume|fragrance|cologne|eau de/i, categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "perfume", subcategoryName: "სუნამოები", weightKg: 0.4 },
  { test: /shampoo|conditioner|hair/i, categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "haircare", subcategoryName: "თავის მოვლა", weightKg: 0.5 },
  { test: /laptop|macbook/i, categorySlug: "tech", categoryName: "ტექნიკა", subcategorySlug: "laptops", subcategoryName: "ლეპტოპები", weightKg: 2 },
  { test: /iphone|phone/i, categorySlug: "tech", categoryName: "ტექნიკა", subcategorySlug: "phones", subcategoryName: "ტელეფონები", weightKg: 0.4 },
  { test: /headphone|earbud|airpod/i, categorySlug: "tech", categoryName: "ტექნიკა", subcategorySlug: "headphones", subcategoryName: "ყურსასმენები", weightKg: 0.3 },
  { test: /sunglass/i, categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "sunglasses", subcategoryName: "მზის სათვალეები", weightKg: 0.2 },
  { test: /wallet/i, categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "wallets", subcategoryName: "საფულეები", weightKg: 0.3 },
  { test: /handbag|tote|backpack|\bbag\b/i, categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "bags", subcategoryName: "ჩანთები", weightKg: 0.9 },
  { test: /sneaker|shoe/i, categorySlug: "shoes", categoryName: "ფეხსაცმელი", subcategorySlug: "unisex", subcategoryName: "უნისექსი", weightKg: 0.9 },
  { test: /watch/i, categorySlug: "watches", categoryName: "საათები", subcategorySlug: "classic", subcategoryName: "კლასიკური", weightKg: 0.2 },
]

function stopped(error) {
  return engine.halted || (error instanceof Error && (error.message === BLOCK_MESSAGE || scanMessage(error.message)))
}

let batch = null
const batchLines = []

async function writeProgress(value) {
  if (batch && value?.running === false) {
    const line = value.result || value.error
    if (typeof line === "string" && line) batch.notes.push(line)
    return
  }
  const next = batch && value?.running === true
    ? { ...value, message: `მუშავდება ${batch.index} / ${batch.total}` }
    : value
  await writeFile(progressPath, `${JSON.stringify(next)}\n`)
}

async function readProducts() {
  try {
    const parsed = JSON.parse(await readFile(productsPath, "utf8"))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function writeProducts(products) {
  await writeFile(productsPath, `${JSON.stringify(products, null, 2)}\n`)
}

const inboxPath = new URL("../data/bjs-inbox.json", import.meta.url)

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
  return inbox.some((product) => product?.id === `p_bjs_${id}` || String(product?.source || "").endsWith(`:${id}`))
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

async function confirmBranch(page, branch) {
  for (const url of branch.urls) {
    try {
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 })
      await engine.readNavigation(response)
      const text = (await page.evaluate(() => (document.body?.innerText || "").slice(0, 12000))).toLowerCase()
      if (branch.needles.every((needle) => text.includes(needle))) return
    } catch (error) {
      if (stopped(error)) throw error
    }
  }
  throw new Error("store")
}

function offerFrom(payload) {
  const blob = `${payload.text}\n${payload.html}`
  const states = CLUBS.map((club) => storePickup(blob, club.markers))
  const priceMatch = String(payload.text || "").match(/\$\s*(\d{1,4}(?:\.\d{2})?)/)
  const raw = priceMatch ? Number(priceMatch[1]) : 0
  const price = standardPrice(payload.text, raw, null).current || 0
  const available = states.some((state) => state === true)
  const unavailable = states.every((state) => state === false)
  const club = states[0] === true ? "0015" : states[1] === true ? "0354" : ""
  return {
    name: String(payload.name || "").replace(/\s+/g, " ").trim(),
    price: price > 0 && price < 5000 ? price : 0,
    available,
    known: available || unavailable,
    club,
    images: Array.isArray(payload.images) ? payload.images : [],
    colors: Array.isArray(payload.colors) ? payload.colors : [],
    sizes: Array.isArray(payload.sizes) ? payload.sizes : [],
  }
}

async function readOffer(page) {
  const payload = await page.evaluate(() => {
    const text = (document.body?.innerText || "").slice(0, 20000)
    const html = (document.documentElement?.innerHTML || "").slice(0, 180000)
    const name = document.querySelector("h1")?.textContent || ""
    const images = []
    for (const image of document.querySelectorAll("img")) {
      const src = image.currentSrc || image.src || ""
      const slide = image.closest("li, figure, button, [role='listitem']")
      const label = `${image.alt || ""} ${slide?.getAttribute("aria-label") || ""}`
      if (!/^https:\/\//.test(src) || /sprite|logo|icon|\.svg|placeholder|\.mp4|\.webm|\.m3u8|\/video(?:s|player)?\/|video[-_](?:thumb|poster|tile|preview)/i.test(src)) continue
      if (/\bvideo\b|play video/i.test(label) || slide?.querySelector("video, source[type^='video']")) continue
      images.push(src.split("?")[0])
    }
    const colors = []
    const sizes = []
    for (const el of document.querySelectorAll("[aria-label]")) {
      const label = (el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim()
      if (/^colou?r\b/i.test(label)) {
        const color = label.replace(/^colou?r\s*[:\-]?\s*/i, "").trim()
        if (color && !colors.includes(color)) colors.push(color)
      }
      if (/^size\b/i.test(label)) {
        const size = label.replace(/^size\s*[:\-]?\s*/i, "").trim()
        if (size && !/^one size$/i.test(size) && !sizes.includes(size)) sizes.push(size)
      }
    }
    return { text, html, name, images: [...new Set(images)].slice(0, 8), colors, sizes }
  })
  return offerFrom(payload)
}

function productIdFrom(href) {
  try {
    const url = new URL(href)
    if (url.hostname !== "www.bjs.com" || !/\/product\//i.test(url.pathname)) return ""
    const match = url.pathname.match(/(\d{5,12})\/?$/)
    return match?.[1] || ""
  } catch {
    return ""
  }
}

function sourceUrlFrom(href, id) {
  try {
    const url = new URL(href)
    const path = url.pathname.toLowerCase().replace(/[^a-z0-9/_.-]/g, "")
    const clean = `https://www.bjs.com${path}`.replace(/\/$/, "")
    if (!/^https:\/\/www\.bjs\.com\/product\/[a-z0-9][a-z0-9/_.-]{0,180}$/.test(clean)) return ""
    if (!clean.includes(id)) return ""
    return clean
  } catch {
    return ""
  }
}

function placeFor(name) {
  return PLACES.find((place) => place.test.test(name)) || null
}

const LISTINGS = {
  vitamins: "https://www.bjs.com/category/health-and-wellness/vitamins-and-supplements/",
  electronics: "https://www.bjs.com/category/tvs-and-electronics/",
  appliances: "https://www.bjs.com/category/home-and-kitchen/kitchen-appliances/",
  skincare: "https://www.bjs.com/category/personal-care/skin-care/",
  popular: "https://www.bjs.com/search?q=best%20sellers",
}

const GROUP_PLACES = {
  vitamins: { categorySlug: "health", categoryName: "ჯანმრთელობა", subcategorySlug: "vitamins", subcategoryName: "ვიტამინები და დანამატები", weightKg: 0.5 },
  electronics: { categorySlug: "tech", categoryName: "ტექნიკა", subcategorySlug: "electronics", subcategoryName: "ელექტრონიკა", weightKg: 1 },
  appliances: { categorySlug: "home", categoryName: "სახლი", subcategorySlug: "appliances", subcategoryName: "წვრილი საოჯახო ტექნიკა", weightKg: 2 },
  skincare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "skincare", subcategoryName: "თავის მოვლა", weightKg: 0.4 },
  popular: { categorySlug: "home", categoryName: "სახლი", subcategorySlug: "popular", subcategoryName: "პოპულარული", weightKg: 1 },
}

function parseBjsLink(raw) {
  try {
    const url = new URL(raw)
    if (url.protocol !== "https:" || url.hostname !== "www.bjs.com") return ""
    const id = productIdFrom(url.toString())
    return id ? sourceUrlFrom(url.toString(), id) : ""
  } catch {
    return ""
  }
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
    if (!url.startsWith("https://www.bjs.com/product/")) continue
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
    const url = String(product.sourceUrl || "")
    try {
      const response = done === 1 ? null : await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 })
      if (response) await engine.readNavigation(response)
      const offer = await readOffer(page)
      if (!offer.known) continue
      if (offer.price) {
        const previous = product.storePrice
        product.storePrice = offer.price
        product.costUsd = offer.price
        if (typeof previous !== "number" || product.sellingPrice === previous) {
          product.sellingPrice = offer.price
          product.priceUsd = offer.price
        }
      }
      const matrix = variantMatrix(rowsFromChoices(offer.colors, offer.sizes, [], offer.available), { requirePickup: false })
      if (matrix && product.colors?.length) {
        for (const color of product.colors) {
          for (const size of color.sizes || []) {
            const hit = matrix.colors.find((item) => item.name.toLowerCase() === String(color.name || "").toLowerCase())
            const match = hit?.sizes?.find((item) => item.label.toLowerCase() === String(size.label || "").toLowerCase())
            size.qty = match ? match.qty : offer.available ? 1 : 0
          }
        }
        product.inStock = product.colors.some((color) => color.sizes.some((size) => size.qty > 0))
      } else {
        product.options = (product.options || []).map((option) => ({ ...option, qty: offer.available ? 1 : 0 }))
        product.inStock = offer.available
      }
      engine.stamp(product, await engine.isPriority(product))
      checked.push(source)
      if (offer.available) stocked.push(source)
      await writeProducts(products)
    } catch (error) {
      if (stopped(error)) throw error
    }
  }
  await engine.close()
  await writeProgress({ running: false, message: null, result: `განახლდა ${checked.length} მოდელი.`, error: null })
}

async function saveBjs(products, existing, offer, id, sourceUrl, group, description) {
  const place = placeFor(offer.name) || GROUP_PLACES[group]
  if (!place) return false
  const productId = `p_bjs_${id}`
  const matrix = variantMatrix(rowsFromChoices(offer.colors, offer.sizes, offer.images, offer.available))
  const saved = matrix ? await engine.saveVariantPhotos(productId, matrix) : null
  if (!saved) return false
  const brand = (offer.name.split(/\s+/)[0] || "BJ's").slice(0, 40)
  const priced = priceOf(offer.price, null)
  const copy = engine.productCopy(description)
  products.push({
    id: productId,
    createdAt: new Date().toISOString(),
    checkedAt: new Date().toISOString(),
    lastCheckedAt: new Date().toISOString(),
    categorySlug: place.categorySlug,
    categoryName: place.categoryName,
    subcategorySlug: place.subcategorySlug,
    subcategoryName: place.subcategoryName,
    name: offer.name.slice(0, 120),
    brand,
    source: `bjs:${offer.club}:${id}`,
    sourceUrl,
    inStock: saved.inStock,
    isPriority: engine.priorityCache.includes(brand.toLowerCase()) ? true : undefined,
    store: offer.club === "0354" ? "BJ's — Newport / Wilmington" : "BJ's — New Castle",
    ...priced,
    weightKg: place.weightKg,
    delivery: "7d",
    descriptions: { ka: copy, en: copy },
    kind: place.categorySlug === "tech" ? "tech" : "simple",
    colors: saved.colors,
    tech: null,
    options: [],
  })
  existing.add(id)
  if (engine.singleStep()) {
    await rememberInbox(products[products.length - 1])
    products.pop()
    return true
  }
  await writeProducts(products)
  return true
}

async function addNew(group, limit, productUrl) {
  const direct = productUrl ? parseBjsLink(productUrl) : ""
  if (productUrl && !direct) throw new Error("link")
  if (direct) {
    const taken = await engine.alreadyOnSite()
    if (taken) {
      await writeProgress({ running: false, message: null, result: taken, error: null })
      return
    }
    const savedId = productIdFrom(direct)
    if (savedId && (await inboxHas(savedId))) {
      await writeProgress({ running: false, message: null, result: "ეს პროდუქტი უკვე ჩამოტვირთულია.", error: null })
      return
    }
  }
  const listing = LISTINGS[group]
  if (!direct && !listing) throw new Error("group")
  await engine.loadLists()
  const page = await engine.open()
  for (const club of CLUBS) await confirmBranch(page, club)
  await engine.ensureDelawareStore(page)
  const products = await readProducts()
  const existing = new Set(
    products
      .filter((product) => /^bjs:(?:0015|0354|de):/.test(String(product.source || "")))
      .map((product) => String(product.source).match(/(\d{5,12})$/)?.[1] || ""),
  )
  for (const product of await readInbox()) {
    const savedId = String(product?.source || "").match(/(\d{5,12})$/)?.[1] || ""
    if (savedId) existing.add(savedId)
  }
  if (engine.singleStep() && !direct) throw new Error("link")
  const queue = direct ? [direct] : []
  if (!direct) {
    const response = await page.goto(listing, { waitUntil: "domcontentloaded", timeout: 45_000 })
    await engine.readNavigation(response)
    const hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((link) => link.href))
    const seen = new Set()
    for (const href of hrefs) {
      const id = productIdFrom(href)
      const sourceUrl = id ? sourceUrlFrom(href, id) : ""
      if (!id || !sourceUrl || existing.has(id) || seen.has(id)) continue
      seen.add(id)
      queue.push(sourceUrl)
    }
  }
  let added = 0
  let opened = 0
  const cap = direct ? 1 : Math.max(limit * 8, 12)
  await writeProgress({ running: true, message: engine.singleStep() ? "მუშავდება 1 / 1" : `მუშავდება 0 / ${limit}`, result: null, error: null })
  for (const sourceUrl of queue) {
    if (added >= limit || opened >= cap) break
    const id = productIdFrom(sourceUrl)
    if (!id || existing.has(id)) {
      if (direct && existing.has(id)) {
        await writeProgress({ running: false, message: null, result: "ეს პროდუქტი უკვე არის საიტზე", error: null })
        return
      }
      continue
    }
    opened += 1
    try {
      const openedPage = await page.goto(sourceUrl, { waitUntil: "domcontentloaded", timeout: 45_000 })
      await engine.readNavigation(openedPage)
      const offer = await readOffer(page)
      if (!offer.available || !offer.club || !offer.price || offer.name.length < 2) continue
      const description = await engine.readProductCopy(page)
      if (await saveBjs(products, existing, offer, id, sourceUrl, group, description)) {
        added += 1
        await writeProgress({ running: true, message: engine.singleStep() ? "მუშავდება 1 / 1" : `მუშავდება ${added} / ${limit}`, result: null, error: null })
      }
    } catch (error) {
      if (stopped(error)) throw error
    }
    if (!direct) await engine.humanPause()
  }
  await writeProgress({
    running: false,
    message: null,
    result: added > 0 ? (direct ? "ჩამოიტვირთა 1 ახალი მოდელი." : `დაემატა ${added} ახალი მოდელი.`) : direct ? "ამ ფილიალში პიკაპი არ არის." : "ახალი მოდელი ვერ მოიძებნა.",
    error: null,
  })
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

async function sync() {
  await publishInbox()
  const products = await readProducts()
  const owned = engine.linkedTargets(products, SOURCE_PREFIX, (product) => {
    const id = productIdFrom(engine.linkUrl || "")
    return Boolean(id) && String(product.source || "").endsWith(`:${id}`)
  })
  const total = engine.singleStep() ? 1 : owned.length
  await writeProgress({ running: true, message: `მუშავდება ${owned.length ? 1 : 0} / ${total}`, result: null, error: null })
  if (owned.length === 0) {
    await writeProgress({ running: false, message: null, result: "BJ's-ის ნივთი ჯერ არ არის.", error: null })
    return
  }
  await writeProgress({ running: false, message: null, result: `სერვერზე გადავიდა ${owned.length} მოდელი.`, error: null })
}

async function syncLinks(links) {
  batchLines.length = 0
  batch = { index: 1, total: links.length, notes: [] }
  for (let i = 0; i < links.length; i += 1) {
    batch.index = i + 1
    batch.notes = []
    engine.bindLink(links[i])
    await sync()
    const note = batch.notes[batch.notes.length - 1]
    if (note) batchLines.push(`ლინკი ${i + 1}: ${note}`)
  }
  batch = null
  await writeProgress({ running: false, message: null, result: batchLines.join("\n"), error: null })
}

const mode = process.argv[2]
const group = LISTINGS[process.argv[4]] ? process.argv[4] : "vitamins"
const links = process.argv.slice(5).filter((item) => typeof item === "string" && item.startsWith("https://")).slice(0, 5)
const productUrl = links[0] || ""
const limit = productUrl ? 1 : Math.min(20, Math.max(1, Number(process.argv[3]) || 5))

try {
  if (mode === "add" && links.length > 1) await addLinks(group, links)
  else if (mode === "sync" && links.length > 1) await syncLinks(links)
  else {
    engine.bindLink(productUrl)
    if (mode === "update") {
      await writeProgress({ running: false, message: null, result: null, error: "განახლება მხოლოდ გადახდისას მოწმდება." })
    }
    else if (mode === "add") await addNew(group, limit, productUrl)
    else if (mode === "sync") await sync()
    else throw new Error("mode")
  }
} catch (error) {
  const message = error instanceof Error ? error.message : ""
  batch = null
  const shown = explainScanError(message, { store: "BJ's-ის Delaware ფილიალი ვერ დადასტურდა." })
  console.error(shown)
  await writeProgress({
    running: false,
    message: null,
    result: batchLines.length ? batchLines.join("\n") : null,
    error: shown,
  })
  process.exitCode = 1
} finally {
  await engine.close()
}
