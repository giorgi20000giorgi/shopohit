import {
  applyScanComplete,
  applyUploadedStock,
  authorizeUpload,
  parseImageUpload,
  parseProductUpload,
  parseScanComplete,
  parseStockUpload,
  saveUploadedImage,
  saveUploadedProduct,
} from "@/lib/scanners/famousfootwear"

export async function POST(request: Request) {
  if (!authorizeUpload(request.headers.get("authorization"))) {
    return Response.json({ ok: false }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false }, { status: 400 })
  }

  const image = parseImageUpload(body)
  if (image) {
    await saveUploadedImage(image.id, image.name, image.bytes)
    return Response.json({ ok: true })
  }

  const product = parseProductUpload(body)
  if (product) {
    try {
      await saveUploadedProduct(product)
    } catch {
      return Response.json({ ok: false }, { status: 400 })
    }
    return Response.json({ ok: true })
  }

  const scan = parseScanComplete(body)
  if (scan) {
    await applyScanComplete(scan)
    return Response.json({ ok: true })
  }

  const updates = parseStockUpload(body)
  if (!updates) return Response.json({ ok: false }, { status: 400 })

  const lines = await applyUploadedStock(updates)
  if (lines.length === 0) return Response.json({ ok: false }, { status: 404 })
  return Response.json({ ok: true, lines })
}
