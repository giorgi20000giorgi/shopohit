import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"

export const metadata: Metadata = {
  title: "მაღაზიების სკანერი",
}

export default function ScannersPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">მაღაზიების სკანერი</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
          აქ დაემატება ცალკე ბარათი თითო მაღაზიისთვის. ჯერ არც ერთი სკანერი არ არის ჩართული.
        </p>
      </div>
    </div>
  )
}
