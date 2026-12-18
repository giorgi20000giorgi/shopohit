import { createHash } from "node:crypto"
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const dataDirectory = fileURLToPath(new URL("../../data/", import.meta.url))
const cacheDirectory = fileURLToPath(new URL("../../data/scanner-cache/", import.meta.url))
const usageFile = path.join(dataDirectory, "scanner-usage.json")
const configFile = path.join(dataDirectory, "scanner-config.json")
const envFile = path.join(path.dirname(dataDirectory), ".env.local")
const PRIORITY_MS = 24 * 60 * 60 * 1000
const STANDARD_MS = 48 * 60 * 60 * 1000
const AD_HOSTS = [
  "google-analytics.com",
  "googletagmanager.com",
  "googleadservices.com",
  "googlesyndication.com",
  "doubleclick.net",
  "facebook.net",
  "connect.facebook.net",
  "hotjar.com",
  "segment.io",
  "segment.com",
  "newrelic.com",
  "nr-data.net",
  "scorecardresearch.com",
  "quantserve.com",
  "adnxs.com",
  "criteo.com",
  "criteo.net",
  "taboola.com",
  "outbrain.com",
  "demdex.net",
  "omtrdc.net",
  "everesttech.net",
  "bluekai.com",
  "krxd.net",
  "fullstory.com",
  "mouseflow.com",
  "optimizely.com",
  "adsrvr.org",
  "amazon-adsystem.com",
  "cloudflareinsights.com",
  "sentry.io",
  "datadoghq.com",
  "bat.bing.com",
  "analytics.tiktok.com",
  "tiktok.com",
  "facebook.com",
  "pinterest.com",
  "pinimg.com",
  "bazaarvoice.com",
  "rokt.com",
  "rokt-api.com",
  "sc-static.net",
]
const BLOCK_RE = /just a moment|attention required|verify you are human|access denied|pardon our interruption|you have been blocked|cf-browser-verification/i
const BLOCK_ROTATIONS = 1
const STORE_MEMORY_MS = 12 * 60 * 60 * 1000
const STORE_HOSTS = ["macys.com", "macysassets.com", "sephora.com", "bjs.com", "costco.com", "costco-static.com", "scene7.com"]
export const BLOCK_MESSAGE = "მაღაზიამ დროებით დაბლოკა წვდომა. სესია დაიხურა."

export function failureMessage({ status = 0, url = "", why = "" } = {}) {
  const place = url ? ` ${url}` : ""
  if (status === 404 || why === "404") return `გვერდი ვერ მოიძებნა (404).${place}`.trim()
  if (why === "brand") return `ბრენდი ვერ მოიძებნა.${place}`.trim()
  const code = status === 403 || status === 429 ? ` HTTP ${status}.` : ""
  return `მაღაზიამ დაბლოკა წვდომა.${code}${place}`.trim()
}

export function scanMessage(message) {
  if (typeof message !== "string") return ""
  if (
    message === BLOCK_MESSAGE ||
    message.startsWith("გვერდი ვერ მოიძებნა") ||
    message.startsWith("მაღაზიამ დაბლოკა") ||
    message.startsWith("ბრენდი ვერ") ||
    message.startsWith("გვერდი დროზე არ გაიხსნა")
  ) {
    return message
  }
  return ""
}

export const ALREADY_ON_SITE = "ეს პროდუქტი უკვე არის საიტზე"

function identityKeys(url) {
  const keys = new Set()
  try {
    const parsed = new URL(String(url || ""))
    if (parsed.protocol !== "https:") return keys
    parsed.hash = ""
    const pathName = parsed.pathname.replace(/\/+$/, "") || "/"
    keys.add(`${parsed.origin}${pathName}${parsed.search}`)
    keys.add(`${parsed.origin}${pathName}`)
    for (const name of ["ID", "skuId", "id"]) {
      const value = parsed.searchParams.get(name) || ""
      if (/^[0-9]{5,12}$/.test(value)) keys.add(value)
    }
    const productId = pathName.match(/-(P[0-9]{4,12})$/i)?.[1]
    if (productId) keys.add(productId.toUpperCase())
    const tail = pathName.match(/([0-9]{5,12})(?:\.html)?$/i)?.[1]
    if (tail) keys.add(tail)
  } catch {
    /* not a product link */
  }
  return keys
}

function catalogKeys(product) {
  const keys = identityKeys(product?.sourceUrl)
  const source = String(product?.source || "")
  const id = source.match(/([0-9]{5,12}|P[0-9]{4,12})$/i)?.[1] || ""
  if (id) keys.add(/^[0-9]/.test(id) ? id : id.toUpperCase())
  return keys
}

