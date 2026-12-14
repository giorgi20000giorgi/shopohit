import { readFile } from "node:fs/promises"
import path from "node:path"
import { deflateSync, inflateSync } from "node:zlib"
import jpeg from "jpeg-js"

export type PdfPhoto = {
  width: number
  height: number
  rgb: Buffer
}

const PHOTO_PATH = /^\/uploads\/orders\/[A-Za-z0-9_-]{4,40}\/delivery\.(jpg|png|webp)$/

function paeth(left: number, up: number, upLeft: number) {
  const p = left + up - upLeft
  const pa = Math.abs(p - left)
  const pb = Math.abs(p - up)
  const pc = Math.abs(p - upLeft)
  if (pa <= pb && pa <= pc) return left
  if (pb <= pc) return up
  return upLeft
}

function decodePng(bytes: Buffer): PdfPhoto | null {
  if (bytes.length < 24 || bytes.toString("hex", 0, 8) !== "89504e470d0a1a0a") return null
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  const idat: Buffer[] = []
  let palette: Buffer | null = null
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset)
    const type = bytes.toString("ascii", offset + 4, offset + 8)
    const data = bytes.subarray(offset + 8, offset + 8 + length)
    if (type === "IHDR" && data.length >= 13) {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
    } else if (type === "PLTE") palette = Buffer.from(data)
    else if (type === "IDAT") idat.push(Buffer.from(data))
    else if (type === "IEND") break
    offset += 12 + length
  }
  if (!width || !height || bitDepth !== 8 || idat.length === 0) return null
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : colorType === 0 || colorType === 3 ? 1 : 0
  if (!bpp) return null
  let inflated: Buffer
  try {
    inflated = inflateSync(Buffer.concat(idat))
  } catch {
    return null
  }
  const stride = width * bpp
  if (inflated.length < (stride + 1) * height) return null
  const rgb = Buffer.alloc(width * height * 3)
  let src = 0
  let prev = Buffer.alloc(stride)
  for (let y = 0; y < height; y += 1) {
    const filter = inflated[src]
    src += 1
    const row = Buffer.from(inflated.subarray(src, src + stride))
    src += stride
    for (let i = 0; i < stride; i += 1) {
      const left = i >= bpp ? row[i - bpp] : 0
      const up = prev[i]
      const upLeft = i >= bpp ? prev[i - bpp] : 0
      if (filter === 1) row[i] = (row[i] + left) & 255
      else if (filter === 2) row[i] = (row[i] + up) & 255
      else if (filter === 3) row[i] = (row[i] + Math.floor((left + up) / 2)) & 255
      else if (filter === 4) row[i] = (row[i] + paeth(left, up, upLeft)) & 255
    }
    for (let x = 0; x < width; x += 1) {
      const dest = (y * width + x) * 3
      if (colorType === 2) {
        rgb[dest] = row[x * 3]
        rgb[dest + 1] = row[x * 3 + 1]
        rgb[dest + 2] = row[x * 3 + 2]
      } else if (colorType === 6) {
        rgb[dest] = row[x * 4]
        rgb[dest + 1] = row[x * 4 + 1]
        rgb[dest + 2] = row[x * 4 + 2]
      } else if (colorType === 3 && palette) {
        const index = row[x] * 3
        rgb[dest] = palette[index] ?? 0
        rgb[dest + 1] = palette[index + 1] ?? 0
        rgb[dest + 2] = palette[index + 2] ?? 0
      } else {
        const gray = colorType === 4 ? row[x * 2] : row[x]
        rgb[dest] = gray
        rgb[dest + 1] = gray
        rgb[dest + 2] = gray
      }
    }
    prev = row
  }
  return { width, height, rgb }
}

function decodeJpeg(bytes: Buffer): PdfPhoto | null {
  try {
    const decoded = jpeg.decode(bytes, { maxMemoryUsageInMB: 64, formatAsRGBA: true })
    const rgb = Buffer.alloc(decoded.width * decoded.height * 3)
    for (let i = 0, j = 0; i < decoded.data.length; i += 4, j += 3) {
      rgb[j] = decoded.data[i]
      rgb[j + 1] = decoded.data[i + 1]
      rgb[j + 2] = decoded.data[i + 2]
    }
    return { width: decoded.width, height: decoded.height, rgb }
  } catch {
    return null
  }
}

async function decodeWebp(bytes: Buffer): Promise<PdfPhoto | null> {
  try {
    const { chromium } = await import("playwright")
    const browser = await chromium.launch({ channel: "chrome", headless: true })
    try {
      const page = await browser.newPage()
      await page.setContent(`<img id="photo" alt="" src="data:image/webp;base64,${bytes.toString("base64")}" />`)
      const png = await page.locator("#photo").screenshot({ type: "png" })
      return decodePng(Buffer.from(png))
    } finally {
      await browser.close()
    }
  } catch {
    return null
  }
}

function fit(photo: PdfPhoto, maxEdge: number): PdfPhoto {
  const scale = Math.min(1, maxEdge / Math.max(photo.width, photo.height))
  if (scale === 1) return photo
  const width = Math.max(1, Math.round(photo.width * scale))
  const height = Math.max(1, Math.round(photo.height * scale))
  const rgb = Buffer.alloc(width * height * 3)
  for (let y = 0; y < height; y += 1) {
    const srcY = Math.min(photo.height - 1, Math.floor(y / scale))
    for (let x = 0; x < width; x += 1) {
      const srcX = Math.min(photo.width - 1, Math.floor(x / scale))
      const src = (srcY * photo.width + srcX) * 3
      const dest = (y * width + x) * 3
      rgb[dest] = photo.rgb[src]
      rgb[dest + 1] = photo.rgb[src + 1]
      rgb[dest + 2] = photo.rgb[src + 2]
    }
  }
  return { width, height, rgb }
}

export function compressPhoto(photo: PdfPhoto) {
  return deflateSync(photo.rgb)
}

export function decodeSignaturePng(value: string | undefined): PdfPhoto | null {
  if (!value || !value.startsWith("data:image/png;base64,")) return null
  const bytes = Buffer.from(value.slice("data:image/png;base64,".length).replace(/\s/g, ""), "base64")
  if (bytes.length < 24 || bytes.length > 140000) return null
  const decoded = decodePng(bytes)
  return decoded ? fit(decoded, 900) : null
}

export async function loadDeliveryPhoto(photoPath: string | undefined): Promise<PdfPhoto | null> {
  if (!photoPath || !PHOTO_PATH.test(photoPath)) return null
  const file = path.join(process.cwd(), "public", photoPath.replace(/^\//, ""))
  let bytes: Buffer
  try {
    bytes = await readFile(file)
  } catch {
    return null
  }
  const decoded = photoPath.endsWith(".png")
    ? decodePng(bytes)
    : photoPath.endsWith(".webp")
      ? await decodeWebp(bytes)
      : decodeJpeg(bytes)
  return decoded ? fit(decoded, 1400) : null
}
