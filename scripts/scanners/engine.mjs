import { createHash } from "node:crypto"
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const dataDirectory = fileURLToPath(new URL("../../data/", import.meta.url))
const profileDirectory = fileURLToPath(new URL("../../data/scanner-chrome/", import.meta.url))
const cacheDirectory = fileURLToPath(new URL("../../data/scanner-cache/", import.meta.url))
const BLOCK_RE = /blocked|just a moment|attention required|captcha|access denied|verify you are human/i
export const BLOCK_MESSAGE = "მაღაზიამ დროებით დაბლოკა წვდომა (Captcha). შეამოწმე Chrome ფანჯარა."

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function markProfileClean() {
  const prefsPath = path.join(profileDirectory, "Default", "Preferences")
  try {
    const prefs = JSON.parse(await readFile(prefsPath, "utf8"))
    prefs.profile = { ...prefs.profile, exit_type: "Normal", exited_cleanly: true }
    await writeFile(prefsPath, JSON.stringify(prefs))
  } catch {
    // The profile is created on the first launch.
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

export function photoTextBlocked(url, description = "") {
  return PERSON_TEXT.test(`${url || ""}\n${description || ""}`)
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
  constructor({ store, homeUrl, geolocation = null, permissions = null }) {
    this.store = store
    this.homeUrl = homeUrl
    this.geolocation = geolocation
    this.permissions = permissions
    this.context = null
    this.page = null
    this.products = 0
    this.blockStreak = 0
    this.halted = false
    this.checkpointPath = path.join(dataDirectory, "scanner-checkpoints", `${store}.json`)
  }

  ensureRunning() {
    if (this.halted) throw new Error(BLOCK_MESSAGE)
  }

  clearBlock() {
    this.blockStreak = 0
  }

  async pageBlocked() {
    if (!this.page) return false
    const title = await this.page.title().catch(() => "")
    const text = await this.page.evaluate(() => (document.body?.innerText || "").slice(0, 5000)).catch(() => "")
    return BLOCK_RE.test(`${title}\n${text}`)
  }

  async registerBlock() {
    this.blockStreak += 1
    if (this.blockStreak < 3) return
    this.halted = true
    console.error(BLOCK_MESSAGE)
    await mkdir(dataDirectory, { recursive: true }).catch(() => {})
    await appendFile(
      path.join(dataDirectory, "scanner-block.log"),
      `${new Date().toISOString()} ${this.store} ${BLOCK_MESSAGE}\n`,
    ).catch(() => {})
    throw new Error(BLOCK_MESSAGE)
  }

  async noteAccess(status) {
    this.ensureRunning()
    if (status === 403 || status === 429) await this.registerBlock()
    else if (status >= 200 && status < 300) this.clearBlock()
  }

  async readNavigation(response) {
    await this.humanize()
    const status = typeof response?.status === "function" ? response.status() : 0
    if (status === 403 || status === 429 || (await this.pageBlocked())) {
      await this.registerBlock()
      await this.cooldown()
      return
    }
    this.clearBlock()
  }

  async open() {
    this.ensureRunning()
    if (this.page) return this.page
    const { chromium } = await import("playwright")
    await mkdir(profileDirectory, { recursive: true })
    await markProfileClean()
    const launchOptions = {
      channel: "chrome",
      headless: false,
      chromiumSandbox: true,
      viewport: { width: 1366, height: 900 },
      locale: "en-US",
      ignoreDefaultArgs: ["--enable-automation"],
      args: ["--hide-crash-restore-bubble"],
    }
    if (this.geolocation) launchOptions.geolocation = this.geolocation
    if (this.permissions?.length) launchOptions.permissions = this.permissions
    this.context = await chromium.launchPersistentContext(profileDirectory, launchOptions)
    await this.context.addInitScript(() => {
      try {
        Object.defineProperty(navigator, "webdriver", { get: () => undefined })
      } catch {
        // This Chrome build does not allow the property to be redefined.
      }
    })
    this.page = this.context.pages()[0] || (await this.context.newPage())
    this.page.setDefaultTimeout(30_000)
    this.page.setDefaultNavigationTimeout(30_000)
    const response = await this.page.goto(this.homeUrl, { waitUntil: "domcontentloaded", timeout: 30_000 })
    await this.readNavigation(response)
    return this.page
  }

  async close() {
    const context = this.context
    this.context = null
    this.page = null
    if (context) await context.close().catch(() => {})
  }

  async humanPause() {
    const ms = 2000 + Math.floor(Math.random() * 3000)
    if (this.page) await this.page.waitForTimeout(ms).catch(() => wait(ms))
    else await wait(ms)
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

  async cooldown() {
    await wait(15_000 + Math.floor(Math.random() * 15_000))
    if (!this.page) return
    await this.page.goto(this.homeUrl, { waitUntil: "domcontentloaded", timeout: 30_000 }).catch(() => {})
    await this.humanize()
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
    if (this.page) {
      if (await this.pageBlocked()) {
        await this.registerBlock()
        await this.cooldown()
        return
      }
      this.clearBlock()
    }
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
    let blocked = false
    for (let attempt = 0; attempt < 4; attempt += 1) {
      this.ensureRunning()
      let httpBlock = false
      try {
        const payload = await withRetry(() => readPageBytes(this.page, url, encode), 1)
        if (payload?.b64) {
          this.clearBlock()
          return Buffer.from(payload.b64, "base64")
        }
        httpBlock = payload?.status === 403 || payload?.status === 429
        blocked = httpBlock
      } catch (error) {
        if (error instanceof Error && (this.halted || error.message === BLOCK_MESSAGE)) throw error
        blocked = error instanceof Error && error.message === "timeout"
      }
      if (httpBlock) await this.registerBlock()
      if (!blocked || attempt === 3) break
      await this.cooldown()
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
    if (photoTextBlocked(url, description)) return { blocked: true }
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
    await this.humanPause()
    const bytes = await this.pull(url, true)
    if (!bytes || !isWebp(bytes) || bytes.length < 1000 || bytes.length > 400_000) return null
    if (await this.showsPerson(bytes)) return { blocked: true }
    await mkdir(cacheDirectory, { recursive: true })
    await writeFile(cachePath(url), bytes)
    return { bytes, ext: "webp" }
  }

  async fetchBytes(url, maxBytes = 1_500_000) {
    this.ensureRunning()
    await this.humanPause()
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
}
