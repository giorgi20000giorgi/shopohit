import { applyUploadedStock, authorizeUpload, parseStockUpload } from "@/lib/scanners/famousfootwear"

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

  const updates = parseStockUpload(body)
  if (!updates) return Response.json({ ok: false }, { status: 400 })

  const lines = await applyUploadedStock(updates)
  if (lines.length === 0) return Response.json({ ok: false }, { status: 404 })
  return Response.json({ ok: true, lines })
}
