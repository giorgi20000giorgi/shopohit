import { readFile, realpath, stat } from "node:fs/promises"
import path from "node:path"

const ROOT = path.join(process.cwd(), "public", "uploads")

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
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

async function serve(parts: string[]) {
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
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=3600",
        ETag: `"${Math.round(info.mtimeMs).toString(16)}-${info.size.toString(16)}"`,
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  void request.url
  const { path: parts } = await context.params
  return serve(parts)
}
