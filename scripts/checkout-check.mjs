import { readFile } from "node:fs/promises"
import { BaseScannerEngine } from "./scanners/engine.mjs"

const productsPath = new URL("../data/products.json", import.meta.url)
const engine = new BaseScannerEngine({
  store: "checkout",
  homeUrl: "https://www.sephora.com/",
  geolocation: { latitude: 39.67951, longitude: -75.65265 },
  permissions: ["geolocation"],
})

function money(value) {
  const match = String(value || "").replace(/,/g, "").match(/(\d+(?:\.\d{2})?)/)
  const number = match ? Number(match[1]) : 0
  return number > 0 && number < 5000 ? Math.round(number * 100) / 100 : 0
}

function liveSource(source) {
  return /^(?:sephora:0644:|macys:74:|bjs:(?:0015|0354|de):|costco:246:)/.test(String(source || ""))
}

async function readProducts() {
  const parsed = JSON.parse(await readFile(productsPath, "utf8"))
  return Array.isArray(parsed) ? parsed : []
}

function soldOut(product) {
  const price = Number(product.storePrice)
  return {
    id: product.id,
    inStock: false,
    storePrice: price > 0 && price < 5000 ? price : 0,
    source: product.source,
    options: [{ colorName: product.options?.[0]?.colorName || "", qty: 0 }],
  }
}

function missingPage(page, response) {
  let status = 0
  try {
    status = typeof response?.status === "function" ? response.status() : 0
  } catch {
    status = 0
  }
  let url = ""
  try {
    url = page.url()
  } catch {
    url = ""
  }
  return status === 404 || /\/error\/404(?:$|[/?#])/i.test(url)
}

async function openProduct(page, url) {
  let opened = null
  try {
    opened = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 })
  } catch (error) {
    if (missingPage(page, null)) return { missing: true }
    throw error
  }
  if (missingPage(page, opened)) return { missing: true }
  await engine.readNavigation(opened)
  return { missing: false }
}

async function checkSephora(page, product) {
  const skuId = String(product.source).slice("sephora:0644:".length)
  const productId = String(product.sourceUrl).match(/-(P[0-9]{4,12})\?/)?.[1] || ""
  if (!/^[0-9]{5,12}$/.test(skuId) || !productId) return null
  const visit = await openProduct(page, product.sourceUrl)
  if (visit.missing) return soldOut(product)
  const result = await page.evaluate(
    async ({ productId, skuId }) => {
      const storeResponse = await fetch("/api/v3/util/stores?latitude=39.67951&longitude=-75.65265&radius=10", {
        credentials: "include",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      })
      if (!storeResponse.ok) return { status: storeResponse.status }
      const stores = await storeResponse.json()
      const store = (stores.stores || []).find((item) => String(item.storeId) === "0644")
      const address = store?.address || {}
      const phone = String(address.phone || "").replace(/\D/g, "")
      const storeOk = Boolean(
        store &&
          store.isBopisable === true &&
          /christiana/i.test(address.address1 || "") &&
          /newark/i.test(address.city || "") &&
          String(address.postalCode || "").startsWith("19702") &&
          phone === "3027389000",
      )
      if (!storeOk) return { status: 200, storeOk: false }
      const response = await fetch(
        `/api/v3/users/profiles/current/ropisproduct/${productId}?preferedSku=${skuId}&countryCode=US&loc=en-US`,
        { credentials: "include", headers: { accept: "application/json" }, signal: AbortSignal.timeout(15_000) },
      )
      if (!response.ok) return { status: response.status, storeOk: true }
      const json = await response.json()
      const hit = [json.currentSku, ...(json.regularChildSkus || [])].filter(Boolean).find((sku) => String(sku.skuId) === skuId)
      const flags = hit?.actionFlags || {}
      const ready =
        Boolean(hit) &&
        flags.isBopisableStore === true &&
        flags.isAddToPickupBasket === true &&
        hit.isOutOfStock !== true &&
        /^(in stock|limited stock)$/i.test(String(flags.availabilityStatus || ""))
      return { status: 200, storeOk: true, ready, list: String(hit?.listPrice || ""), sale: String(hit?.salePrice || "") }
    },
    { productId, skuId },
  )
  await engine.noteAccess(result.status)
  if (!result.storeOk) return null
  const list = money(result.list)
  const sale = money(result.sale)
  const price = sale && list && sale < list ? sale : list || sale
  const ready = result.ready === true
  return {
    id: product.id,
    inStock: ready,
    storePrice: price,
    source: product.source,
    options: [{ colorName: product.options?.[0]?.colorName || "", qty: ready ? 1 : 0 }],
  }
}

