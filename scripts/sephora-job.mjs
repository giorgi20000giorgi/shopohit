import { mkdir, readFile, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"
import { BaseScannerEngine, BLOCK_MESSAGE, explainScanError, paintMatrix, priceOf, scanMessage, standardPrice, storePickup, variantMatrix } from "./scanners/engine.mjs"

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

async function readProducts() {
  return JSON.parse(await readFile(productsPath, "utf8"))
}

async function writeProducts(products) {
  await writeFile(productsPath, `${JSON.stringify(products, null, 2)}\n`)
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

const SEPHORA_MARKERS = ["christiana", "0644"]

async function headerStore(page) {
  return page.evaluate(() => (document.querySelector('[data-at="stores_and_services_header"]')?.innerText || "").replace(/\s+/g, " ").trim()).catch(() => "")
}

async function selectChristiana(page) {
  if (/christiana/i.test(await headerStore(page))) return true
  if (!/\/product\//i.test(page.url())) return false
  await page.evaluate(() => {
    const label = [...document.querySelectorAll("label, [role='button']")].find((el) => /buy online & pick up/i.test(el.innerText || ""))
    label?.click()
  }).catch(() => {})
  await page.waitForFunction(() => {
    const line = [...document.querySelectorAll("label, [role='button']")].map((el) => el.innerText || "").find((text) => /buy online & pick up/i.test(text)) || ""
    const level = document.querySelector('[data-at="pickup_stock_level_label"]')?.innerText || ""
    return /in stock|out of stock|limited stock|not available/i.test(`${line} ${level}`)
  }, null, { timeout: 20_000 }).catch(() => {})
  if (/christiana/i.test(await headerStore(page))) return true
  await page.evaluate(() => {
    const level = document.querySelector('[data-at="pickup_stock_level_label"]')
    const storeButton = level?.parentElement?.querySelector("button")
    storeButton?.click()
  }).catch(() => {})
  await page.waitForFunction(() => /check other stores|nearby stores|choose a store/i.test(document.body?.innerText || ""), null, { timeout: 8_000 }).catch(() => {})
  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("button, [role='button'], a, span")]
    const other = nodes.find((el) => /^(check other stores|nearby stores)$/i.test((el.innerText || "").replace(/\s+/g, " ").trim()))
    if (other) {
      other.click()
      return
    }
    const header = (document.querySelector('[data-at="stores_and_services_header"]')?.innerText || "").replace(/\s+/g, " ").trim()
    const name = header.split("•")[0].replace(/shop store & delivery/i, "").trim()
    if (!name) return
    const named = nodes.find((el) => (el.innerText || "").replace(/\s+/g, " ").trim() === name)
    named?.click()
  }).catch(() => {})
  await page.waitForFunction(() => /choose a store/i.test(document.body?.innerText || ""), null, { timeout: 8_000 }).catch(() => {})
  await page.evaluate(() => {
    const dialog = [...document.querySelectorAll("[role='dialog'], [data-at='modal_dialog']")].find((el) => /choose a store/i.test(el.innerText || ""))
    if (!dialog || /christiana/i.test(dialog.innerText || "")) return
    const field = dialog.querySelector('input[name="currentLocation"], input[placeholder*="ZIP" i], input[placeholder*="City" i]')
    if (!field) return
    field.focus()
    field.value = "19702"
    field.dispatchEvent(new Event("input", { bubbles: true }))
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
  }).catch(() => {})
  await page.waitForTimeout(1500)
  const chose = await page.evaluate(() => {
    const dialog = [...document.querySelectorAll("[role='dialog'], [data-at='modal_dialog']")].find((el) => /choose a store/i.test(el.innerText || ""))
    if (!dialog || !/christiana/i.test(dialog.innerText || "")) return false
    const rows = [...dialog.querySelectorAll("button, [role='button'], li, label, article, div")]
      .filter((el) => /christiana mall/i.test(el.innerText || "") && (el.innerText || "").replace(/\s+/g, " ").trim().length < 280)
      .sort((a, b) => (a.innerText || "").length - (b.innerText || "").length)
    rows[0]?.click()
    const choose = [...dialog.querySelectorAll("button, [role='button']")].find((el) => /choose this store/i.test(el.innerText || ""))
    choose?.click()
    return Boolean(choose)
  }).catch(() => false)
  if (chose) {
    await page.waitForFunction(() => /christiana/i.test(document.querySelector('[data-at="stores_and_services_header"]')?.innerText || ""), null, { timeout: 15_000 }).catch(() => {})
    if (/christiana/i.test(await headerStore(page))) return true
  }
  await page.evaluate(() => {
    document.cookie = "preferredStore=0644; path=/; domain=.sephora.com"
  }).catch(() => {})
  const back = page.url()
  const reopened = await page.reload({ waitUntil: "domcontentloaded", timeout: 45_000 }).catch(() => null)
  if (reopened) await engine.readNavigation(reopened)
  await acceptSitePrompts(page)
  if (!/\/product\//i.test(page.url()) && back.startsWith("https://www.sephora.com/")) {
    const opened = await page.goto(back, { waitUntil: "domcontentloaded", timeout: 45_000 })
    await engine.readNavigation(opened)
  }
  await page.evaluate(() => {
    const label = [...document.querySelectorAll("label, [role='button']")].find((el) => /buy online & pick up/i.test(el.innerText || ""))
    label?.click()
  }).catch(() => {})
  await page.waitForTimeout(1500)
  return /christiana/i.test(await headerStore(page))
}

