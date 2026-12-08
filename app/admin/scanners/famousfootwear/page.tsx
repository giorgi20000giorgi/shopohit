import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { FamousFootwearPanel } from "@/components/admin/famous-footwear-panel"

export const metadata: Metadata = {
  title: "famousfootwear.com",
}

export default function FamousFootwearScannerPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack href="/admin/scanners" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">famousfootwear.com</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
          In-Store Pickup მხოლოდ Price's Corner-ის ფილიალიდან.
        </p>
      </div>
      <FamousFootwearPanel />
    </div>
  )
}