async function checkMacys(page, product) {
  const id = String(product.source).slice("macys:74:".length)
  if (!/^[0-9]{5,12}$/.test(id)) return null
  const visit = await openProduct(page, product.sourceUrl)
  if (visit.missing) return soldOut(product)
  const result = await page.evaluate(async (id) => {
    const headers = { accept: "application/json" }
    const bopsResponse = await fetch(
      `/xapi/digital/v1/product/${id}/store/bopsavailable?_storeLocation=88&currency=USD&bigTicketItem=false`,
      { credentials: "include", headers, signal: AbortSignal.timeout(20_000) },
    )
    if (!bopsResponse.ok) return { status: bopsResponse.status }
    const json = await bopsResponse.json()
    const address = json?.productStoreBopsAvailable?.store?.address || {}
    const christiana = address.zipCode === "19702" && /501 Christiana/i.test(address.line1 || "") && /newark/i.test(address.city || "")
    const openUpcs = christiana
      ? Object.values(json?.productStoreBopsAvailable?.upcNumberBopsMap || {})
          .filter((item) => item?.availability?.storeAvailability === true && item?.availability?.bopsAvailability === true)
          .map((item) => String(item?.identifier?.upcNumber || ""))
          .filter(Boolean)
      : []
    const names = []
    const amounts = []
    const productResponse = await fetch(`/xapi/digital/v1/product/${id}?size=large&currencyCode=USD&_regionCode=US`, {
      credentials: "include",
      headers,
      signal: AbortSignal.timeout(20_000),
    })
    const body = productResponse.ok ? await productResponse.json() : null
    if (body) {
      const wanted = new Set(openUpcs)
      const walk = (node, depth) => {
        if (!node || typeof node !== "object" || depth > 8) return
        const upc = String(node.identifier?.upcNumber || node.upcNumber || "")
        const colorName = node.traits?.colors?.selectedColor?.name || node.traits?.color?.name || ""
        if (wanted.has(upc) && colorName) names.push(String(colorName))
        if (node.colorMap && typeof node.colorMap === "object") {
          for (const color of Object.values(node.colorMap)) {
            const ids = [color?.upcNumber, ...(color?.upcNumbers || [])].map((item) => String(item || ""))
            if (color?.name && ids.some((item) => wanted.has(item))) names.push(String(color.name))
          }
        }
        if (typeof node === "object") {
          for (const value of Object.values(node)) {
            if (typeof value === "string" && /^\$[0-9,]+\.[0-9]{2}$/.test(value.trim()) && amounts.length < 2) amounts.push(value.trim())
            else walk(value, depth + 1)
          }
        }
      }
      walk(body, 0)
    }
    return { status: 200, christiana, names: [...new Set(names)].slice(0, 8), priceText: amounts[0] ? `Current price ${amounts[0]}` : "" }
  }, id)
  await engine.noteAccess(result.status)
  if (!result.christiana && result.status === 200) {
    return { id: product.id, inStock: false, storePrice: 0, source: product.source, options: [] }
  }
  const priceMatch = String(result.priceText || "").match(/\$([0-9,]+\.[0-9]{2})/)
  const price = priceMatch ? money(priceMatch[1]) : 0
  const labels = (result.names || []).map((label) => label.toLowerCase())
  const options = (product.options || []).map((option) => {
    const name = `${option.colorName} ${option.volume}`.toLowerCase()
    const hit = labels.some((label) => name.includes(label) || label.includes(String(option.colorName || "").toLowerCase()))
    return { colorName: option.colorName || "", qty: hit ? 1 : 0 }
  })
  const stocked = options.some((option) => option.qty > 0) || (labels.length > 0 && options.length === 0)
  return { id: product.id, inStock: stocked, storePrice: price, source: product.source, options }
}