async function keepChristiana(page) {
  const ok = await selectChristiana(page)
  if (ok) await engine.rememberStore(page)
  return ok
}

async function confirmStore(page) {
  await acceptSitePrompts(page)
  if (!/\/product\//i.test(page.url())) return
  if (!(await keepChristiana(page))) throw new Error("store")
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
  return [...new Set([...found, ...spec.fallback])].slice(0, 1)
}

function productHref(item) {
  if (typeof item?.pageUrl === "string" && item.pageUrl.startsWith("https://www.sephora.com/")) return item.pageUrl
  const target = String(item?.targetUrl || "")
  if (target.startsWith("https://www.sephora.com/")) return target
  if (target.startsWith("/")) return `https://www.sephora.com${target}`
  return ""
}

async function openProductPage(page, item) {
  const href = productHref(item)
  if (!href) return
  if (page.url().includes(item.productId)) return
  const opened = await page.goto(href, { waitUntil: "domcontentloaded", timeout: 45_000 })
  await engine.readNavigation(opened)
  await acceptSitePrompts(page)
}

async function fillSku(page, item) {
  if (/^[0-9]{5,12}$/.test(item.skuId) && item.brand && item.name) return item
  const result = await page.evaluate(() => {
    const heading = document.querySelector("h1")
    const name = (heading?.innerText || "").replace(/\s+/g, " ").trim()
    const brandLink = [...document.querySelectorAll('a[href*="/brand/"]')].find((el) => {
      const text = (el.textContent || "").replace(/\s+/g, " ").trim()
      return text && name.toLowerCase().startsWith(text.toLowerCase())
    }) || document.querySelector('[data-at="brand_name"]')
    const brand = (brandLink?.textContent || "").replace(/\s+/g, " ").trim()
    const skuId = new URL(location.href).searchParams.get("skuId") || ""
    const html = document.documentElement?.innerHTML || ""
    const htmlSku = html.match(/"skuId"\s*:\s*"([0-9]{5,12})"/)?.[1] || ""
    return { name, brand, skuId: skuId || htmlSku }
  }).catch(() => ({ name: "", brand: "", skuId: "" }))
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

async function listingPage(page, group, currentPage) {
  await engine.humanPause()
  const spec = SHOPS[group] || SHOPS.perfume
  const url = currentPage > 1 ? `${spec.shop}${spec.shop.includes("?") ? "&" : "?"}currentPage=${currentPage}` : spec.shop
  const opened = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 })
  await engine.readNavigation(opened)
  await acceptSitePrompts(page)
  return (await anchorItems(page)).filter((item) => /^P[0-9]{4,12}$/.test(item.productId))
}

async function readPickupPanel(page) {
  await page.evaluate(() => {
    const label = [...document.querySelectorAll("label, [role='button']")].find((el) => /buy online & pick up/i.test(el.innerText || ""))
    label?.click()
  }).catch(() => {})
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-at="pickup_stock_level_label"]')?.closest("div")?.innerText || ""
    return /limited stock|in stock|out of stock|in-store pickup|in store pickup/i.test(panel)
  }, null, { timeout: 15_000 }).catch(() => {})
}

