import { readFile, realpath, stat } from "node:fs/promises"
import path from "node:path"

const ROOT = path.join(process.cwd(), "public", "uploads")

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
}

function safeParts(parts: string[]) {
  if (parts.length === 0) return null
  for (const part of parts) {
    if (part === "" || part === "." || part === ".." || part.includes("\0") || part.includes("/") || part.includes("\\")) {
      return null
    }
  }
  const file = path.resolve(ROOT, ...parts)
  const root = path.resolve(ROOT)
  if (file !== root && !file.startsWith(root + path.sep)) return null
  if (!TYPES[path.extname(file).toLowerCase()]) return null
  return file
}

async function serve(parts: string[], request: Request) {
  const file = safeParts(parts)
  if (!file) return new Response(null, { status: 404 })

  try {
    const info = await stat(/* turbopackIgnore: true */ file)
    if (!info.isFile()) return new Response(null, { status: 404 })
    const [rootReal, fileReal, bytes] = await Promise.all([
      realpath(/* turbopackIgnore: true */ ROOT),
      realpath(/* turbopackIgnore: true */ file),
      readFile(/* turbopackIgnore: true */ file),
    ])
    if (fileReal !== rootReal && !fileReal.startsWith(rootReal + path.sep)) {
      return new Response(null, { status: 404 })
    }
    const type = TYPES[path.extname(fileReal).toLowerCase()]
    if (!type) return new Response(null, { status: 404 })
    const etag = `"${Math.round(info.mtimeMs).toString(16)}-${info.size.toString(16)}"`
    const range = type.startsWith("video/") ? request.headers.get("range") : null
    const match = range?.match(/^bytes=(\d*)-(\d*)$/)
    if (match) {
      const total = bytes.byteLength
      const start = match[1] ? Number(match[1]) : 0
      const end = match[2] ? Number(match[2]) : total - 1
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || start >= total) {
        return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } })
      }
      const last = Math.min(end, total - 1)
      const slice = bytes.subarray(start, last + 1)
      return new Response(new Uint8Array(slice), {
        status: 206,
        headers: {
          "Content-Type": type,
          "Content-Length": String(slice.byteLength),
          "Content-Range": `bytes ${start}-${last}/${total}`,
          "Accept-Ranges": "bytes",
          "Cache-Control": "public, max-age=3600",
          ETag: etag,
        },
      })
    }
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(bytes.byteLength),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
        ETag: etag,
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  void request.url
  const { path: parts } = await context.params
  return serve(parts, request)
}
