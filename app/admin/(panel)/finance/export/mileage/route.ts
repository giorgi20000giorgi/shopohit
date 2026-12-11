import { NextResponse } from "next/server"
import { hasAdminCard, readAdminActor } from "@/lib/admin/guard"
import { mileageCsv } from "@/lib/finance/csv"
import { readFinanceQuery } from "@/lib/finance/period"
import { loadFinance } from "@/lib/finance/report"

export async function GET(request: Request) {
  const actor = await readAdminActor()
  if (!actor || !hasAdminCard(actor, "finance")) return new NextResponse(null, { status: 403 })
  const url = new URL(request.url)
  const query = readFinanceQuery(Object.fromEntries(url.searchParams.entries()))
  const report = await loadFinance(query.range, query.actor)
  return new NextResponse(mileageCsv(report.mileage), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mileage.csv"',
      "Cache-Control": "no-store",
    },
  })
}
