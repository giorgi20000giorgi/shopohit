import {
  authorizeUpload,
  parseImageUpload,
  parseProductUpload,
  saveUploadedImage,
  saveUploadedProduct,
} from "@/lib/scanners/sunglasshut"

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
  if (!product) return Response.json({ ok: false }, { status: 400 })
  try {
    await saveUploadedProduct(product)
  } catch {
    return Response.json({ ok: false }, { status: 400 })
  }
  return Response.json({ ok: true })
}