async function pickupSkus(page, productId, skuId, item = null) {
  if (item) await openProductPage(page, item)
  if (!(await keepChristiana(page))) throw new Error("store")
  await readPickupPanel(page)
  const payload = await page.evaluate(() => {
    const header = document.querySelector('[data-at="stores_and_services_header"]')?.innerText || ""
    const line = [...document.querySelectorAll("label, [role='button']")].map((el) => el.innerText || "").find((text) => /buy online & pick up/i.test(text)) || ""
    const level = document.querySelector('[data-at="pickup_stock_level_label"]')?.innerText || ""
    const offered = document.querySelector('[data-at="pickup_not_offered_label"]')?.innerText || ""
    let node = document.querySelector('[data-at="pickup_stock_level_label"]')
    let panel = ""
    while (node && node !== document.body) {
      const text = (node.innerText || "").replace(/\s+/g, " ").trim()
      if (/in-store pickup|in store pickup/i.test(text) && text.length < 600) {
        panel = text
        break
      }
      node = node.parentElement
    }
    const pickupText = `${header}\n${line}\n${level}\n${offered}\n${panel}`.slice(0, 1200)
    const text = (document.body?.innerText || "").slice(0, 20000)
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
        if (size && !sizes.includes(size)) sizes.push(size)
      }
      const volume = label.match(/(\d+(?:\.\d+)?)\s*(fl\.?\s*oz|oz|ml)\b/i)
      if (volume) {
        const size = `${volume[1]} ${/ml/i.test(volume[2]) ? "ml" : "oz"}`
        if (!sizes.includes(size)) sizes.push(size)
      }
    }
    const images = []
    for (const image of document.querySelectorAll("img")) {
      const src = image.currentSrc || image.src || ""
      if (!/^https:\/\//.test(src) || /swatch|sprite|logo|icon|\.svg|placeholder|\.mp4|\.webm|\.m3u8|\/video(?:s|player)?\//i.test(src)) continue
      const clean = src.split("?")[0]
      if (!images.includes(clean) && images.length < 8) images.push(clean)
    }
    const skuFromUrl = new URL(location.href).searchParams.get("skuId") || ""
    return { text, pickupText, colors, sizes, images, skuFromUrl }
  })
  const sku = /^[0-9]{5,12}$/.test(skuId) ? skuId : payload.skuFromUrl
  if (!/^[0-9]{5,12}$/.test(sku)) return []
  const amounts = [...String(payload.text || "").matchAll(/\$\s*([0-9]+(?:\.[0-9]{2})?)/g)].map((match) => match[1])
  const first = amounts[0] || ""
  const second = amounts[1] || ""
  const listPrice = second && Number(second) > Number(first) ? second : first
  const salePrice = second && Number(second) < Number(first) ? second : first
  const pickup = storePickup(payload.pickupText, SEPHORA_MARKERS) === true
  const images = payload.images.length
    ? payload.images
    : [`https://www.sephora.com/productimages/sku/s${sku}-main-zoom.jpg?imwidth=800`]
  const colors = payload.colors.length ? payload.colors : [""]
  const sizes = payload.sizes.length ? payload.sizes : [""]
  return colors.flatMap((color) => sizes.map((size) => ({
    skuId: sku,
    listPrice,
    salePrice,
    color,
    size,
    pickup,
    images,
  })))
}

function stopped(error) {
  return engine.halted || (error instanceof Error && (error.message === BLOCK_MESSAGE || error.message === "store" || scanMessage(error.message) !== ""))
}

async function readCatalogCopy(page, productId) {
  if (!/^P[0-9]{4,12}$/.test(productId)) return ""
  try {
    return await engine.readProductCopy(page)
  } catch (error) {
    if (stopped(error)) throw error
    return ""
  }
}

function placeForItem(item, group) {
  const text = `${item?.name || ""} ${item?.targetUrl || ""}`.toLowerCase()
  if (/gift set|gift-set|value set|value-set|\bsets?\b/.test(text)) return PLACES.sets
  if (/eau de parfum|eau de toilette|perfume|parfum|cologne|fragrance|eau-de-parfum|eau-de-toilette/.test(text)) return PLACES.perfume
  if (/lipstick|mascara|foundation|concealer|eyeshadow|makeup|lip-gloss|lip gloss|blush/.test(text)) return PLACES.makeup
  if (/moisturizer|moisturiser|serum|cleanser|sunscreen|skin care|skin-care|skincare|face cream|face-cream/.test(text)) return PLACES.skincare
  return PLACES[group] || PLACES.perfume
}

async function buildCatalogProduct(page, item, skus, group) {
  const place = placeForItem(item, group)
  if (!place || !/^P[0-9]{4,12}$/.test(item.productId)) return null
  const pricedSku = skus.find((sku) => sku.pickup) || skus[0]
  if (!pricedSku) return null
  const sourceUrl = canonical(item.targetUrl, pricedSku.skuId)
  if (!sourceUrl) return null
  const list = money(pricedSku.listPrice)
  const sale = money(pricedSku.salePrice)
  const current = sale && list && sale < list ? sale : list || sale
  if (!current) return null
  const guarded = standardPrice(`$${list || ""} $${sale || ""}\n${pricedSku.listPrice || ""}\n${pricedSku.salePrice || ""}`, current, list && list > current ? list : null)
  if (!guarded.current) return null
  const matrix = variantMatrix(skus.map((sku) => ({ color: sku.color, size: sku.size, pickup: sku.pickup === true, images: sku.images })))
  if (!matrix) return null
  const id = `p_sephora0644_${item.productId}`
  const saved = await engine.saveVariantPhotos(id, matrix)
  if (!saved) return null
  const priced = priceOf(guarded.current, guarded.previous)
  const description = await readCatalogCopy(page, item.productId)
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
  await confirmStore(page)
}

