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
  "sc-static.net",
]
const BLOCK_RE = /just a moment|attention required|verify you are human|access denied|pardon our interruption|you have been blocked|cf-browser-verification/i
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

const VIDEO_FILE = /\.(?:mp4|webm|m3u8|m4v|mov|ogv|m4s)(?:$|[?#])/i
const VIDEO_PLAYER = /googlevideo\.com|youtube\.com\/embed|player\.vimeo\.com|brightcove\.net|cloudflarestream\.com/i
const VIDEO_THUMB = /\/video(?:s|player)?\/|video[-_](?:thumb|poster|tile|preview)|i\.ytimg\.com|ytimg\.com\/vi\//i

export function videoRequest(url, type = "") {
  const value = String(url || "")
  if (type === "media") return true
  if (VIDEO_FILE.test(value) || VIDEO_PLAYER.test(value)) return true
  if (type === "document" || type === "stylesheet" || type === "script") return false
  return VIDEO_THUMB.test(value)
}

export function videoThumbnail(url) {
  const value = String(url || "")
  return VIDEO_FILE.test(value) || VIDEO_THUMB.test(value)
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

function cleanLabel(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max)
}

/** Every color × size (or volume) the store page listed. Pickup sets qty. */
export function variantMatrix(rows, { requirePickup = true } = {}) {
  const merged = new Map()
  for (const row of Array.isArray(rows) ? rows : []) {
    const color = cleanLabel(row?.color, 80)
    const size = cleanLabel(row?.size, 40)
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
      const name = row.color || "One"
      groups.set(key, { name, hex: colorHex(name), imageUrls: [], sizes: [] })
    }
    const group = groups.get(key)
    for (const url of row.images) if (!group.imageUrls.includes(url)) group.imageUrls.push(url)
    const label = row.size || "1"
    const size = group.sizes.find((item) => item.label.toLowerCase() === label.toLowerCase())
    if (!size) group.sizes.push({ label, qty: row.pickup ? 1 : 0 })
    else if (row.pickup) size.qty = 1
  }
  return { inStock, colors: [...groups.values()] }
}

/** Colors and sizes listed on the page, crossed with one pickup answer when the store has no per-sku map. */
export function rowsFromChoices(colors, sizes, images, pickup) {
  const colorNames = [...new Set((colors || []).map((name) => cleanLabel(name, 80)).filter(Boolean))]
  const sizeNames = [...new Set((sizes || []).map((name) => cleanLabel(name, 40)).filter((name) => name && !/^one size$/i.test(name)))]
  const photos = (Array.isArray(images) ? images : []).filter((url) => typeof url === "string" && !videoThumbnail(url))
  if (colorNames.length && sizeNames.length) {
    return colorNames.flatMap((color) => sizeNames.map((size) => ({ color, size, pickup: pickup === true, images: photos })))
  }
  if (colorNames.length) return colorNames.map((color) => ({ color, size: "", pickup: pickup === true, images: photos }))
  if (sizeNames.length) return sizeNames.map((size) => ({ color: "", size, pickup: pickup === true, images: photos }))
  return [{ color: "", size: "", pickup: pickup === true, images: photos }]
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
      if (error instanceof Error && error.message === BLOCK_MESSAGE) throw error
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
    this.priorityCache = null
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
    await this.notePage()
    if (!this.refreshMode) await this.humanize()
    const status = typeof response?.status === "function" ? response.status() : 0
    const url = await this.pageUrl()
    if (status === 404 || /\/error\/404(?:$|[/?#])/i.test(url)) {
      throw new Error(failureMessage({ status: 404, url, why: "404" }))
    }
    if (status === 403 || status === 429) await this.registerBlock({ status, url, why: "http" })
    if (await this.pageBlocked()) await this.registerBlock({ status, url, why: "captcha" })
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

  async installTrafficFilter(page) {
    const gate = (route) => {
      const request = route.request()
      const type = request.resourceType()
      if (videoRequest(request.url(), type) || (this.refreshMode && (type === "image" || type === "media" || type === "font"))) {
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
    if (this.page) return this.page
    const endpoint = await browserEndpoint()
    if (!endpoint.startsWith("wss://")) throw new Error("bright-data")
    const { chromium } = await import("playwright")
    const connecting = chromium.connectOverCDP(endpoint)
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
    this.page = await this.context.newPage()
    await this.installTrafficFilter(this.page)
    await this.page.setViewportSize({ width: 1366, height: 900 }).catch(() => {})
    this.page.setDefaultTimeout(30_000)
    this.page.setDefaultNavigationTimeout(45_000)
    await this.noteSession()
    if (!home) return this.page
    const response = await this.page.goto(this.homeUrl, { waitUntil: "domcontentloaded", timeout: 45_000 })
    await this.readNavigation(response)
    return this.page
  }

  async close() {
    const browser = this.browser
    this.browser = null
    this.context = null
    this.page = null
    if (!browser) return
    await withTimeout(browser.close().catch(() => {}), 8_000, "close").catch(() => {})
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
      const payload = await withRetry(() => readPageBytes(this.page, url, encode), 1)
      if (payload?.b64) return Buffer.from(payload.b64, "base64")
      if (payload?.status === 403 || payload?.status === 429) await this.registerBlock()
    } catch (error) {
      if (error instanceof Error && (this.halted || error.message === BLOCK_MESSAGE)) throw error
    }
    return null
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
    if (await selectedStore()) return true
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
    if (await selectedStore()) return true
    await target.reload({ waitUntil: "domcontentloaded", timeout: 45_000 }).catch(() => {})
    await target.waitForTimeout(1200).catch(() => {})
    return selectedStore()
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