function clubState(blob, markers) {
  let available = false
  let unavailable = false
  const lower = blob.toLowerCase()
  for (const marker of markers) {
    let from = 0
    let hits = 0
    while (from < lower.length && hits < 6) {
      const at = lower.indexOf(marker, from)
      if (at < 0) break
      hits += 1
      const slice = lower.slice(Math.max(0, at - 180), at + 220)
      if (/out of stock|unavailable|not available|sold out/.test(slice)) unavailable = true
      else if (/\b(?:in stock|available for pickup|ready for pickup|pick up today|available)\b/.test(slice)) available = true
      from = at + marker.length
    }
  }
  if (available && !unavailable) return true
  if (unavailable && !available) return false
  return null
}

async function checkBjs(page, product) {
  const itemId = String(product.source).match(/(\d{5,12})$/)?.[1] || ""
  if (!itemId) return null
  const visit = await openProduct(page, product.sourceUrl)
  if (visit.missing) return soldOut(product)
  const payload = await page.evaluate(() => ({
    text: (document.body?.innerText || "").slice(0, 20000),
    html: (document.documentElement?.innerHTML || "").slice(0, 180000),
  }))
  const blob = `${payload.text}\n${payload.html}`
  const newcastle = clubState(blob, ["0015", "new castle", "19720"])
  const wilmington = clubState(blob, ["0354", "kirkwood", "19805", "wilmington"])
  const club = newcastle === true ? "0015" : wilmington === true ? "0354" : ""
  const known = newcastle !== null && wilmington !== null ? true : Boolean(club) || (newcastle === false && wilmington === false)
  if (!known) return null
  const priceMatch = payload.text.match(/\$\s*(\d{1,4}(?:\.\d{2})?)/)
  return {
    id: product.id,
    inStock: Boolean(club),
    storePrice: priceMatch ? money(priceMatch[1]) : 0,
    source: club ? `bjs:${club}:${itemId}` : product.source,
    options: [{ colorName: product.options?.[0]?.colorName || "", qty: club ? 1 : 0 }],
  }
}

async function checkCostco(page, product) {
  const visit = await openProduct(page, product.sourceUrl)
  if (visit.missing) return soldOut(product)
  const payload = await page.evaluate(() => ({
    text: (document.body?.innerText || "").slice(0, 20000),
    html: (document.documentElement?.innerHTML || "").slice(0, 180000),
  }))
  const stock = clubState(`${payload.text}\n${payload.html}`, ["246", "newark", "19702", "900 center"])
  if (stock === null) return null
  const priceMatch = payload.text.match(/\$\s*(\d{1,4}(?:\.\d{2})?)/)
  return {
    id: product.id,
    inStock: stock === true,
    storePrice: priceMatch ? money(priceMatch[1]) : 0,
    source: product.source,
    options: [{ colorName: product.options?.[0]?.colorName || "", qty: stock ? 1 : 0 }],
  }
}

async function checkOne(page, product) {
  const source = String(product.source || "")
  if (source.startsWith("sephora:0644:")) return checkSephora(page, product)
  if (source.startsWith("macys:74:")) return checkMacys(page, product)
  if (/^bjs:(?:0015|0354|de):/.test(source)) return checkBjs(page, product)
  if (source.startsWith("costco:246:")) return checkCostco(page, product)
  return null
}

const ids = [...new Set(JSON.parse(process.env.CHECKOUT_IDS || "[]").filter((id) => typeof id === "string"))].slice(0, 30)

if (process.env.CHECKOUT_LIVE_CHECK !== "1") {
  console.log(JSON.stringify({ ok: true, items: [] }))
  process.exit(0)
}

try {
  const products = await readProducts()
  const targets = products.filter((product) => ids.includes(product.id) && liveSource(product.source) && typeof product.sourceUrl === "string")
  if (targets.length === 0) {
    console.log(JSON.stringify({ ok: true, items: [] }))
  } else {
    engine.beginRefresh()
    const page = await engine.open({ home: false })
    const items = []
    for (const product of targets) {
      try {
        const item = await checkOne(page, product)
        if (item) items.push(item)
      } catch (error) {
        if (engine.halted || (error instanceof Error && error.message.includes("დაბლოკა"))) throw error
      }
    }
    console.log(JSON.stringify({ ok: true, items }))
  }
} catch {
  console.log(JSON.stringify({ ok: false, items: [] }))
  process.exitCode = 1
} finally {
  await engine.close()
}
