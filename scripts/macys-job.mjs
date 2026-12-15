import { spawn } from "node:child_process"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { BaseScannerEngine, BLOCK_MESSAGE, photoTextBlocked, priceOf } from "./scanners/engine.mjs"

const engine = new BaseScannerEngine({
  store: "macys",
  homeUrl: "https://www.macys.com/",
})

const SOURCE_PREFIX = "macys:74:"
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/macys-progress.json", import.meta.url)
const profileDirectory = fileURLToPath(new URL("../data/scanner-chrome/", import.meta.url))
const CDP_PORT = 9222
let connectedBrowser = null

const PLACES = {
  wallets: { categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "wallets", subcategoryName: "საფულეები", weightKg: 0.3 },
  bags: { categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "bags", subcategoryName: "ჩანთები", weightKg: 0.9 },
  classic: { categorySlug: "watches", categoryName: "საათები", subcategorySlug: "classic", subcategoryName: "კლასიკური", weightKg: 0.2 },
  smart: { categorySlug: "watches", categoryName: "საათები", subcategorySlug: "smart", subcategoryName: "სმარტ საათები", weightKg: 0.15 },
  perfume: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "perfume", subcategoryName: "სუნამოები", weightKg: 0.4 },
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

function chromeExecutable() {
  const candidates = [
    process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean)
  return candidates.find((entry) => existsSync(entry)) || ""
}

async function cdpReady() {
  try {
    const response = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`, { signal: AbortSignal.timeout(1500) })
    if (!response.ok) return false
    const body = await response.json()
    return typeof body?.webSocketDebuggerUrl === "string"
  } catch {
    return false
  }
}

async function launchSystemChrome() {
  const executable = chromeExecutable()
  if (!executable) throw new Error("chrome")
  await mkdir(profileDirectory, { recursive: true })
  const child = spawn(
    executable,
    [`--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profileDirectory}`],
    { detached: true, stdio: "ignore" },
  )
  child.unref()
}

async function connectChrome() {
  if (!(await cdpReady())) {
    await launchSystemChrome()
    await new Promise((resolve) => setTimeout(resolve, 3000))
    const started = Date.now()
    while (!(await cdpReady())) {
      if (Date.now() - started > 12_000) throw new Error("cdp")
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }
  }
  const { chromium } = await import("playwright")
  connectedBrowser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP_PORT}`)
  const context = connectedBrowser.contexts()[0]
  if (!context) throw new Error("cdp")
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  page.setDefaultNavigationTimeout(30_000)
  engine.page = page
  const response = await page.goto("https://www.macys.com/", { waitUntil: "domcontentloaded", timeout: 30_000 })
  await engine.readNavigation(response)
  await humanWait(page)
  return page
}