export function explainScanError(message, labels = {}) {
  const known = scanMessage(message)
  if (known) return known
  if (message === "link") return labels.link || "პროდუქტის ლინკი ამ მაღაზიის არ არის."
  if (message === "missing") return "სერვერზე ეს სკანერი ჯერ არ დგას."
  if (message === "store") return labels.store || "ფილიალი ვერ დადასტურდა."
  if (message === "bright-data") return "Bright Data-ს ბრაუზერი ვერ გაიხსნა. ადმინში ჩასვი wss:// ბმული."
  const text = String(message || "").replace(/wss:\/\/\S+/gi, "")
  const url = text.match(/https?:\/\/[^\s"',)]+/)?.[0] || ""
  if (message === "timeout" || /timeout/i.test(text)) {
    return `გვერდი დროზე არ გაიხსნა.${url ? ` ${url}` : ""}`.trim()
  }
  const first = text.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || ""
  if (first && first !== "mode") {
    const detail = url && !first.includes(url) ? `${first} ${url}` : first
    return detail.slice(0, 220)
  }
  return "სკანერი ვერ გაეშვა. თავიდან სცადე."
}

const DEFAULT_PACE = {
  batchSize: 1,
  pauseMin: 2_000,
  pauseMax: 5_000,
  photoPauseMin: 2_000,
  photoPauseMax: 5_000,
}

function paceNumber(value, fallback) {
  const number = Math.floor(Number(value))
  return Number.isFinite(number) && number >= 0 ? number : fallback
}

function normalizePace(pace) {
  const batchSize = Math.max(1, paceNumber(pace?.batchSize, DEFAULT_PACE.batchSize) || 1)
  const pauseMin = paceNumber(pace?.pauseMin, DEFAULT_PACE.pauseMin)
  const pauseMax = Math.max(pauseMin, paceNumber(pace?.pauseMax, DEFAULT_PACE.pauseMax))
  const photoPauseMin = paceNumber(pace?.photoPauseMin, DEFAULT_PACE.photoPauseMin)
  const photoPauseMax = Math.max(photoPauseMin, paceNumber(pace?.photoPauseMax, DEFAULT_PACE.photoPauseMax))
  return { batchSize, pauseMin, pauseMax, photoPauseMin, photoPauseMax }
}

function between(min, max) {
  if (max <= min) return min
  return min + Math.floor(Math.random() * (max - min + 1))
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function withTimeout(work, ms, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms)
    Promise.resolve(work).then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

function endpointFromText(text) {
  const match = String(text || "").match(/^BRIGHTDATA_BROWSER_WS=(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([^\s#\r\n]+))/m)
  return String(match?.[1] || match?.[2] || match?.[3] || "").trim()
}

async function browserEndpoint() {
  const fromProcess = String(process.env.BRIGHTDATA_BROWSER_WS || "").trim()
  if (fromProcess.startsWith("wss://")) return fromProcess
  try {
    const value = endpointFromText(await readFile(envFile, "utf8"))
    return value.startsWith("wss://") ? value : ""
  } catch {
    return ""
  }
}

function freshBrowserEndpoint(endpoint) {
  try {
    const parsed = new URL(endpoint)
    const bits = decodeURIComponent(parsed.username).split("-")
    const kept = []
    for (let index = 0; index < bits.length; index += 1) {
      if (bits[index].toLowerCase() === "session") {
        index += 1
        continue
      }
      kept.push(bits[index])
    }
    const user = kept.join("-")
    if (!user) return endpoint
    const session = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.replace(/[^a-z0-9]/g, "")
    parsed.username = `${user}-session-${session}`
    let next = parsed.toString()
    if (!endpoint.endsWith("/") && next.endsWith("/")) next = next.slice(0, -1)
    return next
  } catch {
    return endpoint
  }
}

function requestHost(input) {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input && typeof input.url === "string" ? input.url : ""
  if (!raw) return ""
  try {
    return new URL(raw).hostname.toLowerCase()
  } catch {
    return ""
  }
}

function storeHost(host) {
  return STORE_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`))
}

function installStoreFetchGuard() {
  if (globalThis.__shopohitStoreFetch) return
  const native = globalThis.fetch
  if (typeof native !== "function") return
  globalThis.__shopohitStoreFetch = true
  globalThis.fetch = function (input, init) {
    const host = requestHost(input)
    if (host && storeHost(host)) {
      return Promise.reject(new Error("მაღაზიის მოთხოვნა მხოლოდ Bright Data-ს ბრაუზერიდან გადის."))
    }
    return Reflect.apply(native, this, [input, init])
  }
}

installStoreFetchGuard()

function brandNames(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.map((item) => String(item || "").trim().toLowerCase()).filter(Boolean))]
}

function matchesBrand(brand, list) {
  const name = String(brand || "").trim().toLowerCase()
  if (!name || list.length === 0) return false
  return list.some((item) => name === item || name.includes(item))
}

function hostMatches(hostname, domain) {
  return hostname === domain || hostname.endsWith(`.${domain}`)
}

function adRequest(url) {
  try {
    const host = new URL(url).hostname.toLowerCase()
    return AD_HOSTS.some((domain) => hostMatches(host, domain))
  } catch {
    return false
  }
}

function isWebp(bytes) {
  return bytes.length > 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP"
}

function cachePath(url) {
  return path.join(cacheDirectory, `${createHash("sha256").update(url).digest("hex")}.webp`)
}

const PERSON_TEXT = /(?:^|[^a-z0-9])(?:on-model|onmodel|lifestyle|lookbook|model|wear)(?=$|[^a-z0-9])/i
let faceModel = null
let tfApi = null

const VIDEO_FILE = /\.(?:mp4|webm|m3u8|m4v|mov|ogv|m4s|mpd)(?:$|[?#])/i
const VIDEO_SEGMENT = /\.ts(?:$|[?#])/i
const VIDEO_PLAYER = /googlevideo\.com|youtube\.com\/embed|player\.vimeo\.com|brightcove\.net|cloudflarestream\.com|videoplayback|[?&](?:format|mime|container)=(?:mp4|webm|m3u8|ts)\b/i
const VIDEO_THUMB = /\/video(?:s|player)?\/|video[-_](?:thumb|poster|tile|preview)|i\.ytimg\.com|ytimg\.com\/vi\//i
const VIDEO_ACCEPT = /(?:^|[,;])\s*(?:video\/|application\/(?:vnd\.apple\.mpegurl|x-mpegurl|dash\+xml))/i

export function videoRequest(url, type = "", headers = null) {
  const value = String(url || "")
  const kind = String(type || "")
  if (kind === "media") return true
  if (VIDEO_FILE.test(value) || VIDEO_PLAYER.test(value)) return true
  if (VIDEO_SEGMENT.test(value)) return kind !== "document" && kind !== "stylesheet" && kind !== "script"
  const accept = headers && typeof headers === "object" ? String(headers.accept || headers.Accept || "") : ""
  if (accept && VIDEO_ACCEPT.test(accept) && kind !== "document" && kind !== "stylesheet" && kind !== "script") return true
  if (kind === "document" || kind === "stylesheet" || kind === "script") return false
  return VIDEO_THUMB.test(value)
}

export function videoThumbnail(url) {
  const value = String(url || "")
  return VIDEO_FILE.test(value) || VIDEO_SEGMENT.test(value) || VIDEO_PLAYER.test(value) || VIDEO_THUMB.test(value)
}

export function photoTextBlocked(url, description = "") {
  return videoThumbnail(url) || PERSON_TEXT.test(`${url || ""}\n${description || ""}`)
}

const COLOR_HEX = [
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

export function colorHex(name) {
  const text = String(name || "").toLowerCase()
  return COLOR_HEX.find(([word]) => text.includes(word))?.[1] || "#767676"
}

/** Saved on every product as descriptions.ka and descriptions.en. */
export const PRODUCT_COPY_LIMIT = 4000

const COPY_STOP = /^(?:shipping(?: (?:&|and) returns)?(?: polic(?:y|ies))?|delivery|returns?(?: polic(?:y|ies))?|reviews?|ratings?|questions|q\s*&\s*a|customers also(?: viewed| bought)?|you may also(?: like)?|recommended|recently viewed|similar products|complete the look|frequently bought|related products|from the brand|write a review|customer reviews|chat with a (?:product )?expert)$/i
const SERVICE_COPY = /this item may not be shipped|u\.s\. virgin islands|american samoa|northern mariana islands|extended holiday return policy|enjoy a longer window to return|most of your holiday purchases|for complete details,?\s*see our|california and minnesota customers|shipping\s*(?:&|and)\s*returns\s+polic|chat with a (?:product )?expert|our experts can answer|\b1[\s.-]?800[\s.-]\d{3}[\s.-]\d{4}\b/i

function cutService(value) {
  const text = String(value || "")
  const at = text.search(SERVICE_COPY)
  return at >= 0 ? text.slice(0, at) : text
}

/** Drop shipping, returns, and store-service sentences. Product features stay. */
export function stripServiceCopy(value) {
  const kept = []
  for (const raw of String(value || "").replace(/\r/g, "").split("\n")) {
    const line = cutService(raw).replace(/[ \t]{2,}/g, " ").replace(/\s+([,.;:])/g, "$1").trim()
    if (line.length < 2 || COPY_STOP.test(line) || SERVICE_COPY.test(line)) continue
    kept.push(line)
  }
  return kept.join("\n").replace(/\n{3,}/g, "\n\n").trim()
}

function stripTags(value) {
  return String(value || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|li|div|h\d|tr|section)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (match, code) => {
      const number = Number(code)
      return number > 0 && number < 65536 ? String.fromCharCode(number) : match
    })
}

function tidyCopyLine(value) {
  return cutService(value)
    .replace(/\b(?:web\s*id|item\s*(?:#|no\.?|number)|sku|upc|style\s*(?:#|no\.?|number)|product\s*(?:id|code)|online\s*id|mfg\s*(?:#|no\.?)|part\s*(?:#|no\.?))\s*[:#]?\s*[A-Za-z0-9-]{3,}/gi, "")
    .replace(/\b(?:exclusively|only|available exclusively|available only|sold|ships|shipped|fulfilled|brought to you)\s+(?:at|by|from)\s+[^.\n]{1,60}/gi, "")
    .replace(/\b(?:macy'?s|sephora|bj'?s wholesale club|bj'?s|costco wholesale|costco|christiana(?:\s+mall)?|newark|finish\s*line)\b/gi, "")
    .replace(/\b(?:19702|19720|19805)\b/g, "")
    .replace(/ფილიალ\S*/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim()
}

/** Strip store codes and promo lines from any retailer page. */
export function cleanProductCopy(value) {
  const source = stripTags(value).replace(/\r/g, "")
  const seen = new Set()
  const lines = []
  for (const raw of source.split("\n")) {
    const line = tidyCopyLine(raw)
    if (line.length < 2) continue
    if (COPY_STOP.test(line)) continue
    if (/^(?:add to (?:bag|cart|list)|sign in|write a review|see more|read more|show more|quantity|qty|free (?:shipping|delivery|pickup)|in[- ]store pickup|pick up today|ships? free|sponsored|customers also|you may also|limited[- ]time(?: special)?|skip to content)$/i.test(line)) continue
    if (/^\$[\d,.]+$/.test(line)) continue
    const key = line.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    lines.push(line)
  }
  let text = stripServiceCopy(lines.join("\n"))
  if (text.length < 12) return ""
  if (text.length <= PRODUCT_COPY_LIMIT) return text
  const cut = text.lastIndexOf("\n", PRODUCT_COPY_LIMIT)
  return (cut > 800 ? text.slice(0, cut) : text.slice(0, PRODUCT_COPY_LIMIT)).trim()
}

function extractProductCopy() {
  const heading = /^(?:product details?|product description|description|about(?: this)?(?: item| product)?|specifications?|specs|ingredients?|notes?|fragrance notes?|what it is|what else you need to know|how to (?:use|apply)|suggested usage|directions|care(?: instructions)?|materials?(?: (?:&|and) care)?|fabric(?: (?:&|and) care)?|composition|concentration|size (?:&|and) fit|features|details|highlights|what'?s included|key (?:ingredients|notes|benefits)|benefits|formulation)$/i
  const stop = /^(?:shipping(?: (?:&|and) returns)?|delivery|returns?|reviews?|ratings?|questions|q\s*&\s*a|customers also(?: viewed| bought)?|you may also(?: like)?|recommended|recently viewed|similar products|complete the look|frequently bought|related products|from the brand|write a review|customer reviews)$/i
  const blockText = (root) => {
    if (!root) return ""
    const clone = root.cloneNode(true)
    for (const el of clone.querySelectorAll("script, style, noscript, svg, button, form")) el.remove()
    for (const br of clone.querySelectorAll("br")) br.replaceWith("\n")
    for (const el of clone.querySelectorAll("li, p, tr, h2, h3, h4, dt, dd")) el.prepend("\n")
    return (clone.textContent || "").replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim()
  }
  const pieces = []
  const push = (text) => {
    const clean = String(text || "").replace(/\s+\n/g, "\n").trim()
    if (clean.length < 12) return
    const folded = clean.toLowerCase()
    if (pieces.some((item) => item.toLowerCase().includes(folded) || folded.includes(item.toLowerCase()))) {
      const longer = pieces.findIndex((item) => folded.includes(item.toLowerCase()) && folded.length > item.length)
      if (longer >= 0) pieces[longer] = clean.slice(0, 1800)
      return
    }
    pieces.push(clean.slice(0, 1800))
  }
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const parsed = JSON.parse(script.textContent || "")
      const walk = (node) => {
        if (!node || typeof node !== "object") return
        if (Array.isArray(node)) {
          node.forEach(walk)
          return
        }
        const type = node["@type"]
        const types = Array.isArray(type) ? type : [type]
        if (types.some((item) => /product/i.test(String(item || "")))) {
          if (typeof node.description === "string") push(node.description)
          if (typeof node.material === "string") push(`Material: ${node.material}`)
          if (typeof node.color === "string") push(`Color: ${node.color}`)
          for (const prop of node.additionalProperty || []) {
            if (prop?.name && prop?.value) push(`${prop.name}: ${prop.value}`)
          }
        }
        if (node["@graph"]) walk(node["@graph"])
      }
      walk(parsed)
    } catch {
      /* product json is optional */
    }
  }
  const described = document.querySelector("[itemprop='description']")
  if (described) push(blockText(described))
  for (const el of document.querySelectorAll("[id*='product-detail' i], [id*='productDetail'], [data-auto*='product-detail' i], [data-testid*='product-detail' i], [data-testid*='description' i]")) {
    push(blockText(el))
  }
  const headings = [...document.querySelectorAll("h2, h3, h4, summary, button, [role='heading'], [role='tab']")]
  for (const el of headings) {
    const label = (el.textContent || "").replace(/\s+/g, " ").trim()
    if (!label || label.length > 70 || stop.test(label) || !heading.test(label)) continue
    const controlled = el.getAttribute("aria-controls")
    const panel = controlled ? document.getElementById(controlled) : null
    let chunk = panel ? blockText(panel) : ""
    if (!chunk) {
      const bits = []
      let node = el.nextElementSibling
      let guard = 0
      while (node && guard < 8) {
        guard += 1
        const first = (node.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80)
        if (heading.test(first) || stop.test(first) || /^H[1-4]$/.test(node.tagName)) break
        const text = blockText(node)
        if (text) bits.push(text)
        if (bits.join("\n").length > 1800) break
        node = node.nextElementSibling
      }
      chunk = bits.join("\n")
    }
    if (!chunk) {
      const box = el.closest("section, li, details")
      const text = blockText(box)
      if (text.length > 20 && text.length < 2000) chunk = text
    }
    if (chunk) push(`${label}\n${chunk}`)
  }
  if (pieces.length === 0) {
    const meta = document.querySelector('meta[property="og:description"], meta[name="description"]')?.getAttribute("content") || ""
    push(meta)
  }
  return pieces.join("\n\n").slice(0, 12000)
}

function cleanLabel(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max)
}

function listedColor(value) {
  const name = cleanLabel(value, 80)
  if (!name || /^(no\s*colou?r|none|n\/a|not\s+applicable)$/i.test(name)) return ""
  return name
}

function listedSize(value) {
  const name = cleanLabel(value, 40)
  if (!name || /^(no\s*size|one\s*size|os)$/i.test(name)) return ""
  return name
}

/** Every color × size (or volume) the store page listed. Pickup sets qty. */
export function variantMatrix(rows, { requirePickup = true } = {}) {
  const merged = new Map()
  for (const row of Array.isArray(rows) ? rows : []) {
    const color = listedColor(row?.color)
    const size = listedSize(row?.size)
    const key = `${color.toLowerCase()}\u0000${size.toLowerCase()}`
    const images = []
    for (const url of Array.isArray(row?.images) ? row.images : []) {
      if (typeof url === "string" && /^https?:\/\//i.test(url) && !videoThumbnail(url) && !images.includes(url)) images.push(url)
    }
    const pickup = row?.pickup === true
    const current = merged.get(key)
    if (!current) {
      merged.set(key, { color, size, pickup, images })
      continue
    }
    current.pickup = current.pickup || pickup
    for (const url of images) if (!current.images.includes(url)) current.images.push(url)
  }
  if (merged.size === 0) return null
  const inStock = [...merged.values()].some((row) => row.pickup)
  if (requirePickup && !inStock) return null
  const groups = new Map()
  for (const row of merged.values()) {
    const key = row.color.toLowerCase()
    if (!groups.has(key)) {
      const name = row.color
      groups.set(key, { name, hex: colorHex(name), imageUrls: [], sizes: [] })
    }
    const group = groups.get(key)
    for (const url of row.images) if (!group.imageUrls.includes(url)) group.imageUrls.push(url)
    const label = row.size
    if (!label) {
      if (group.sizes.length === 0) group.sizes.push({ label: "", qty: row.pickup ? 1 : 0 })
      else if (!group.sizes.some((item) => item.label) && row.pickup) group.sizes[0].qty = 1
      continue
    }
    group.sizes = group.sizes.filter((item) => item.label)
    const size = group.sizes.find((item) => item.label.toLowerCase() === label.toLowerCase())
    if (!size) group.sizes.push({ label, qty: row.pickup ? 1 : 0 })
    else if (row.pickup) size.qty = 1
  }
  return { inStock, colors: [...groups.values()] }
}

/** Colors and sizes listed on the page, crossed with one pickup answer when the store has no per-sku map. */
export function rowsFromChoices(colors, sizes, images, pickup) {
  const colorNames = [...new Set((colors || []).map((name) => listedColor(name)).filter(Boolean))]
  const sizeNames = [...new Set((sizes || []).map((name) => listedSize(name)).filter(Boolean))]
  const photos = (Array.isArray(images) ? images : []).filter((url) => typeof url === "string" && !videoThumbnail(url))
  if (colorNames.length && sizeNames.length) {
    return colorNames.flatMap((color) => sizeNames.map((size) => ({ color, size, pickup: pickup === true, images: photos })))
  }
  if (colorNames.length) return colorNames.map((color) => ({ color, size: "", pickup: pickup === true, images: photos }))
  if (sizeNames.length) return sizeNames.map((size) => ({ color: "", size, pickup: pickup === true, images: photos }))
  return [{ color: "", size: "", pickup: pickup === true, images: photos }]
}

const PICKUP_READY = /\b(?:in-warehouse|in warehouse|in-store|in store|store pickup|free pickup|pick[\s-]?up today|in stock|available)\b/i
const PICKUP_BLOCKED = /out of stock|unavailable|not available|sold out/i

/** Pickup is true only when a Delaware marker sits next to a shared ready phrase. */
export function storePickup(text, markers) {
  const lower = String(text || "").toLowerCase()
  const needles = (Array.isArray(markers) ? markers : []).map((marker) => String(marker || "").toLowerCase()).filter(Boolean)
  if (!needles.length) return null
  let available = false
  let unavailable = false
  let found = false
  for (const marker of needles) {
    let from = 0
    let hits = 0
    while (from < lower.length && hits < 6) {
      const at = lower.indexOf(marker, from)
      if (at < 0) break
      found = true
      hits += 1
      const slice = lower.slice(Math.max(0, at - 180), at + 220)
      if (PICKUP_BLOCKED.test(slice)) unavailable = true
      else if (PICKUP_READY.test(slice)) available = true
      from = at + marker.length
    }
  }
  if (!found) return null
  if (available && !unavailable) return true
  if (unavailable && !available) return false
  return null
}

const DELAWARE_PICKUP = {
  macys: {
    choice: /christiana/i,
    ready: /christiana/i,
    cookies: [
      { name: "shippingCountry", value: "US", domain: ".macys.com", path: "/" },
      { name: "currency", value: "USD", domain: ".macys.com", path: "/" },
    ],
    storage: {
      bopsStore: JSON.stringify({ locationNumber: "74", zipCode: "19702", name: "Macy's Christiana", city: "Newark", state: "DE" }),
    },
  },
  sephora: {
    choice: /christiana/i,
    ready: /christiana/i,
    cookies: [],
    storage: {},
  },
  bjs: {
    choice: /new castle|wilmington|newport/i,
    ready: /new castle|wilmington|newport|19720|19805/i,
    cookies: [],
    storage: {},
  },
  costco: {
    choice: /newark/i,
    ready: /newark|19702|warehouse\s*246/i,
    cookies: [],
    storage: {},
  },
}

export function paintMatrix(product, matrix) {
  if (!matrix) {
    for (const color of product.colors || []) {
      for (const size of color.sizes || []) size.qty = 0
    }
    for (const option of product.options || []) option.qty = 0
    product.inStock = false
    return product
  }
  const previous = new Map((product.colors || []).map((color) => [String(color.name || "").toLowerCase(), color.images || []]))
  const shared = [...previous.values()].flat().concat(...(product.options || []).map((option) => option.images || []))
  product.colors = matrix.colors.map((color) => {
    const own = Array.isArray(color.images) && color.images.length ? color.images : previous.get(color.name.toLowerCase()) || []
    const images = own.length ? own : shared
    return {
      name: color.name,
      hex: color.hex,
      images: images.slice(),
      mainImage: 0,
      sizes: color.sizes.map((size) => ({ label: size.label, qty: size.qty > 0 ? 1 : 0 })),
    }
  })
  product.options = []
  product.inStock = matrix.inStock === true
  return product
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

function faceProbability(face) {
  const probability = face?.probability
  const value = Array.isArray(probability) ? probability[0] : probability
  return typeof value === "number" ? value : 0
}

function rgbFromJpeg(bytes) {
  return import("jpeg-js").then((jpeg) => {
    const decoded = jpeg.default.decode(bytes, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 256 })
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
    return { width, height, rgb }
  })
}

const LIMITED_COUPON = /clip\s+coupon|digital\s+coupon|member\s+coupon|with\s+coupon|one-?time\s+use|\blimit\s+[12]\b/i
const AUTO_DEAL = /instant\s+savings|\bsale\b|clearance/i

function moneyTokens(text) {
  const body = String(text || "")
  const lines = body.split(/\n/)
  const tokens = []
  for (const match of body.matchAll(/\$\s*([0-9]{1,4}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/g)) {
    const value = Math.round(Number(match[1].replace(/,/g, "")) * 100) / 100
    if (!Number.isFinite(value) || value <= 0 || value >= 5000) continue
    let cursor = 0
    let lineIndex = 0
    for (let i = 0; i < lines.length; i += 1) {
      const end = cursor + lines[i].length
      if (match.index <= end) {
        lineIndex = i
        break
      }
      cursor = end + 1
    }
    const line = lines[lineIndex] || ""
    const at = match.index - cursor
    const prevDollar = line.lastIndexOf("$", Math.max(0, at - 1))
    const nextDollar = line.indexOf("$", at + match[0].length)
    const before = line.slice(prevDollar >= 0 ? prevDollar + 1 : 0, at)
    const after = nextDollar >= 0 ? "" : line.slice(at + match[0].length, at + match[0].length + 40)
    const prev = lines[lineIndex - 1] || ""
    const next = lines[lineIndex + 1] || ""
    const window = `${/\$/.test(prev) ? "" : prev}\n${before}${match[0]}${after}\n${/\$/.test(next) ? "" : next}`
    const limited = LIMITED_COUPON.test(window)
    tokens.push({ value, limited, auto: AUTO_DEAL.test(window) && !limited })
  }
  return tokens
}

/** Keep the price a later customer can actually get. Limited coupons are ignored. */
export function standardPrice(text, current, previous = null) {
  const cost = Number(current)
  const compare = Number(previous)
  const base = {
    current: Number.isFinite(cost) && cost > 0 ? Math.round(cost * 100) / 100 : null,
    previous: Number.isFinite(compare) && compare > cost ? Math.round(compare * 100) / 100 : null,
  }
  const body = String(text || "")
  if (!base.current || !LIMITED_COUPON.test(body)) return base
  const tokens = moneyTokens(body)
  const open = tokens.filter((token) => !token.limited)
  const limitedValues = new Set(tokens.filter((token) => token.limited).map((token) => token.value))
  const couponOnly = limitedValues.has(base.current) && !open.some((token) => token.value === base.current)
  if (!couponOnly) return base
  const autos = open.filter((token) => token.auto)
  const regulars = open.filter((token) => !token.auto)
  const next = autos[0]?.value || regulars[0]?.value || open[0]?.value || null
  if (!next) {
    const high = tokens.reduce((max, token) => Math.max(max, token.value), 0)
    return { current: high || base.current, previous: null }
  }
  const higher = [...regulars, ...open].find((token) => token.value > next)?.value || null
  return { current: next, previous: higher }
}

export function priceOf(cost, compareCost) {
  const storePrice = Math.round(cost * 100) / 100
  const compare =
    compareCost !== null && compareCost > cost ? Math.round(compareCost * 100) / 100 : null
  return {
    storePrice,
    sellingPrice: storePrice,
    costUsd: storePrice,
    priceUsd: storePrice,
    compareAtUsd: compare !== null && compare > storePrice ? compare : null,
  }
}

export async function withRetry(work, attempts = 4) {
  let last
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let timer
    try {
      return await new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), 30_000)
        work().then(resolve, reject)
      })
    } catch (error) {
      if (error instanceof Error && (error.message === BLOCK_MESSAGE || scanMessage(error.message))) throw error
      last = error
      if (attempt === attempts - 1) break
      await wait(1500 + Math.floor(Math.random() * 1500))
    } finally {
      clearTimeout(timer)
    }
  }
  throw last
}

async function readPageBytes(page, imageUrl, encode) {
  return page.evaluate(
    async ({ imageUrl, encode }) => {
      const response = await fetch(imageUrl, { credentials: "include", signal: AbortSignal.timeout(25_000) })
      if (!response.ok) return { status: response.status, b64: "" }
      const blob = await response.blob()
      let bytes
      if (encode) {
        const bitmap = await createImageBitmap(blob)
        const canvas = document.createElement("canvas")
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        const context = canvas.getContext("2d")
        if (!context) return { status: 200, b64: "" }
        context.drawImage(bitmap, 0, 0)
        const webp = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.82))
        bitmap.close?.()
        if (!webp) return { status: 200, b64: "" }
        bytes = new Uint8Array(await webp.arrayBuffer())
      } else {
        bytes = new Uint8Array(await blob.arrayBuffer())
      }
      let binary = ""
      for (let index = 0; index < bytes.length; index += 8192) {
        binary += String.fromCharCode.apply(null, bytes.subarray(index, index + 8192))
      }
      return { status: 200, b64: btoa(binary) }
    },
    { imageUrl, encode },
  )
}

export class BaseScannerEngine {
  constructor({ store, homeUrl, geolocation = null, permissions = null, pace = null }) {
    this.store = store
    this.homeUrl = homeUrl
    this.geolocation = geolocation
    this.permissions = permissions
    this.pace = normalizePace(pace)
    this.browser = null
    this.context = null
    this.page = null
    this.products = 0
    this.halted = false
    this.retainPhotos = false
    this.refreshMode = false
    this.linkUrl = ""
    this.priorityCache = null
    this.pageAlias = null
    this.contextListeners = []
    this.checkpointPath = path.join(dataDirectory, "scanner-checkpoints", `${store}.json`)
  }

  ensureRunning() {
    if (this.halted) throw new Error(this.blockMessage || BLOCK_MESSAGE)
  }

  async pageUrl() {
    if (!this.page) return ""
    try {
      return this.page.url() || ""
    } catch {
      return ""
    }
  }

  productCopy(value) {
    return cleanProductCopy(value)
  }

  async readProductCopy(page) {
    if (!page) return ""
    await page.evaluate(() => {
      const wanted = /^(?:product details?|product description|description|specifications?|specs|ingredients?|materials?(?: (?:&|and) care)?|size (?:&|and) fit|how to (?:use|apply)|fragrance notes?|what it is|suggested usage|features|highlights)$/i
      for (const el of document.querySelectorAll("button, summary")) {
        const label = (el.textContent || "").replace(/\s+/g, " ").trim()
        if (!wanted.test(label) || label.length > 70) continue
        if (el.tagName === "SUMMARY") {
          const details = el.parentElement
          if (details && details.tagName === "DETAILS" && !details.open) details.open = true
          continue
        }
        if (el.getAttribute("aria-expanded") === "false") el.click()
      }
    }).catch(() => {})
    await page.waitForTimeout(400).catch(() => {})
    const raw = await page.evaluate(extractProductCopy).catch(() => "")
    return cleanProductCopy(raw)
  }

  async pageBlocked() {
    if (!this.page) return false
    const title = await this.page.title().catch(() => "")
    const text = await this.page.evaluate(() => (document.body?.innerText || "").slice(0, 5000)).catch(() => "")
    return BLOCK_RE.test(`${title}\n${text}`)
  }

  async registerBlock(detail = {}) {
    if (this.halted) throw new Error(this.blockMessage || BLOCK_MESSAGE)
    const url = detail.url || (await this.pageUrl())
    const status = Number(detail.status) || 0
    const why = detail.why || "block"
    const message = failureMessage({ status, url, why })
    this.blockMessage = message
    this.halted = true
    console.error(message)
    await mkdir(dataDirectory, { recursive: true }).catch(() => {})
    await appendFile(
      path.join(dataDirectory, "scanner-block.log"),
      `${new Date().toISOString()} ${this.store} ${message}\n`,
    ).catch(() => {})
    const current = await this.readCheckpoint()
    const rest = current && typeof current === "object" ? { ...current } : {}
    delete rest.store
    await this.writeCheckpoint({
      ...rest,
      halted: true,
      stoppedAt: new Date().toISOString(),
      reason: message,
      status,
      url,
    }).catch(() => {})
    throw new Error(message)
  }

  async noteAccess(status, url = "") {
    this.ensureRunning()
    if (status === 404) throw new Error(failureMessage({ status: 404, url, why: "404" }))
    if (status === 403 || status === 429) await this.registerBlock({ status, url: url || (await this.pageUrl()), why: "http" })
  }

  async readNavigation(response) {
    let current = response
    let url = await this.pageUrl()
    let forceStatus = 0
    for (let attempt = 0; attempt <= BLOCK_ROTATIONS; attempt += 1) {
      await this.notePage()
      const seen = await this.pageUrl()
      if (seen.startsWith("https://")) url = seen
      const status = forceStatus || (typeof current?.status === "function" ? current.status() : 0)
      forceStatus = 0
      if (status === 404 || /\/error\/404(?:$|[/?#])/i.test(url)) {
        throw new Error(failureMessage({ status: 404, url, why: "404" }))
      }
      if (status === 429) await this.registerBlock({ status, url, why: "http" })
      if (status === 403) {
        if (attempt >= BLOCK_ROTATIONS) await this.registerBlock({ status, url, why: "http" })
        console.error(`HTTP ${status} — ახალი Bright Data სესია ${attempt + 1}/${BLOCK_ROTATIONS}`)
        try {
          current = await this.replaceSession(url.startsWith("https://") ? url : this.homeUrl)
        } catch (error) {
          if (attempt >= BLOCK_ROTATIONS - 1) throw error
          forceStatus = status
          current = null
        }
        continue
      }
      if (!this.refreshMode) await this.humanize()
      if (await this.pageBlocked()) await this.registerBlock({ status, url, why: "captcha" })
      return
    }
  }

  async loadLists() {
    if (this.priorityCache) return
    try {
      const parsed = JSON.parse(await readFile(configFile, "utf8"))
      this.priorityCache = brandNames(parsed?.priorityBrands)
    } catch {
      this.priorityCache = []
    }
  }

  async isPriority(product) {
    if (product?.isPriority === true) return true
    await this.loadLists()
    return matchesBrand(product?.brand, this.priorityCache)
  }

  refreshDue(product, priority) {
    const stamp = Date.parse(product?.lastCheckedAt || product?.checkedAt || product?.createdAt || "")
    if (!Number.isFinite(stamp)) return true
    return Date.now() - stamp >= (priority ? PRIORITY_MS : STANDARD_MS)
  }

  stamp(product, priority) {
    const now = new Date().toISOString()
    product.lastCheckedAt = now
    product.checkedAt = now
    if (priority) product.isPriority = true
    return product
  }

  beginRefresh() {
    this.retainPhotos = true
    this.refreshMode = true
  }

  /** A pasted product link is one item. Catalog walks stay closed for that run. */
  bindLink(url) {
    const value = typeof url === "string" ? url.trim() : ""
    this.linkUrl = value.startsWith("https://") ? value : ""
    return this.linkUrl
  }

  singleStep() {
    return Boolean(this.linkUrl)
  }

  /** Empty when the link is new. The message when that link or product id is already saved. */
  async alreadyOnSite(url = this.linkUrl) {
    const link = typeof url === "string" && url.startsWith("https://") ? url : ""
    const wanted = identityKeys(link)
    if (wanted.size === 0) return ""
    let products = []
    try {
      const parsed = JSON.parse(await readFile(path.join(dataDirectory, "products.json"), "utf8"))
      products = Array.isArray(parsed) ? parsed : []
    } catch {
      return ""
    }
    const found = products.some((product) => {
      const have = catalogKeys(product)
      for (const key of wanted) if (have.has(key)) return true
      return false
    })
    return found ? ALREADY_ON_SITE : ""
  }

  linkedTargets(products, prefix, same) {
    const rows = (Array.isArray(products) ? products : []).filter((product) => String(product?.source || "").startsWith(prefix))
    if (!this.linkUrl) return rows
    if (typeof same !== "function") return []
    const hit = rows.find((product) => same(product) === true)
    return hit ? [hit] : []
  }

  async installTrafficFilter(page) {
    const gate = (route) => {
      const request = route.request()
      const type = request.resourceType()
      if (videoRequest(request.url(), type, request.headers()) || adRequest(request.url()) || type === "image" || type === "media" || type === "font") {
        route.abort().catch(() => {})
        return
      }
      route.continue().catch(() => {})
    }
    if (this.context) await this.context.route("**/*", gate).catch(() => {})
    if (page) await page.route("**/*", gate).catch(() => {})
  }

  async bumpUsage(field) {
    const day = new Date().toISOString().slice(0, 10)
    let usage = {}
    try {
      const parsed = JSON.parse(await readFile(usageFile, "utf8"))
      usage = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}
    } catch {
      usage = {}
    }
    const row = usage[day] && typeof usage[day] === "object" ? usage[day] : { sessions: 0, pages: 0 }
    row.sessions = Number(row.sessions) || 0
    row.pages = Number(row.pages) || 0
    row[field] += 1
    usage[day] = row
    await mkdir(dataDirectory, { recursive: true })
    await writeFile(usageFile, `${JSON.stringify(usage)}\n`)
  }

  async noteSession() {
    await this.bumpUsage("sessions").catch(() => {})
  }

  async notePage() {
    await this.bumpUsage("pages").catch(() => {})
  }

  async open({ home = true } = {}) {
    this.ensureRunning()
    const taken = await this.alreadyOnSite()
    if (taken) throw new Error(taken)
    if (this.page) return this.pageAlias || this.page
    await this.connectBrowser()
    if (!home) return this.pageAlias || this.page
    const target = this.linkUrl || this.homeUrl
    let last = null
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await this.page.goto(target, { waitUntil: "domcontentloaded", timeout: 60_000 })
        await this.readNavigation(response)
        return this.pageAlias || this.page
      } catch (error) {
        last = error
        const message = error instanceof Error ? `${error.name} ${error.message}` : String(error || "")
        if (!/timeout/i.test(message) || attempt >= 1) throw error
        await this.closeBrowser()
        await this.connectBrowser()
      }
    }
    throw last
  }

  async connectBrowser() {
    this.ensureRunning()
    const endpoint = await browserEndpoint()
    if (!endpoint.startsWith("wss://")) throw new Error("bright-data")
    const { chromium } = await import("playwright")
    const connecting = chromium.connectOverCDP(freshBrowserEndpoint(endpoint))
    try {
      this.browser = await withTimeout(connecting, 20_000, "bright-data")
    } catch {
      connecting.then((browser) => browser.close().catch(() => {})).catch(() => {})
      throw new Error("bright-data")
    }
    let context = this.browser.contexts()[0]
    if (!context) {
      try {
        context = await this.browser.newContext()
      } catch {
        throw new Error("bright-data")
      }
    }
    this.context = context
    const origin = new URL(this.homeUrl).origin
    if (this.geolocation) {
      await withTimeout(this.context.setGeolocation(this.geolocation), 4_000, "geo").catch(() => {})
    }
    for (const permission of this.permissions || []) {
      await withTimeout(this.context.grantPermissions([permission], { origin }), 4_000, "permission").catch(() => {})
    }
    await this.restoreStoreMemory()
    const page = await this.context.newPage()
    await this.installTrafficFilter(page)
    await page.setViewportSize({ width: 1366, height: 900 }).catch(() => {})
    page.setDefaultTimeout(30_000)
    page.setDefaultNavigationTimeout(45_000)
    this.holdPage(page)
    await this.noteSession()
  }

  async replaceSession(url) {
    this.ensureRunning()
    const target = typeof url === "string" && url.startsWith("https://") ? url : this.homeUrl
    await this.closeBrowser()
    await wait(400 + Math.floor(Math.random() * 500))
    await this.connectBrowser()
    return this.page.goto(target, { waitUntil: "domcontentloaded", timeout: 45_000 })
  }

  holdPage(page) {
    this.page = page
    const first = !this.pageAlias
    if (first) this.pageAlias = page
    this.armEvaluate(this.pageAlias)
    if (this.context) {
      this.aliasPages(this.context)
      this.trackContext(this.context)
      if (!first) this.replayContext(this.context)
    }
    if (!first) {
      this.relay(this.pageAlias, page)
      this.copyControls(this.pageAlias, page)
      this.bridgeEmit(page, this.pageAlias)
    }
  }

  armEvaluate(alias) {
    if (!alias || alias.__scanEval) return
    alias.__scanEval = true
    const proto = Object.getPrototypeOf(alias).evaluate
    const engine = this
    alias.evaluate = async function (fn, arg) {
      let last
      let url = ""
      for (let attempt = 0; attempt <= BLOCK_ROTATIONS; attempt += 1) {
        last = await proto.call(engine.page, fn, arg)
        const status = last && typeof last === "object" && !Array.isArray(last) ? Number(last.status) || 0 : 0
        if (status === 429) await engine.registerBlock({ status, url, why: "http" })
        if (status !== 403) return last
        const seen = await engine.pageUrl()
        if (seen.startsWith("https://")) url = seen
        if (attempt >= BLOCK_ROTATIONS) await engine.registerBlock({ status, url, why: "http" })
        console.error(`HTTP ${status} — ახალი Bright Data სესია ${attempt + 1}/${BLOCK_ROTATIONS}`)
        try {
          await engine.replaceSession(url.startsWith("https://") ? url : engine.homeUrl)
        } catch (error) {
          if (attempt >= BLOCK_ROTATIONS - 1) throw error
        }
      }
      return last
    }
  }

  relay(alias, live) {
    const skip = new Set([
      "constructor",
      "evaluate",
      "on",
      "once",
      "off",
      "addListener",
      "removeListener",
      "prependListener",
      "prependOnceListener",
      "emit",
      "listeners",
      "listenerCount",
      "rawListeners",
      "eventNames",
      "setMaxListeners",
      "getMaxListeners",
      "removeAllListeners",
    ])
    const seen = new Set()
    const engine = this
    let proto = Object.getPrototypeOf(live)
    while (proto && proto !== Object.prototype) {
      for (const key of Object.getOwnPropertyNames(proto)) {
        if (seen.has(key) || skip.has(key) || key.startsWith("_")) continue
        seen.add(key)
        const desc = Object.getOwnPropertyDescriptor(proto, key)
        if (!desc || typeof desc.value !== "function") continue
        const method = desc.value
        Object.defineProperty(alias, key, {
          configurable: true,
          writable: true,
          value: (...args) => method.apply(engine.page, args),
        })
      }
      proto = Object.getPrototypeOf(proto)
    }
  }

  copyControls(alias, live) {
    alias.mouse = live.mouse
    alias.keyboard = live.keyboard
    alias.touchscreen = live.touchscreen
    alias.clock = live.clock
    alias.localStorage = live.localStorage
    alias.sessionStorage = live.sessionStorage
    alias.coverage = live.coverage
    alias.screencast = live.screencast
    if (live.webmcp) alias.webmcp = live.webmcp
  }

  aliasPages(context) {
    if (!context || context.__pagesAliased) return
    const original = context.pages.bind(context)
    const engine = this
    context.pages = () => original().map((item) => (item === engine.page ? engine.pageAlias : item))
    context.__pagesAliased = true
  }

  trackContext(context) {
    if (!context || context.__tracked) return
    context.__tracked = true
    const on = context.on.bind(context)
    const once = context.once.bind(context)
    context.__nativeOn = on
    context.__nativeOnce = once
    const engine = this
    context.on = (event, handler) => {
      engine.contextListeners.push({ event, handler, once: false })
      return on(event, handler)
    }
    context.once = (event, handler) => {
      engine.contextListeners.push({ event, handler, once: true })
      return once(event, handler)
    }
  }

  replayContext(context) {
    if (!context) return
    const on = context.__nativeOn
    const once = context.__nativeOnce
    if (typeof on !== "function" || typeof once !== "function") return
    for (const item of this.contextListeners) {
      if (item.once) once(item.event, item.handler)
      else on(item.event, item.handler)
    }
  }

  bridgeEmit(live, alias) {
    if (!live || live === alias || live.__bridged) return
    live.__bridged = true
    const emit = live.emit.bind(live)
    live.emit = (event, ...args) => {
      const result = emit(event, ...args)
      if (event === "close" || event === "crash") return result
      try {
        alias.emit(event, ...args)
      } catch {
        /* the live page still owns the event */
      }
      return result
    }
  }

  async closeBrowser() {
    const browser = this.browser
    this.browser = null
    this.context = null
    this.page = null
    if (!browser) return
    await withTimeout(browser.close().catch(() => {}), 8_000, "close").catch(() => {})
  }

  async close() {
    await this.closeBrowser()
    this.pageAlias = null
    this.contextListeners = []
  }

  async pauseFor(min, max) {
    const ms = between(min, max)
    if (ms <= 0) return
    if (this.page) await this.page.waitForTimeout(ms).catch(() => wait(ms))
    else await wait(ms)
  }

  async humanPause() {
    await this.pauseFor(this.pace.pauseMin, this.pace.pauseMax)
  }

  async photoPause() {
    await this.pauseFor(this.pace.photoPauseMin, this.pace.photoPauseMax)
  }

  async humanize() {
    if (!this.page) return
    const page = this.page
    await page.mouse.move(180 + Math.random() * 700, 140 + Math.random() * 360, { steps: 12 }).catch(() => {})
    await page.mouse.wheel(0, 220 + Math.random() * 380).catch(() => {})
    await wait(350 + Math.floor(Math.random() * 500))
    await page.mouse.move(260 + Math.random() * 500, 180 + Math.random() * 280, { steps: 8 }).catch(() => {})
    await page.mouse.wheel(0, -60 - Math.random() * 80).catch(() => {})
  }

  async reload() {
    this.ensureRunning()
    if (!this.page) return
    const response = await this.page.goto(this.homeUrl, { waitUntil: "domcontentloaded", timeout: 30_000 })
    await this.readNavigation(response)
  }

  async noteProduct() {
    this.ensureRunning()
    this.products += 1
    await this.humanPause()
    await this.humanize()
    if (this.page && (await this.pageBlocked())) await this.registerBlock()
    if (this.products % 20 === 0) await this.reload()
  }

  async readCheckpoint() {
    try {
      return JSON.parse(await readFile(this.checkpointPath, "utf8"))
    } catch {
      return null
    }
  }

  async writeCheckpoint(value) {
    await mkdir(path.join(dataDirectory, "scanner-checkpoints"), { recursive: true })
    await writeFile(this.checkpointPath, `${JSON.stringify({ store: this.store, ...value })}\n`)
  }

  async pull(url, encode) {
    this.ensureRunning()
    await this.open()
    try {
      const payload = await withRetry(() => readPageBytes(this.pageAlias || this.page, url, encode), 1)
      if (payload?.b64) return Buffer.from(payload.b64, "base64")
      if (payload?.status === 403 || payload?.status === 429) await this.registerBlock()
    } catch (error) {
      if (error instanceof Error && (this.halted || error.message === BLOCK_MESSAGE)) throw error
    }
    return this.pullFromChrome(url, encode)
  }

  async pullFromChrome(url, encode) {
    this.ensureRunning()
    const path = String(url || "").split("?")[0]
    if (!path.startsWith("https://")) return null
    const responsePromise = this.page.waitForResponse((response) => {
      return response.status() === 200 && response.url().split("?")[0] === path
    }, { timeout: 15_000 }).catch(() => null)
    await this.page.evaluate((imageUrl) => {
      const img = new Image()
      img.decoding = "async"
      img.src = imageUrl
    }, url).catch(() => {})
    const response = await responsePromise
    if (!response) return null
    const raw = Buffer.from(await response.body().catch(() => Buffer.alloc(0)))
    if (raw.length < 1000) return null
    if (!encode || isWebp(raw)) return raw
    return this.encodeWebp(raw)
  }

  async rasterRgb(bytes) {
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    if (jpeg) return rgbFromJpeg(bytes)
    this.ensureRunning()
    await this.open()
    return this.page.evaluate(async (b64) => {
      const binary = atob(b64)
      const raw = new Uint8Array(binary.length)
      for (let index = 0; index < binary.length; index += 1) raw[index] = binary.charCodeAt(index)
      const bitmap = await createImageBitmap(new Blob([raw]))
      const maxWidth = 480
      const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext("2d", { willReadFrequently: true })
      if (!context) return null
      context.drawImage(bitmap, 0, 0, width, height)
      bitmap.close?.()
      const data = context.getImageData(0, 0, width, height).data
      const rgb = []
      for (let index = 0; index < data.length; index += 4) {
        rgb.push(data[index], data[index + 1], data[index + 2])
      }
      return { width, height, rgb }
    }, bytes.toString("base64"))
  }

  async showsPerson(bytes) {
    let image
    try {
      const model = await faceModelReady()
      const raster = await this.rasterRgb(bytes)
      if (!raster?.rgb || raster.width < 1 || raster.height < 1) return true
      image = tfApi.tensor3d(raster.rgb, [raster.height, raster.width, 3], "int32")
      const found = await model.estimateFaces(image, false)
      return found.some((face) => faceProbability(face) >= 0.75)
    } catch {
      return true
    } finally {
      image?.dispose?.()
    }
  }

  async downloadPhoto(url, { fresh = false, description = "" } = {}) {
    this.ensureRunning()
    if (photoTextBlocked(url, description) || videoThumbnail(url)) return { blocked: true }
    if (this.retainPhotos) {
      try {
        const cached = await readFile(cachePath(url))
        if (isWebp(cached) && cached.length >= 1000 && cached.length <= 400_000) {
          if (await this.showsPerson(cached)) return { blocked: true }
          return { bytes: cached, ext: "webp" }
        }
      } catch {
        // Refresh keeps the photos already on disk.
      }
      return null
    }
    if (!fresh) {
      try {
        const cached = await readFile(cachePath(url))
        if (isWebp(cached) && cached.length >= 1000 && cached.length <= 400_000) {
          if (await this.showsPerson(cached)) return { blocked: true }
          return { bytes: cached, ext: "webp" }
        }
      } catch {
        // This photo is not cached yet.
      }
    }
    await this.photoPause()
    const bytes = await this.pull(url, true)
    if (!bytes || !isWebp(bytes) || bytes.length < 1000 || bytes.length > 400_000) return null
    if (await this.showsPerson(bytes)) return { blocked: true }
    await mkdir(cacheDirectory, { recursive: true })
    await writeFile(cachePath(url), bytes)
    return { bytes, ext: "webp" }
  }

  async fetchBytes(url, maxBytes = 1_500_000) {
    this.ensureRunning()
    if (this.retainPhotos) return null
    await this.photoPause()
    const bytes = await this.pull(url, false)
    if (!bytes || bytes.length < 1000 || bytes.length > maxBytes) return null
    return bytes
  }

  async encodeWebp(bytes) {
    if (isWebp(bytes)) return bytes
    this.ensureRunning()
    await this.open()
    const payload = await this.page.evaluate(async (b64) => {
      const binary = atob(b64)
      const raw = new Uint8Array(binary.length)
      for (let index = 0; index < binary.length; index += 1) raw[index] = binary.charCodeAt(index)
      const bitmap = await createImageBitmap(new Blob([raw]))
      const canvas = document.createElement("canvas")
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      canvas.getContext("2d").drawImage(bitmap, 0, 0)
      const webp = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.82))
      bitmap.close?.()
      if (!webp) return ""
      const out = new Uint8Array(await webp.arrayBuffer())
      let text = ""
      for (let index = 0; index < out.length; index += 8192) {
        text += String.fromCharCode.apply(null, out.subarray(index, index + 8192))
      }
      return btoa(text)
    }, bytes.toString("base64"))
    if (!payload) return null
    const webp = Buffer.from(payload, "base64")
    return isWebp(webp) ? webp : null
  }

  price(cost, compareCost) {
    return priceOf(cost, compareCost)
  }

  storeMemoryPath() {
    return path.join(dataDirectory, "scanner-sessions", `${this.store}.json`)
  }

  cookieForStore(cookie) {
    const domain = String(cookie?.domain || "").replace(/^\./, "").toLowerCase()
    const host = new URL(this.homeUrl).hostname.replace(/^www\./, "").toLowerCase()
    return Boolean(domain) && (domain === host || domain.endsWith(`.${host}`) || host.endsWith(`.${domain}`))
  }

  async readStoreMemory() {
    try {
      const parsed = JSON.parse(await readFile(this.storeMemoryPath(), "utf8"))
      const savedAt = Date.parse(parsed?.savedAt)
      if (!Number.isFinite(savedAt)) return null
      const now = Date.now()
      const cookies = (Array.isArray(parsed.cookies) ? parsed.cookies : []).filter((cookie) => {
        if (!cookie?.name || !this.cookieForStore(cookie)) return false
        if (cookie.expires > 0) return cookie.expires * 1000 > now
        return now - savedAt < STORE_MEMORY_MS
      })
      const localStorage = parsed.localStorage && typeof parsed.localStorage === "object" ? parsed.localStorage : {}
      const sessionStorage = parsed.sessionStorage && typeof parsed.sessionStorage === "object" ? parsed.sessionStorage : {}
      if (!cookies.length && now - savedAt >= STORE_MEMORY_MS) return null
      return { cookies, localStorage, sessionStorage }
    } catch {
      return null
    }
  }

  async restoreStoreMemory() {
    if (!this.context) return
    const saved = await this.readStoreMemory()
    if (!saved) return
    if (saved.cookies.length) await this.context.addCookies(saved.cookies).catch(() => {})
    await this.context.addInitScript((memory) => {
      try {
        for (const [key, value] of Object.entries(memory.localStorage || {})) localStorage.setItem(key, String(value))
      } catch {
        /* cookies can still select the branch */
      }
      try {
        for (const [key, value] of Object.entries(memory.sessionStorage || {})) sessionStorage.setItem(key, String(value))
      } catch {
        /* cookies can still select the branch */
      }
      for (const cookie of memory.cookies || []) {
        if (!cookie?.name || cookie.httpOnly) continue
        const parts = [`${cookie.name}=${cookie.value}`, `path=${cookie.path || "/"}`]
        if (cookie.domain) parts.push(`domain=${cookie.domain}`)
        if (cookie.secure) parts.push("secure")
        document.cookie = parts.join("; ")
      }
    }, saved).catch(() => {})
  }

  async rememberStore(page) {
    const target = page || this.page
    if (!target || !this.context) return
    const cookies = (await this.context.cookies().catch(() => [])).filter((cookie) => this.cookieForStore(cookie))
    const storage = await target.evaluate(() => {
      const take = (store) => {
        const out = {}
        try {
          for (let index = 0; index < store.length; index += 1) {
            const key = store.key(index) || ""
            if (!key || /mparticle|constructor|rokt|analytics|gtm|adobe|amplitude/i.test(key)) continue
            const value = store.getItem(key) || ""
            if (!value || value.length > 8000) continue
            out[key] = value
          }
        } catch {
          /* storage can be blocked */
        }
        return out
      }
      return { localStorage: take(localStorage), sessionStorage: take(sessionStorage) }
    }).catch(() => ({ localStorage: {}, sessionStorage: {} }))
    const file = this.storeMemoryPath()
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, `${JSON.stringify({ savedAt: new Date().toISOString(), cookies, ...storage })}\n`)
  }

  async ensureDelawareStore(page) {
    const target = page || this.page
    const spec = DELAWARE_PICKUP[this.store]
    if (!target || !spec) return false
    const origin = new URL(this.homeUrl).origin
    if (spec.cookies?.length && this.context) {
      await this.context.addCookies(spec.cookies.map((cookie) => ({ ...cookie, url: origin }))).catch(() => {})
    }
    await target.evaluate((storage) => {
      try {
        for (const [key, value] of Object.entries(storage || {})) localStorage.setItem(key, value)
      } catch {
        /* the store can still be chosen from the page */
      }
    }, spec.storage || {}).catch(() => {})
    const branch = `(?:${spec.choice.source})`
    const saveName = new RegExp(`set .{0,60}${branch}.{0,40}as my store`, "i")
    const selectedStore = async () => {
      const blob = await target.evaluate(() => {
        let stored = ""
        try { stored = localStorage.getItem("commonstorelocation") || "" } catch { /* the page can still show the branch */ }
        const radio = [...document.querySelectorAll("[role='radio']")].find((el) => /pick/i.test(el.innerText || ""))
        const button = [...document.querySelectorAll("button")].find((el) => /your store|select a store|change store/i.test(el.innerText || ""))
        return `${stored}\n${radio?.innerText || ""}\n${button?.innerText || ""}\n${button?.parentElement?.innerText || ""}`
      }).catch(() => "")
      return spec.ready.test(blob)
    }
    if (await selectedStore()) {
      await this.rememberStore(target)
      return true
    }
    const pickerOpen = async () => (await target.getByRole("button", { name: /as my store/i }).count().catch(() => 0)) > 0
      || (await target.locator('input[placeholder*="zip" i], input[placeholder*="address" i]').count().catch(() => 0)) > 0
    if (!(await pickerOpen())) {
      for (const pattern of [/your store/i, /select a store/i, /change store/i, /choose a store/i, /find a store/i, /select store/i]) {
        const button = target.getByRole("button", { name: pattern }).first()
        if (!(await button.count().catch(() => 0))) continue
        await button.click({ timeout: 4000 }).catch(() => {})
        await target.waitForTimeout(700).catch(() => {})
        if (await pickerOpen()) break
      }
    }
    const fields = target.locator("input")
    const fieldCount = await fields.count().catch(() => 0)
    for (let index = 0; index < fieldCount; index += 1) {
      const field = fields.nth(index)
      const meta = await field.evaluate((el) => `${el.getAttribute("placeholder") || ""} ${el.getAttribute("aria-label") || ""} ${el.getAttribute("name") || ""}`).catch(() => "")
      if (/shipping/i.test(meta) || !/zip|postal|city|store|address/i.test(meta)) continue
      await field.fill("19702").catch(() => {})
      await field.press("Enter").catch(() => {})
      await target.waitForTimeout(1500).catch(() => {})
      break
    }
    const save = target.getByRole("button", { name: saveName }).first()
    if (await save.count().catch(() => 0)) await save.click({ timeout: 5000 }).catch(() => {})
    await target.waitForTimeout(1500).catch(() => {})
    if (await selectedStore()) {
      await this.rememberStore(target)
      return true
    }
    await target.reload({ waitUntil: "domcontentloaded", timeout: 45_000 }).catch(() => {})
    await target.waitForTimeout(1200).catch(() => {})
    const ready = await selectedStore()
    if (ready) await this.rememberStore(target)
    return ready
  }

  async saveVariantPhotos(productId, matrix) {
    if (!matrix?.colors?.length) return null
    const folder = path.join(path.dirname(dataDirectory), "public", "uploads", "products", productId)
    await mkdir(folder, { recursive: true })
    const colors = []
    let shared = []
    for (let index = 0; index < matrix.colors.length; index += 1) {
      const color = matrix.colors[index]
      const images = []
      for (const url of color.imageUrls || []) {
        if (images.length >= 8) break
        if (photoTextBlocked(url, url)) continue
        const photo = await this.downloadPhoto(url, { description: url })
        if (photo?.blocked || !photo?.bytes) continue
        const filename = `${index}-${images.length}.webp`
        await writeFile(path.join(folder, filename), photo.bytes)
        images.push(`/uploads/products/${productId}/${filename}`)
      }
      if (images.length && shared.length === 0) shared = images
      colors.push({
        name: color.name,
        hex: color.hex,
        images,
        mainImage: 0,
        sizes: color.sizes.map((size) => ({ label: size.label, qty: size.qty > 0 ? 1 : 0 })),
      })
    }
    if (shared.length === 0) return null
    for (const color of colors) {
      if (color.images.length === 0) color.images = shared.slice()
    }
    return { inStock: matrix.inStock === true, colors }
  }
}
