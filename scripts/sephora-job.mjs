import { mkdir, readFile, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"
import { BaseScannerEngine, BLOCK_MESSAGE, explainScanError, paintMatrix, priceOf, scanMessage, variantMatrix } from "./scanners/engine.mjs"

const engine = new BaseScannerEngine({
  store: "sephora",
  homeUrl: "https://www.sephora.com/",
  geolocation: { latitude: 39.67951, longitude: -75.65265 },
  permissions: ["geolocation", "notifications", "accelerometer", "gyroscope", "magnetometer"],
  pace: {
    batchSize: 1,
    pauseMin: 6_000,
    pauseMax: 12_000,
    photoPauseMin: 2_000,
    photoPauseMax: 5_000,
  },
})

const SOURCE_PREFIX = "sephora:0644:"
const STORE_ID = "0644"
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/sephora-progress.json", import.meta.url)

const PLACES = {
  perfume: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "perfume", subcategoryName: "სუნამოები", weightKg: 0.4 },
  skincare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "skincare", subcategoryName: "თავის მოვლა", weightKg: 0.5 },
  makeup: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "makeup", subcategoryName: "მაკიაჟი", weightKg: 0.3 },
  sets: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "sets", subcategoryName: "სასაჩუქრე ნაკრებები", weightKg: 0.6 },
  bestsellers: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "bestsellers", subcategoryName: "Best Sellers", weightKg: 0.4 },
}

const SHOPS = {
  perfume: { shop: "https://www.sephora.com/shop/fragrance", labels: ["Fragrance", "Perfume"], fallback: ["cat160006"] },
  skincare: { shop: "https://www.sephora.com/shop/skincare", labels: ["Skincare", "Skin Care"], fallback: [] },
  makeup: { shop: "https://www.sephora.com/shop/makeup-cosmetics", labels: ["Makeup"], fallback: [] },
  sets: { shop: "https://www.sephora.com/shop/value-sets", labels: ["Value Sets", "Gift Sets"], fallback: [] },
  bestsellers: { shop: "https://www.sephora.com/beauty/beauty-best-sellers", labels: ["Bestsellers", "Best Sellers"], fallback: [] },
}

function readEnv(name) {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
  const line = text.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`))
  const value = line?.slice(name.length + 1).trim()
  if (!value) throw new Error(`${name} is missing`)
  return value
}

function parseSephoraLink(raw) {
  try {
    const url = new URL(raw)
    if (url.protocol !== "https:" || url.hostname !== "www.sephora.com") return null
    const productId = url.pathname.match(/-(P[0-9]{4,12})$/i)?.[1]?.toUpperCase() || ""
    if (!productId) return null
    return {
      productId,
      skuId: /^[0-9]{5,12}$/.test(url.searchParams.get("skuId") || "") ? url.searchParams.get("skuId") : "",
      brand: "",
      name: "",
      targetUrl: `${url.pathname}${url.search}`,
      pageUrl: url.toString(),
    }
  } catch {
    return null
  }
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

function cleanText(value) {
  return String(value || "")
    .replace(/sephora|christiana|newark|19702|ფილიალ/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 360)
}

function money(value) {
  const match = String(value || "").replace(/,/g, "").match(/([0-9]+(?:\.[0-9]{2})?)/)
  if (!match) return null
  const amount = Number(match[1])
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : null
}

function canonical(targetUrl, skuId) {
  try {
    const url = new URL(targetUrl, "https://www.sephora.com")
    const slug = (url.pathname.split("/").pop() || "")
      .toLowerCase()
      .replace(/-p([0-9]{4,12})$/, (_, id) => `-P${id}`)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*-p[0-9]{4,12}$/i.test(slug)) return ""
    const value = `https://www.sephora.com/product/${slug}?skuId=${skuId}`
    return /^https:\/\/www\.sephora\.com\/product\/[a-z0-9]+(?:-[a-z0-9]+)*-p[0-9]{4,12}\?skuId=[0-9]{5,12}$/i.test(value) ? value : ""
  } catch {
    return ""
  }
}

function watchPage(page) {
  page.on("dialog", (dialog) => {
    dialog.accept().catch(() => {})
  })
}