async function disconnectChrome() {
  const browser = connectedBrowser
  connectedBrowser = null
  engine.page = null
  if (browser) await browser.close().catch(() => {})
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
  await goHome(page)
  if (group === "bags") {
    await clickThrough(page, 'a[href*="handbags-wallets-accessories"]')
    return
  }
  if (group === "watches") {
    await clickThrough(page, 'a[href*="/shop/jewelry-watches"]')
    await page.mouse.wheel(0, 700).catch(() => {})
    await clickThrough(page, 'a[href*="id=239616"]')
    return
  }
  await clickThrough(page, 'a[href*="/shop/beauty"]')
  await page.mouse.wheel(0, 700).catch(() => {})
  await clickThrough(page, 'a[href*="id=277259"], a[href*="/fragrance"]')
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

function macysPlace(name) {
  const text = name.toLowerCase()
  if (phrase(text, ["card case", "wristlet", "wallet", "wallets"])) return "wallets"
  if (phrase(text, ["handbag", "handbags", "tote", "totes", "crossbody", "shoulder bag", "backpack", "backpacks", "satchel", "satchels"])) return "bags"
  if (phrase(text, ["smart watch", "smartwatch", "smart-watch"])) return "smart"
  if (/\bwatch\s+(band|strap|box|winder)\b/i.test(text)) return null
  if (phrase(text, ["watch", "watches"])) return "classic"
  if (phrase(text, ["eau de parfum", "eau de toilette", "perfume", "perfumes", "parfum", "cologne", "colognes"])) return "perfume"
  return null
}

function inGroup(place, group) {
  if (group === "bags") return place === "wallets" || place === "bags"
  if (group === "watches") return place === "classic" || place === "smart"
  return place === "perfume"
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

function dollars(text, label) {
  const match = text.match(new RegExp(`${label}[\\s\\S]{0,80}\\$([0-9,]+(?:\\.[0-9]{2})?)`, "i"))
  if (!match) return null
  const value = Number(match[1].replace(/,/g, ""))
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null
}

function readPrices(text) {
  const current = dollars(text, "Current price") ?? dollars(text, "Now") ?? dollars(text, "Clearance")
  const previous = dollars(text, "Previous price")
  if (current) return { current, previous }
  const amounts = [...text.matchAll(/\$([0-9,]+\.[0-9]{2})/g)].map((item) => Number(item[1].replace(/,/g, "")))
  if (!amounts.length || !Number.isFinite(amounts[0]) || amounts[0] <= 0) return null
  return { current: amounts[0], previous: amounts[1] > amounts[0] ? amounts[1] : null }
}

function cleanText(value) {
  return value
    .replace(/macys|christiana|newark|19702|ფილიალ/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 360)
}

function colorHex(name) {
  const text = name.toLowerCase()
  const pairs = [
    ["black", "#161616"],
    ["white", "#f4f4f4"],
    ["brown", "#6b4a32"],
    ["gold", "#c6a15b"],
    ["silver", "#c0c0c0"],
    ["pink", "#e7a6b5"],
    ["red", "#b42318"],
    ["blue", "#2458a6"],
    ["green", "#2f6b4f"],
    ["navy", "#1d2a44"],
    ["beige", "#d9c7a6"],
    ["grey", "#8a8a8a"],
    ["gray", "#8a8a8a"],
  ]
  return pairs.find(([word]) => text.includes(word))?.[1] || "#767676"
}

function canonical(href) {
  try {
    const url = new URL(href, "https://www.macys.com")
    const id = url.searchParams.get("ID") || ""
    const slug = url.pathname.match(/\/shop\/product\/([^/]+)/)?.[1]?.toLowerCase() || ""
    if (!/^[0-9]{5,12}$/.test(id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null
    return { id, url: `https://www.macys.com/shop/product/${slug}?ID=${id}` }
  } catch {
    return null
  }
}

async function snapshot(page) {
  return page.evaluate(async () => {
    const id = new URL(location.href).searchParams.get("ID") || ""
    const name = (document.querySelector("h1")?.innerText || "").replace(/\s+/g, " ").trim()
    const brand =
      [...document.querySelectorAll("a")]
        .map((link) => (link.innerText || "").replace(/\s+/g, " ").trim())
        .find((text) => text.length > 1 && text.length < 40 && name.toLowerCase().startsWith(text.toLowerCase())) || ""
    const text = (document.body?.innerText || "").slice(0, 9000)
    const images = []
    for (const img of document.querySelectorAll("img")) {
      const src = img.currentSrc || img.src || ""
      if (!/macysassets\.com\/is\/image\//i.test(src) || /swatch|sprite|logo|icon|video/i.test(src)) continue
      const sized = `${src.split("?")[0]}?wid=800&fmt=jpeg&qlt=80`
      if (!images.includes(sized) && images.length < 6) images.push(sized)
    }
    const colors = []
    for (const el of document.querySelectorAll("[aria-label]")) {
      const label = (el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim()
      if (!/^colou?r\b/i.test(label)) continue
      const color = label.replace(/^colou?r\s*[:\-]?\s*/i, "").trim()
      if (!color || colors.some((item) => item === color)) continue
      colors.push(color)
    }
    let pickup = []
    let inStore = 0
    try {
      const response = await fetch(
        `/xapi/digital/v1/product/${id}/store/bopsavailable?_storeLocation=88&currency=USD&bigTicketItem=false`,
        { credentials: "include", headers: { accept: "application/json" } },
      )
      if (response.ok) {
        const json = await response.json()
        const store = json?.productStoreBopsAvailable?.store
        const address = store?.address || {}
        const christiana =
          address.zipCode === "19702" && /501 Christiana/i.test(address.line1 || "") && /newark/i.test(address.city || "")
        const openUpcs = christiana
          ? Object.values(json?.productStoreBopsAvailable?.upcNumberBopsMap || {})
              .filter((item) => item?.availability?.storeAvailability === true && item?.availability?.bopsAvailability === true)
              .map((item) => String(item?.identifier?.upcNumber || ""))
              .filter(Boolean)
          : []
        const names = []
        if (openUpcs.length) {
          const productResponse = await fetch(`/xapi/digital/v1/product/${id}?size=large&currencyCode=USD&_regionCode=US`, {
            credentials: "include",
            headers: { accept: "application/json" },
          })
          const product = productResponse.ok ? await productResponse.json() : null
          const wanted = new Set(openUpcs)
          const walk = (node) => {
            if (!node || typeof node !== "object") return
            const upc = String(node.identifier?.upcNumber || node.upcNumber || "")
            const colorName = node.traits?.colors?.selectedColor?.name || node.traits?.color?.name || node.colorMap?.[node.colorId]?.name || ""
            const sizeName = node.traits?.sizes?.selectedSize?.name || ""
            if (wanted.has(upc) && colorName) names.push(String(colorName))
            else if (wanted.has(upc) && sizeName && !/one size/i.test(sizeName)) names.push(String(sizeName))
            if (node.colorMap && typeof node.colorMap === "object") {
              for (const color of Object.values(node.colorMap)) {
                const ids = [color?.upcNumber, ...(color?.upcNumbers || []), ...(color?.upcs || [])].map((item) => String(item || ""))
                if (color?.name && ids.some((item) => wanted.has(item))) names.push(String(color.name))
              }
            }
            for (const value of Object.values(node)) walk(value)
          }
          walk(product)
        }
        inStore = openUpcs.length
        const unique = [...new Set(names)].slice(0, 8)
        const visible = (document.body?.innerText || "").match(/Color:\s*([A-Za-z][A-Za-z0-9 /-]{1,32})/)
        pickup = unique.length ? unique : openUpcs.length && colors.length <= 1 ? [visible?.[1]?.trim() || colors[0] || "One"] : unique
      }
    } catch {
      pickup = []
    }
    return { id, name, brand, text, images, colors, pickup, inStore }
  })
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

async function savePhotos(id, optionIndex, urls) {
  const images = []
  for (const url of urls) {
    if (images.length >= 4) break
    if (photoTextBlocked(url, url)) continue
    const photo = await engine.downloadPhoto(url, { description: url })
    if (photo?.blocked || !photo?.bytes) continue
    const filename = `${optionIndex}-${images.length}.webp`
    const folder = new URL(`../public/uploads/products/${id}/`, import.meta.url)
    await mkdir(folder, { recursive: true })
    await writeFile(new URL(filename, folder), photo.bytes)
    images.push(`/uploads/products/${id}/${filename}`)
  }
  return images
}

async function buildProduct(page, link, group) {
  const shot = await snapshot(page)
  if (!shot?.name || shot.id !== link.id) return null
  if (/this item is unavailable|currently unavailable/i.test(shot.text)) return null
  const placeKey = macysPlace(shot.name)
  if (!placeKey || !inGroup(placeKey, group)) return null
  const place = PLACES[placeKey]
  const prices = readPrices(shot.text)
  if (!prices) return null
  const labels = (shot.pickup || []).map((label) => String(label).trim()).filter(Boolean).slice(0, 8)
  if (!labels.length) return null
  const volume = placeKey === "perfume" ? sizeLabel(shot.text) : ""
  const images = await savePhotos(`p_macys74_${link.id}`, 0, shot.images)
  if (!images.length) return null
  const priced = priceOf(prices.current, prices.previous)
  const description = cleanText(shot.text.slice(shot.text.search(/product details/i) >= 0 ? shot.text.search(/product details/i) : 0, 700))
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
    inStock: true,
    store: "Macy's — Christiana Mall",
    ...priced,
    weightKg: place.weightKg,
    delivery: "7d",
    descriptions: { ka: description, en: description },
    kind: "simple",
    colors: [],
    tech: null,
    options: labels.map((label) => ({
      colorName: (label === "One" && volume ? volume : label).slice(0, 40),
      colorHex: colorHex(label),
      volume,
      images,
      mainImage: 0,
      qty: 1,
    })),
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

async function updateExisting() {
  const page = await connectChrome()
  const products = await readProducts()
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX))
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length || 0}`, result: null, error: null })
  const checked = []
  const stocked = []
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    const source = String(product.source || "")
    checked.push(source)
    const url = typeof product.sourceUrl === "string" ? product.sourceUrl : ""
    if (!url) {
      product.inStock = false
      product.options = (product.options || []).map((option) => ({ ...option, qty: 0 }))
      await writeProducts(products)
      continue
    }
    const webId = source.slice(SOURCE_PREFIX.length)
    const group = groupOf(product)
    let shot = null
    try {
      await openSection(page, group)
      for (let pageIndex = 0; pageIndex < 8 && !shot; pageIndex += 1) {
        if (pageIndex > 0 && !(await nextListingPage(page))) break
        shot = await openProduct(page, webId, group)
      }
    } catch (error) {
      if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
      shot = null
    }
    if (!shot) continue
    const labels = (shot?.pickup || []).map((label) => String(label).trim().toLowerCase()).filter(Boolean)
    const options = (product.options || []).map((option) => {
      if (!labels.length) return { ...option, qty: 0 }
      const name = `${option.colorName} ${option.volume}`.toLowerCase()
      const hit = labels.some((label) => name.includes(label) || label.includes(option.colorName.toLowerCase()))
      return { ...option, qty: hit ? 1 : 0 }
    })
    product.options = options
    product.inStock = options.some((option) => option.qty > 0)
    if (product.inStock) stocked.push(source)
    await writeProducts(products)
  }
  if (!engine.halted && targets.length) {
    const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"
    await upload(site, readEnv("SCANNER_UPLOAD_TOKEN"), { kind: "scan-complete", checked, stocked })
  }
  await writeProgress({ running: false, message: null, result: `განახლდა ${targets.length} მოდელი.`, error: null })
}

async function addNew(group, limit) {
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
        if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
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
  const products = await readProducts()
  let already = new Set()
  if (fresh) {
    try {
      already = new Set(JSON.parse(await readFile(new URL("../data/macys-synced-ids.json", import.meta.url), "utf8")))
    } catch {
      already = new Set()
    }
  }
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX) && !already.has(product.id))
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length || 0}`, result: null, error: null })
  if (targets.length === 0) {
    await writeProgress({ running: false, message: null, result: "Macy's-ის ნივთი ჯერ არ არის.", error: null })
    return
  }
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    await pause(800)
    const names = new Set()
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
      place: shot ? macysPlace(shot.name) : null,
      pickup: shot?.pickup || [],
    }),
  )
}

const mode = process.argv[2]
const group = process.argv[4] === "watches" || process.argv[4] === "perfume" ? process.argv[4] : "bags"
const limit = Math.min(50, Math.max(1, Number(process.argv[3]) || 50))
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"

try {
  if (mode === "update") await updateExisting()
  else if (mode === "add") await addNew(group, limit)
  else if (mode === "sync") await sync(site, readEnv("SCANNER_UPLOAD_TOKEN"), process.argv[3] === "fresh")
  else if (mode === "probe") await probe()
  else throw new Error("mode")
} catch (error) {
  const message = error instanceof Error ? error.message : ""
  if (mode !== "probe") {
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
  }
  process.exitCode = 1
} finally {
  await disconnectChrome()
  await engine.close()
}
