import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { LinkScanPanel } from "@/components/admin/link-scan-panel"
import { readBjsScan, startBjsScan, syncBjsScan } from "@/lib/scanners/local-scan"
import { requireAdmin } from "@/lib/admin/guard"

export const metadata: Metadata = {
  title: "bjs.com",
}

export default async function BjsScannerPage() {
  await requireAdmin("scanners")
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack href="/admin/scanners" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">bjs.com</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
          New Castle, DE 19720 და Newport / Wilmington, 2131 Kirkwood Hwy, Wilmington, DE 19805. პროდუქტი ხელმისაწვდომია, თუ პიკაპი ერთ-ერთ ფილიალში მაინცაა.
        </p>
      </div>
      <div className="rounded-3xl border border-neutral-200 bg-white p-6">
        <p className="text-sm font-medium">მარაგი და ახალი მოდელები</p>
        <p className="mt-2 text-sm leading-6 text-neutral-500">
          ჩასვი 1-დან 5-მდე ლინკი. ცარიელი ველი გამოტოვდება. კატეგორია გვერდიდან ირჩევა. პიკაპი New Castle-ში ან Newport / Wilmington-ში მოწმდება.
        </p>
        <LinkScanPanel read={readBjsScan} start={startBjsScan} sync={syncBjsScan} />
      </div>
    </div>
  )
}