async function acceptSitePrompts(page) {
  await page.evaluate(() => {
    const body = document.body?.innerText || ""
    const buttons = [...document.querySelectorAll("button, [role='button']")]
    for (const button of buttons) {
      const text = (button.innerText || button.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim()
      const allow = /^(allow|allow location|allow notifications|enable notifications|use my location|use current location|share location|turn on notifications)$/i.test(text)
      const errorOk = /^ok$/i.test(text) && /something went wrong/i.test(body)
      if (allow || errorOk) button.click()
    }
  }).catch(() => {})
}

async function keepScannerPage(page) {
  watchPage(page)
  const extras = page.context().pages().filter((item) => item !== page)
  for (const extra of extras) await extra.close().catch(() => {})
  page.context().on("page", (popup) => {
    popup.close().catch(() => {})
  })
}

async function confirmStore(page) {
  const response = await page.goto("https://www.sephora.com/happening/stores/newark", { waitUntil: "domcontentloaded", timeout: 30_000 })
  await engine.readNavigation(response)
  await acceptSitePrompts(page)
  await engine.humanPause()
  const confirmed = await page.evaluate(async (storeId) => {
    const response = await fetch("/api/v3/util/stores?latitude=39.67951&longitude=-75.65265&radius=10", {
      credentials: "include",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) return { status: response.status, ok: false }
    const json = await response.json()
    const store = (json.stores || []).find((item) => String(item.storeId) === storeId)
    const address = store?.address || {}
    const phone = String(address.phone || "").replace(/\D/g, "")
    const ok = Boolean(
      store &&
        store.isBopisable === true &&
        /christiana/i.test(address.address1 || "") &&
        /newark/i.test(address.city || "") &&
        String(address.postalCode || "").startsWith("19702") &&
        phone === "3027389000",
    )
    return { status: response.status, ok, header: /CHRISTIANA/i.test(document.body?.innerText || "") && /19702/.test(document.body?.innerText || "") }
  }, STORE_ID)
  await engine.noteAccess(confirmed.status)
  if (!confirmed.ok || !confirmed.header) throw new Error("store")
}

async function evaluateLimited(page, fn, arg, timeoutMs = 25_000) {
  await page.setDefaultTimeout(timeoutMs)
  try {
    return await page.evaluate(fn, arg)
  } catch (error) {
      if (error instanceof Error && /timeout/i.test(error.message)) {
      if (await engine.pageBlocked()) await engine.registerBlock()
      await acceptSitePrompts(page)
      await page.reload({ waitUntil: "domcontentloaded", timeout: 15_000 }).catch(() => {})
      const where = page.url()
      throw new Error(where ? `timeout ${where}` : "timeout")
    }
    throw error
  } finally {
    await page.setDefaultTimeout(30_000)
  }
}

async function categoryIds(page, group) {
  const spec = SHOPS[group] || SHOPS.perfume
  const found = []
  const opened = await page.goto(spec.shop, { waitUntil: "domcontentloaded", timeout: 30_000 })
  await engine.readNavigation(opened)
  await acceptSitePrompts(page)
  const shopId = await page.evaluate(() => {
    const html = document.documentElement?.innerHTML || ""
    return html.match(/"categoryId":"(cat[0-9]+)"/)?.[1] || ""
  }).catch(() => "")
  if (/^cat[0-9]+$/.test(shopId)) found.push(shopId)
  for (const label of spec.labels) {
    await engine.humanPause()
    const id = await evaluateLimited(page, async (label) => {
      const response = await fetch(`/api/v2/catalog/search?type=keyword&q=${encodeURIComponent(label)}&pageSize=1&currentPage=1&loc=en-US`, {
        credentials: "include",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) return { status: response.status, id: "" }
      const json = await response.json()
      const names = json.categories || []
      const wanted = label.toLowerCase()
      const hit = names.find((item) => String(item.displayName || "").toLowerCase() === wanted) || names.find((item) => String(item.displayName || "").toLowerCase().startsWith(wanted))
      return { status: response.status, id: String(hit?.nodeStr || hit?.categoryId || "") }
    }, label)
    await engine.noteAccess(id.status, `https://www.sephora.com/api/v2/catalog/search?q=${encodeURIComponent(label)}`)
    if (/^cat[0-9]+$/.test(id.id)) found.push(id.id)
  }
  return [...new Set([...found, ...spec.fallback])]
}

async function fillSku(page, item) {
  if (/^[0-9]{5,12}$/.test(item.skuId) && item.brand && item.name) return item
  const result = await evaluateLimited(page, async (productId) => {
    const response = await fetch(`/api/v2/catalog/products/${productId}?loc=en-US`, {
      credentials: "include",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) return { status: response.status, skuId: "", brand: "", name: "" }
    const json = await response.json()
    const current = json.currentSku || json.productDetails?.currentSku || {}
    const details = json.productDetails || json
    return {
      status: response.status,
      skuId: String(current.skuId || ""),
      brand: String(details.brand?.displayName || json.brandName || ""),
      name: String(details.displayName || json.displayName || ""),
    }
  }, item.productId)
  await engine.noteAccess(result.status, `https://www.sephora.com/api/v2/catalog/products/${item.productId}`)
  return {
    ...item,
    skuId: /^[0-9]{5,12}$/.test(item.skuId) ? item.skuId : /^[0-9]{5,12}$/.test(result.skuId) ? result.skuId : "",
    brand: item.brand || result.brand,
    name: item.name || result.name,
  }
}

async function anchorItems(page) {
  return page.evaluate(() => {
    const items = []
    const seen = new Set()
    for (const link of document.querySelectorAll('a[href*="/product/"]')) {
      let url
      try {
        url = new URL(link.href, location.origin)
      } catch {
        continue
      }
      if (url.hostname !== "www.sephora.com") continue
      const productId = url.pathname.match(/-(P[0-9]{4,12})$/i)?.[1]?.toUpperCase() || ""
      if (!productId || seen.has(productId)) continue
      seen.add(productId)
      items.push({
        productId,
        skuId: /^[0-9]{5,12}$/.test(url.searchParams.get("skuId") || "") ? url.searchParams.get("skuId") : "",
        brand: "",
        name: (link.innerText || "").replace(/\s+/g, " ").trim().slice(0, 120),
        targetUrl: `${url.pathname}${url.search}`,
      })
    }
    return items.slice(0, 80)
  })
}

async function listingPage(page, categoryId, currentPage) {
  await engine.humanPause()
  const result = await evaluateLimited(page, async ({ categoryId, currentPage }) => {
    const response = await fetch(`/api/v2/catalog/categories/${categoryId}/products?currentPage=${currentPage}&pageSize=60&loc=en-US`, {
      credentials: "include",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) return { status: response.status, products: [] }
    const json = await response.json()
    const products = (json.products || []).map((item) => ({
      productId: String(item.productId || ""),
      brand: String(item.brandName || ""),
      name: String(item.displayName || ""),
      targetUrl: String(item.targetUrl || ""),
      skuId: String(item.currentSku?.skuId || ""),
    }))
    return { status: response.status, products }
  }, { categoryId, currentPage })
  await engine.noteAccess(result.status, `https://www.sephora.com/api/v2/catalog/categories/${categoryId}/products?currentPage=${currentPage}`)
  return result.products.filter((item) => /^P[0-9]{4,12}$/.test(item.productId) && /^[0-9]{5,12}$/.test(item.skuId))
}

async function pickupSkus(page, productId, skuId) {
  const result = await evaluateLimited(
    page,
    async ({ productId, skuId }) => {
      const response = await fetch(`/api/v3/users/profiles/current/ropisproduct/${productId}?preferedSku=${skuId}&countryCode=US&loc=en-US`, {
        credentials: "include",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(12_000),
      })
      if (!response.ok) return { status: response.status, skus: [] }
      const json = await response.json()
      const rows = [json.currentSku, ...(json.regularChildSkus || [])].filter(Boolean)
      const skus = []
      for (const sku of rows) {
        if (!/^[0-9]{5,12}$/.test(String(sku.skuId || ""))) continue
        const flags = sku.actionFlags || {}
        const status = String(flags.availabilityStatus || "")
        const pickup = flags.isBopisableStore === true && flags.isAddToPickupBasket === true && sku.isOutOfStock !== true && /^(in stock|limited stock)$/i.test(status)
        const alt = (sku.alternateImages || []).map((image) => image.altText || "").find((text) => /mL|fl oz/i.test(text)) || ""
        const ml = alt.match(/(\d+(?:\.\d+)?)\s*mL/i)
        const oz = alt.match(/(\d+(?:\.\d+)?)\s*fl oz/i)
        const volume = ml ? `${ml[1]} ml` : oz ? `${oz[1]} oz` : ""
        const kind = String(sku.variationType || "")
        const value = String(sku.variationValue || "").replace(/\s+/g, " ").trim()
        const colored = /color|shade|scent/i.test(kind)
        const sized = /size|volume|amount/i.test(kind) || (!colored && /\d|oz|ml/i.test(value))
        let color = ""
        let size = volume
        if (colored) color = value
        else if (sized) size = value || volume
        else if (value && volume) {
          color = value
          size = volume
        } else if (value) color = value
        const images = [`https://www.sephora.com/productimages/sku/s${sku.skuId}-main-zoom.jpg?imwidth=800`]
        for (const image of sku.alternateImages || []) {
          const raw = image.imageUrl || image.url || ""
          if (!raw || /swatch|\.mp4|\.webm|\.m3u8|\/video(?:s|player)?\/|video[-_](?:thumb|poster|tile|preview)/i.test(raw)) continue
          if (/\bvideo\b/i.test(image.altText || "")) continue
          const absolute = new URL(raw, "https://www.sephora.com").toString().split("?")[0]
          if (!images.includes(absolute)) images.push(absolute)
        }
        skus.push({
          skuId: String(sku.skuId),
          listPrice: String(sku.listPrice || ""),
          salePrice: String(sku.salePrice || ""),
          color,
          size,
          pickup,
          images,
        })
      }
      return { status: response.status, skus }
    },
    { productId, skuId },
    35_000,
  )
  await engine.noteAccess(result.status, `https://www.sephora.com/api/v3/users/profiles/current/ropisproduct/${productId}`)
  return result.skus
}

function stopped(error) {
  return engine.halted || (error instanceof Error && (error.message === BLOCK_MESSAGE || scanMessage(error.message) !== ""))
}

async function buildCatalogProduct(item, skus, group) {
  const place = PLACES[group]
  if (!place || !/^P[0-9]{4,12}$/.test(item.productId)) return null
  const pricedSku = skus.find((sku) => sku.pickup) || skus[0]
  if (!pricedSku) return null
  const sourceUrl = canonical(item.targetUrl, pricedSku.skuId)
  if (!sourceUrl) return null
  const list = money(pricedSku.listPrice)
  const sale = money(pricedSku.salePrice)
  const current = sale && list && sale < list ? sale : list || sale
  if (!current) return null
  const matrix = variantMatrix(skus.map((sku) => ({ color: sku.color, size: sku.size, pickup: sku.pickup === true, images: sku.images })))
  if (!matrix) return null
  const id = `p_sephora0644_${item.productId}`
  const saved = await engine.saveVariantPhotos(id, matrix)
  if (!saved) return null
  const priced = priceOf(current, list && list > current ? list : null)
  const description = cleanText(`${item.brand} ${item.name}`)
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: place.categorySlug,
    categoryName: place.categoryName,
    subcategorySlug: place.subcategorySlug,
    subcategoryName: place.subcategoryName,
    name: item.name.slice(0, 120),
    brand: (item.brand || item.name.split(/\s+/)[0] || "Sephora").slice(0, 40),
    source: `${SOURCE_PREFIX}${item.productId}`,
    sourceUrl,
    inStock: saved.inStock,
    store: "Sephora — Christiana Mall",
    ...priced,
    weightKg: place.weightKg,
    delivery: "7d",
    descriptions: { ka: description, en: description },
    kind: "simple",
    colors: saved.colors,
    tech: null,
    options: [],
  }
}

async function upload(site, token, body) {
  const response = await fetch(new URL("/api/scanners/sephora", site), {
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

async function confirmStoreData(page) {
  const confirmed = await page.evaluate(async (storeId) => {
    const response = await fetch("/api/v3/util/stores?latitude=39.67951&longitude=-75.65265&radius=10", {
      credentials: "include",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) return { status: response.status, ok: false }
    const json = await response.json()
    const store = (json.stores || []).find((item) => String(item.storeId) === storeId)
    const address = store?.address || {}
    const phone = String(address.phone || "").replace(/\D/g, "")
    const ok = Boolean(
      store &&
        store.isBopisable === true &&
        /christiana/i.test(address.address1 || "") &&
        /newark/i.test(address.city || "") &&
        String(address.postalCode || "").startsWith("19702") &&
        phone === "3027389000",
    )
    return { status: response.status, ok }
  }, STORE_ID)
  await engine.noteAccess(confirmed.status)
  if (!confirmed.ok) throw new Error("store")
}

async function updateExisting() {
  engine.beginRefresh()
  const products = await readProducts()
  const targets = []
  for (const product of products) {
    if (!String(product.source || "").startsWith(SOURCE_PREFIX)) continue
    if (!engine.refreshDue(product, await engine.isPriority(product))) continue
    const sourceUrl = typeof product.sourceUrl === "string" ? product.sourceUrl : ""
    const key = String(product.source || "").slice(SOURCE_PREFIX.length)
    const productId = /^P[0-9]{4,12}$/.test(key) ? key : sourceUrl.match(/-(P[0-9]{4,12})\?/i)?.[1]?.toUpperCase() || ""
    const skuId = sourceUrl.match(/skuId=([0-9]{5,12})/i)?.[1] || (/^[0-9]{5,12}$/.test(key) ? key : "")
    if (!productId || !skuId) continue
    targets.push(product)
  }
  if (targets.length === 0) {
    await writeProgress({ running: false, message: null, result: "განახლების ვადა ჯერ არ მოსულა.", error: null })
    return
  }
  const page = await engine.open({ home: false })
  await keepScannerPage(page)
  const opened = await page.goto(String(targets[0].sourceUrl), { waitUntil: "domcontentloaded", timeout: 45_000 })
  await engine.readNavigation(opened)
  await confirmStoreData(page)
  const checked = []
  const stocked = []
  let done = 0
  for (const product of targets) {
    done += 1
    const source = String(product.source || "")
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
    const key = source.slice(SOURCE_PREFIX.length)
    const productId = /^P[0-9]{4,12}$/.test(key) ? key : String(product.sourceUrl).match(/-(P[0-9]{4,12})\?/i)?.[1]?.toUpperCase() || ""
    const skuId = String(product.sourceUrl || "").match(/skuId=([0-9]{5,12})/i)?.[1] || (/^[0-9]{5,12}$/.test(key) ? key : "")
    if (await engine.pageBlocked()) await engine.registerBlock()
    let ready = false
    try {
      const skus = await pickupSkus(page, productId, skuId)
      const hit = skus.find((sku) => sku.skuId === skuId) || skus.find((sku) => sku.pickup) || skus[0]
      if (hit) {
        const list = money(hit.listPrice)
        const sale = money(hit.salePrice)
        const current = sale && list && sale < list ? sale : list || sale
        if (current) shelfPrice(product, current)
      }
      if (/^P[0-9]{4,12}$/.test(key) && skus.length) {
        paintMatrix(product, variantMatrix(skus.map((sku) => ({ color: sku.color, size: sku.size, pickup: sku.pickup === true, images: sku.images })), { requirePickup: false }))
        ready = product.inStock === true
      } else {
        ready = skus.some((sku) => sku.skuId === skuId && sku.pickup === true)
        product.options = (product.options || []).map((option) => ({ ...option, qty: ready ? 1 : 0 }))
        product.inStock = ready
      }
    } catch (error) {
      if (stopped(error)) throw error
      continue
    }
    engine.stamp(product, await engine.isPriority(product))
    checked.push(source)
    if (ready) stocked.push(source)
    await writeProducts(products)
  }
  await engine.close()
  if (!engine.halted && checked.length) {
    const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"
    await upload(site, readEnv("SCANNER_UPLOAD_TOKEN"), { kind: "scan-complete", checked, stocked })
  }
  await writeProgress({ running: false, message: null, result: `განახლდა ${checked.length} მოდელი.`, error: null })
}

function knownKeys(products) {
  const existing = new Set()
  for (const product of products) {
    const source = String(product.source || "")
    if (source.startsWith(SOURCE_PREFIX)) existing.add(source.slice(SOURCE_PREFIX.length))
    const productId = String(product.sourceUrl || "").match(/-(P[0-9]{4,12})\?/i)?.[1]?.toUpperCase()
    if (productId) existing.add(productId)
  }
  return existing
}

async function importPicked(page, items, group, limit, direct) {
  const products = await readProducts()
  const existing = knownKeys(products)
  let added = 0
  await writeProgress({ running: true, message: `მუშავდება 0 / ${limit}`, result: null, error: null })
  for (const raw of items) {
    if (added >= limit) break
    let item = raw
    try {
      item = await fillSku(page, raw)
    } catch (error) {
      if (stopped(error)) throw error
      continue
    }
    if (!/^[0-9]{5,12}$/.test(item.skuId)) continue
    if (direct && (existing.has(item.productId) || existing.has(item.skuId))) {
      await writeProgress({ running: false, message: null, result: "ეს მოდელი უკვე არის.", error: null })
      return
    }
    let skus = []
    try {
      skus = await pickupSkus(page, item.productId, item.skuId)
    } catch (error) {
      if (stopped(error)) throw error
      skus = []
    }
    if (!direct && (existing.has(item.productId) || skus.some((sku) => existing.has(sku.skuId)))) continue
    let product = null
    try {
      product = await buildCatalogProduct(item, skus, group)
    } catch (error) {
      if (stopped(error)) throw error
      product = null
    }
    if (!product) continue
    products.push(product)
    existing.add(item.productId)
    for (const sku of skus) existing.add(sku.skuId)
    await writeProducts(products)
    added += 1
    await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
  }
  await writeProgress({
    running: false,
    message: null,
    result: added > 0 ? `დაემატა ${added} ახალი მოდელი.` : direct ? "ამ ფილიალში პიკაპი არ არის." : "ახალი მოდელი ვერ მოიძებნა.",
    error: null,
  })
}

async function addNew(group, limit, productUrl) {
  const direct = productUrl ? parseSephoraLink(productUrl) : null
  if (productUrl && !direct) throw new Error("link")
  const page = await engine.open()
  await keepScannerPage(page)
  await acceptSitePrompts(page)
  await confirmStore(page)
  await engine.ensureDelawareStore(page)
  if (direct) {
    await importPicked(page, [direct], group, 1, true)
    return
  }
  const categories = await categoryIds(page, group)
  if (categories.length === 0) {
    await importPicked(page, await anchorItems(page), group, limit, false)
    return
  }
  await writeProgress({ running: true, message: `მუშავდება 0 / ${limit}`, result: null, error: null })
  const products = await readProducts()
  const existing = knownKeys(products)
  const saved = await engine.readCheckpoint()
  const resume = saved?.mode === "add" && saved.group === group && saved.done !== true ? saved : null
  const savedCategory = resume ? String(resume.categoryId || "") : ""
  const savedPage = resume && Number.isFinite(resume.page) ? resume.page : 0
  const savedProductId = resume ? String(resume.productId || "") : ""
  let skipCategory = Boolean(savedCategory)
  let skipPage = Boolean(savedPage)
  const seen = new Set()
  let added = resume && Number.isFinite(resume.added) ? resume.added : 0
  if (skipCategory && !categories.includes(savedCategory)) {
    skipCategory = false
    skipPage = false
    added = 0
  }
  for (const categoryId of categories) {
    if (added >= limit) break
    if (skipCategory) {
      if (categoryId !== savedCategory) continue
      skipCategory = false
    }
    for (let currentPage = 1; added < limit && currentPage <= 25; currentPage += 1) {
      if (skipPage) {
        if (currentPage !== savedPage) continue
        skipPage = false
      }
      await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
      let links = []
      try {
        links = await listingPage(page, categoryId, currentPage)
      } catch (error) {
        if (stopped(error)) throw error
        break
      }
      if (!links.length) break
      const queue = links.filter((item) => !seen.has(item.productId))
      let start = 0
      if (savedProductId && categoryId === savedCategory && currentPage === savedPage) {
        const at = queue.findIndex((item) => item.productId === savedProductId)
        start = at >= 0 ? at + 1 : 0
        for (let index = 0; index < start; index += 1) seen.add(queue[index].productId)
      }
      const batchSize = engine.pace.batchSize
      for (let index = start; added < limit && index < queue.length; ) {
        const batch = queue.slice(index, index + batchSize)
        index += batch.length
        let touched = false
        for (const item of batch) {
          if (added >= limit) break
          if (seen.has(item.productId)) continue
          seen.add(item.productId)
          touched = true
          await acceptSitePrompts(page)
          if (await engine.pageBlocked()) await engine.registerBlock()
          let skus = []
          try {
            skus = await pickupSkus(page, item.productId, item.skuId)
          } catch (error) {
            if (stopped(error)) throw error
            if (await engine.pageBlocked()) await engine.registerBlock()
            skus = []
          }
          if (existing.has(item.productId) || skus.some((sku) => existing.has(sku.skuId))) continue
          await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
          let product = null
          try {
            product = await buildCatalogProduct(item, skus, group)
          } catch (error) {
            if (stopped(error)) throw error
            product = null
          }
          if (!product) continue
          products.push(product)
          existing.add(item.productId)
          for (const sku of skus) existing.add(sku.skuId)
          await writeProducts(products)
          added += 1
          await engine.writeCheckpoint({
            mode: "add",
            group,
            categoryId,
            page: currentPage,
            productId: item.productId,
            added,
            done: false,
          })
        }
        if (touched) await engine.humanPause()
      }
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
      already = new Set(JSON.parse(await readFile(new URL("../data/sephora-synced-ids.json", import.meta.url), "utf8")))
    } catch {
      already = new Set()
    }
  }
  const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX) && !already.has(product.id))
  await writeProgress({ running: true, message: `მუშავდება 0 / ${targets.length || 0}`, result: null, error: null })
  if (targets.length === 0) {
    await writeProgress({ running: false, message: null, result: "Sephora-ს ნივთი ჯერ არ არის.", error: null })
    return
  }
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${targets.length}`, result: null, error: null })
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
      await upload(site, token, { kind: "image", id: product.id, name: filename, data: bytes.toString("base64") })
    }
    await upload(site, token, { kind: "product", product })
  }
  if (fresh) {
    const saved = [...already, ...targets.map((product) => product.id)]
    await writeFile(new URL("../data/sephora-synced-ids.json", import.meta.url), JSON.stringify(saved))
  }
  await writeProgress({ running: false, message: null, result: `სერვერზე გადავიდა ${targets.length} მოდელი.`, error: null })
}

const mode = process.argv[2]
const group = SHOPS[process.argv[4]] ? process.argv[4] : "perfume"
const productUrl = typeof process.argv[5] === "string" && process.argv[5].startsWith("https://") ? process.argv[5] : ""
const limit = productUrl ? 1 : Math.min(50, Math.max(1, Number(process.argv[3]) || 50))
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"

try {
  if (mode === "update") {
    await writeProgress({ running: false, message: null, result: null, error: "განახლება მხოლოდ გადახდისას მოწმდება." })
  }
  else if (mode === "add") await addNew(group, limit, productUrl)
  else if (mode === "sync") await sync(site, readEnv("SCANNER_UPLOAD_TOKEN"), process.argv[3] === "fresh")
  else throw new Error("mode")
} catch (error) {
  const message = error instanceof Error ? error.message : ""
  const shown = explainScanError(message, { store: "Christiana Mall-ის ფილიალი ვერ დადასტურდა." })
  console.error(shown)
  await writeProgress({
    running: false,
    message: null,
    result: null,
    error: shown,
  })
  process.exitCode = 1
} finally {
  await engine.close()
}
