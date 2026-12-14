import { NextResponse } from "next/server"
import { hasAdminCard, readAdminActor } from "@/lib/admin/guard"
import { buildDisputePdf } from "@/lib/orders/dispute-pdf"
import { listOrders } from "@/lib/orders/store"

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await readAdminActor()
  if (!actor || !hasAdminCard(actor, "orders")) return new NextResponse(null, { status: 403 })
  const { id } = await context.params
  if (!/^[A-Za-z0-9_-]{4,40}$/.test(id)) return new NextResponse(null, { status: 404 })
  const order = (await listOrders()).find((item) => item.id === id)
  if (!order) return new NextResponse(null, { status: 404 })
  const pdf = await buildDisputePdf(order)
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${order.id}-dispute-evidence.pdf"`,
      "Cache-Control": "no-store",
    },
  })
}
