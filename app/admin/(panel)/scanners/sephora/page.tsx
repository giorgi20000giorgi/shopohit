import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { SephoraScanPanel } from "@/components/admin/sephora-scan-panel"
import { requireAdmin } from "@/lib/admin/guard"

export const metadata: Metadata = {
  title: "sephora.com",
}

export default async function SephoraScannerPage() {
  await requireAdmin("scanners")
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack href="/admin/scanners" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">sephora.com</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
          Sephora — Christiana Mall, Newark, DE 19702. პიკაპი მხოლოდ ამ ფილიალში მოწმდება.
        </p>
      </div>
      <div className="rounded-3xl border border-neutral-200 bg-white p-6">
        <p className="text-sm font-medium">მარაგი და ახალი მოდელები</p>
        <p className="mt-2 text-sm leading-6 text-neutral-500">
          ინახება მხოლოდ ის მოცულობა, რომელიც ამ ფილიალში ასაღებად დევს. ფასი მაღაზიის ფასია.
          კატეგორია ბარათზე ირჩევა. კონკრეტული ლინკი მხოლოდ იმ ერთ პროდუქტს წამოიღებს. პიკაპი Christiana Mall-ში მოწმდება.
        </p>
        <SephoraScanPanel />
      </div>
    </div>
  )
}