async function updateExisting() {
  if (engine.singleStep()) return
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
      const skus = await pickupSkus(page, productId, skuId, { productId, skuId, pageUrl: String(product.sourceUrl || "") })
      const hit = skus.find((sku) => sku.skuId === skuId) || skus.find((sku) => sku.pickup) || skus[0]
      if (hit) {
        const list = money(hit.listPrice)
        const sale = money(hit.salePrice)
        const current = sale && list && sale < list ? sale : list || sale
        const guarded = current ? standardPrice(`$${list || ""} $${sale || ""}\n${hit.listPrice || ""}\n${hit.salePrice || ""}`, current, list && list > current ? list : null) : null
        if (guarded?.current) shelfPrice(product, guarded.current)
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
  await writeProgress({ running: true, message: engine.singleStep() ? "მუშავდება 1 / 1" : `მუშავდება 0 / ${limit}`, result: null, error: null })
  for (const raw of items) {
    if (added >= limit) break
    let item = raw
    try {
      await openProductPage(page, raw)
      item = await fillSku(page, raw)
    } catch (error) {
      if (stopped(error)) throw error
      continue
    }
    if (!/^[0-9]{5,12}$/.test(item.skuId)) continue
    if (direct && (existing.has(item.productId) || existing.has(item.skuId))) {
      await writeProgress({ running: false, message: null, result: "ეს პროდუქტი უკვე არის საიტზე", error: null })
      return
    }
    let skus = []
    try {
      skus = await pickupSkus(page, item.productId, item.skuId, item)
    } catch (error) {
      if (stopped(error)) throw error
      skus = []
    }
    if (!direct && (existing.has(item.productId) || skus.some((sku) => existing.has(sku.skuId)))) continue
    let product = null
    try {
      product = await buildCatalogProduct(page, item, skus, group)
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
    await writeProgress({ running: true, message: engine.singleStep() ? "მუშავდება 1 / 1" : `მუშავდება ${added} / ${limit}`, result: null, error: null })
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
  if (direct) {
    const taken = await engine.alreadyOnSite()
    if (taken) {
      await writeProgress({ running: false, message: null, result: taken, error: null })
      return
    }
  }
  const page = await engine.open()
  await keepScannerPage(page)
  await acceptSitePrompts(page)
  await confirmStore(page)
  if (direct || engine.singleStep()) {
    await importPicked(page, direct ? [direct] : [], group, 1, true)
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
        links = await listingPage(page, group, currentPage)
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
            skus = await pickupSkus(page, item.productId, item.skuId, item)
          } catch (error) {
            if (stopped(error)) throw error
            if (await engine.pageBlocked()) await engine.registerBlock()
            skus = []
          }
          if (existing.has(item.productId) || skus.some((sku) => existing.has(sku.skuId))) continue
          await writeProgress({ running: true, message: `მუშავდება ${added} / ${limit}`, result: null, error: null })
          let product = null
          try {
            product = await buildCatalogProduct(page, item, skus, group)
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
  const owned = engine.linkedTargets(products, SOURCE_PREFIX, (product) => {
    const parsed = parseSephoraLink(engine.linkUrl || "")
    return Boolean(parsed && String(product.source || "") === `${SOURCE_PREFIX}${parsed.productId}`)
  })
  const targets = engine.singleStep() ? owned : owned.filter((product) => !already.has(product.id))
  const total = engine.singleStep() ? 1 : targets.length
  await writeProgress({ running: true, message: `მუშავდება ${targets.length ? 1 : 0} / ${total}`, result: null, error: null })
  if (targets.length === 0) {
    await writeProgress({ running: false, message: null, result: "Sephora-ს ნივთი ჯერ არ არის.", error: null })
    return
  }
  let done = 0
  for (const product of targets) {
    done += 1
    await writeProgress({ running: true, message: `მუშავდება ${done} / ${total}`, result: null, error: null })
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
const group = SHOPS[process.argv[4]] ? process.argv[4] : "perfume"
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
    else throw new Error("mode")
  }
} catch (error) {
  const message = error instanceof Error ? error.message : ""
  batch = null
  const shown = explainScanError(message, { store: "Christiana Mall-ის ფილიალი ვერ დადასტურდა." })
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
