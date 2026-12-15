import { mkdir, readFile, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"
import { BaseScannerEngine, BLOCK_MESSAGE, photoTextBlocked, priceOf } from "./scanners/engine.mjs"

const engine = new BaseScannerEngine({
  store: "sephora",
  homeUrl: "https://www.sephora.com/",
  geolocation: { latitude: 39.67951, longitude: -75.65265 },
  permissions: ["geolocation", "notifications", "accelerometer", "gyroscope", "magnetometer"],
})

const SOURCE_PREFIX = "sephora:0644:"
const STORE_ID = "0644"
const productsPath = new URL("../data/products.json", import.meta.url)
const progressPath = new URL("../data/sephora-progress.json", import.meta.url)

const PLACES = {
  perfume: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "perfume", subcategoryName: "სუნამოები", weightKg: 0.4 },
  haircare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "haircare", subcategoryName: "თავის მოვლა", weightKg: 0.5 },
}

const FALLBACK_CATEGORIES = {
  perfume: ["cat160006"],
  hair: ["cat150006"],
}

function readEnv(name) {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
  const line = text.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`))
  const value = line?.slice(name.length + 1).trim()
  if (!value) throw new Error(`${name} is missing`)
  return value
}

function phrase(text, words) {
  return words.some((word) => {
    const body = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s-]+")
    return new RegExp(`(?:^|[^a-z0-9])${body}(?=$|[^a-z0-9])`, "i").test(text)
  })
}

function sephoraPlace(name, group) {
  const text = name.toLowerCase()
  const perfume = phrase(text, ["eau de parfum", "eau de toilette", "perfume", "perfumes", "parfum", "cologne", "colognes", "fragrance", "fragrances"])
  const hair = phrase(text, ["haircare", "hair care", "skincare", "skin care"])
  if (group === "perfume") return perfume ? "perfume" : null
  if (perfume && !hair) return null
  return "haircare"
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

function colorHex(name) {
  const text = name.toLowerCase()
  const pairs = [
    ["black", "#161616"],
    ["white", "#f4f4f4"],
    ["pink", "#e7a6b5"],
    ["gold", "#c6a15b"],
    ["green", "#2f6b4f"],
    ["blue", "#2458a6"],
  ]
  return pairs.find(([word]) => text.includes(word))?.[1] || "#767676"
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
      await acceptSitePrompts(page)
      await page.reload({ waitUntil: "domcontentloaded", timeout: 15_000 }).catch(() => {})
      throw new Error("timeout")
    }
    throw error
  } finally {
    await page.setDefaultTimeout(30_000)
  }
}

async function scanPause(page) {
  await page.waitForTimeout(700 + Math.floor(Math.random() * 900)).catch(() => {})
}

async function openCatalog(page) {
  const response = await page.goto("https://www.sephora.com/", { waitUntil: "domcontentloaded", timeout: 30_000 })
  await engine.readNavigation(response)
  await acceptSitePrompts(page)
  await engine.humanPause()
}

async function categoryIds(page, group) {
  const labels = group === "perfume" ? ["Perfume", "Fragrance"] : ["Hair", "Skincare"]
  const found = []
  for (const label of labels) {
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
    await engine.noteAccess(id.status)
    if (/^cat[0-9]+$/.test(id.id)) found.push(id.id)
  }
  const fallback = FALLBACK_CATEGORIES[group] || []
  return [...new Set([...found, ...fallback])]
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
  await engine.noteAccess(result.status)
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
        const flags = sku.actionFlags || {}
        const status = String(flags.availabilityStatus || "")
        const ready = flags.isBopisableStore === true && flags.isAddToPickupBasket === true && sku.isOutOfStock !== true && /^(in stock|limited stock)$/i.test(status)
        if (!ready || !/^[0-9]{5,12}$/.test(String(sku.skuId || ""))) continue
        const alt = (sku.alternateImages || []).map((image) => image.altText || "").find((text) => /mL|fl oz/i.test(text)) || ""
        const ml = alt.match(/(\d+(?:\.\d+)?)\s*mL/i)
        const oz = alt.match(/(\d+(?:\.\d+)?)\s*fl oz/i)
        const images = [`https://www.sephora.com/productimages/sku/s${sku.skuId}-main-zoom.jpg?imwidth=800`]
        for (const image of sku.alternateImages || []) {
          const raw = image.imageUrl || image.url || ""
          if (!raw || /swatch/i.test(raw)) continue
          const absolute = new URL(raw, "https://www.sephora.com").toString().split("?")[0]
          if (!images.includes(absolute)) images.push(absolute)
        }
        skus.push({
          skuId: String(sku.skuId),
          listPrice: String(sku.listPrice || ""),
          salePrice: String(sku.salePrice || ""),
          volume: ml ? `${ml[1]} ml` : oz ? `${oz[1]} oz` : "",
          images: images.slice(0, 4),
        })
      }
      return { status: response.status, skus }
    },
    { productId, skuId },
    35_000,
  )
  await engine.noteAccess(result.status)
  return result.skus
}

async function batchPickupSkus(page, items) {
  const result = await evaluateLimited(
    page,
    async (items) => {
      const results = []
      for (const item of items) {
        const response = await fetch(`/api/v3/users/profiles/current/ropisproduct/${item.productId}?preferedSku=${item.skuId}&countryCode=US&loc=en-US`, {
          credentials: "include",
          headers: { accept: "application/json" },
          signal: AbortSignal.timeout(12_000),
        })
        if (!response.ok) {
          results.push({ productId: item.productId, status: response.status, skus: [] })
          continue
        }
        const json = await response.json()
        const rows = [json.currentSku, ...(json.regularChildSkus || [])].filter(Boolean)
        const skus = []
        for (const sku of rows) {
          const flags = sku.actionFlags || {}
          const status = String(flags.availabilityStatus || "")
          const ready = flags.isBopisableStore === true && flags.isAddToPickupBasket === true && sku.isOutOfStock !== true && /^(in stock|limited stock)$/i.test(status)
          if (!ready || !/^[0-9]{5,12}$/.test(String(sku.skuId || ""))) continue
          const alt = (sku.alternateImages || []).map((image) => image.altText || "").find((text) => /mL|fl oz/i.test(text)) || ""
          const ml = alt.match(/(\d+(?:\.\d+)?)\s*mL/i)
          const oz = alt.match(/(\d+(?:\.\d+)?)\s*fl oz/i)
          const images = [`https://www.sephora.com/productimages/sku/s${sku.skuId}-main-zoom.jpg?imwidth=800`]
          for (const image of sku.alternateImages || []) {
            const raw = image.imageUrl || image.url || ""
            if (!raw || /swatch/i.test(raw)) continue
            const absolute = new URL(raw, "https://www.sephora.com").toString().split("?")[0]
            if (!images.includes(absolute)) images.push(absolute)
          }
          skus.push({
            skuId: String(sku.skuId),
            listPrice: String(sku.listPrice || ""),
            salePrice: String(sku.salePrice || ""),
            volume: ml ? `${ml[1]} ml` : oz ? `${oz[1]} oz` : "",
            images: images.slice(0, 4),
          })
        }
        results.push({ productId: item.productId, status: response.status, skus })
      }
      return results
    },
    items,
    50_000,
  )
  for (const row of result) await engine.noteAccess(row.status)
  return result
}

async function savePhotos(id, urls) {
  const images = []
  for (const url of urls) {
    if (images.length >= 4) break
    if (photoTextBlocked(url, url)) continue
    const photo = await engine.downloadPhoto(url, { description: url })
    if (photo?.blocked || !photo?.bytes) continue
    const filename = `0-${images.length}.webp`
    const folder = new URL(`../public/uploads/products/${id}/`, import.meta.url)
    await mkdir(folder, { recursive: true })
    await writeFile(new URL(filename, folder), photo.bytes)
    images.push(`/uploads/products/${id}/${filename}`)
  }
  return images
}

async function buildSku(page, item, sku, group) {
  const placeKey = sephoraPlace(`${item.brand} ${item.name} ${sku.volume}`, group)
  if (!placeKey) return null
  const place = PLACES[placeKey]
  const sourceUrl = canonical(item.targetUrl, sku.skuId)
  if (!sourceUrl) return null
  const list = money(sku.listPrice)
  const sale = money(sku.salePrice)
  const current = sale && list && sale < list ? sale : list || sale
  if (!current) return null
  const id = `p_sephora0644_${sku.skuId}`
  const images = await savePhotos(id, sku.images)
  if (!images.length) return null
  const priced = priceOf(current, list && list > current ? list : null)
  const description = cleanText(`${item.brand} ${item.name}`)
  const label = sku.volume || "Size"
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: place.categorySlug,
    categoryName: place.categoryName,
    subcategorySlug: place.subcategorySlug,
    subcategoryName: place.subcategoryName,
    name: item.name.slice(0, 120),
    brand: (item.brand || item.name.split(/\s+/)[0] || "Sephora").slice(0, 40),
    source: `${SOURCE_PREFIX}${sku.skuId}`,
    sourceUrl,
    inStock: true,
    store: "Sephora — Christiana Mall",
    ...priced,
    weightKg: place.weightKg,
    delivery: "7d",
    descriptions: { ka: description, en: description },
    kind: "simple",
    colors: [],
    tech: null,
    options: [
      {
        colorName: label.slice(0, 40),
        colorHex: colorHex(label),
        volume: sku.volume.slice(0, 24),
        images,
        mainImage: 0,
        qty: 1,
      },
    ],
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

async function updateExisting() {
  const page = await engine.open()
  await keepScannerPage(page)
  await acceptSitePrompts(page)
  await confirmStore(page)
  await openCatalog(page)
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
    const skuId = source.slice(SOURCE_PREFIX.length)
    const sourceUrl = typeof product.sourceUrl === "string" ? product.sourceUrl : ""
    const productId = sourceUrl.match(/-(P[0-9]{4,12})\?/)?.[1] || ""
    if (!productId || !/^[0-9]{5,12}$/.test(skuId)) continue
    await engine.humanPause()
    if (await engine.pageBlocked()) await engine.registerBlock()
    let ready = false
    try {
      const skus = await pickupSkus(page, productId, skuId)
      ready = skus.some((sku) => sku.skuId === skuId)
      const hit = skus.find((sku) => sku.skuId === skuId)
      if (hit) {
        const list = money(hit.listPrice)
        const sale = money(hit.salePrice)
        const current = sale && list && sale < list ? sale : list || sale
        if (current) Object.assign(product, priceOf(current, list && list > current ? list : null))
      }
    } catch (error) {
      if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
      continue
    }
    product.options = (product.options || []).map((option) => ({ ...option, qty: ready ? 1 : 0 }))
    product.inStock = ready
    if (ready) stocked.push(source)
    await writeProducts(products)
  }
  if (!engine.halted && targets.length) {
    const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"
    await upload(site, readEnv("SCANNER_UPLOAD_TOKEN"), { kind: "scan-complete", checked, stocked })
  }
  await writeProgress({ running: false, message: null, result: `განახლდა ${targets.length} მოდელი.`, error: null })
}

async function addNew(group, limit) {
  const page = await engine.open()
  await keepScannerPage(page)
  await acceptSitePrompts(page)
  await confirmStore(page)
  await openCatalog(page)
  const categories = await categoryIds(page, group)
  await writeProgress({ running: true, message: `მუშავდება 0 / ${limit}`, result: null, error: null })
  const products = await readProducts()
  const existing = new Set(
    products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).map((product) => product.source.slice(SOURCE_PREFIX.length)),
  )
  const seen = new Set()
  let added = 0
  for (const categoryId of categories) {
    for (let currentPage = 1; added < limit && currentPage <= 25; currentPage += 1) {
      await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
      let links = []
      try {
        links = await listingPage(page, categoryId, currentPage)
      } catch (error) {
        if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
        break
      }
      if (!links.length) break
      const queue = links.filter((item) => !seen.has(item.productId))
      for (let index = 0; added < limit && index < queue.length; index += 5) {
        const chunk = queue.slice(index, index + 5)
        for (const item of chunk) seen.add(item.productId)
        await scanPause(page)
        await acceptSitePrompts(page)
        if (await engine.pageBlocked()) await engine.registerBlock()
        let checked = []
        try {
          checked = await batchPickupSkus(page, chunk)
        } catch (error) {
          if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
          checked = []
        }
        for (const row of checked) {
          const item = chunk.find((entry) => entry.productId === row.productId)
          if (!item || !row.skus.length) continue
          for (const sku of row.skus) {
            if (added >= limit || existing.has(sku.skuId)) continue
            await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
            let product = null
            try {
              product = await buildSku(page, item, sku, group)
            } catch (error) {
              if (engine.halted || (error instanceof Error && error.message === BLOCK_MESSAGE)) throw error
              product = null
            }
            if (!product) continue
            products.push(product)
            existing.add(sku.skuId)
            await writeProducts(products)
            added += 1
          }
        }
      }
    }
  }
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
const group = process.argv[4] === "hair" ? "hair" : "perfume"
const limit = Math.min(50, Math.max(1, Number(process.argv[3]) || 50))
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"

try {
  if (mode === "update") await updateExisting()
  else if (mode === "add") await addNew(group, limit)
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
          : message === "store"
            ? "Christiana Mall-ის ფილიალი ვერ დადასტურდა."
            : "სკანერი ვერ გაეშვა. თავიდან სცადე.",
  })
  process.exitCode = 1
} finally {
  await engine.close()
}
