import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"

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
          In-Store Pickup მხოლოდ Price's Corner-ის ფილიალიდან (Wilmington, DE 19808). სატესტო ლიმიტი 2
          პროდუქტია.
        </p>
      </div>
      <div className="rounded-3xl border border-neutral-200 bg-white p-6">
        <p className="text-sm font-medium">სკანერი ლოკალურ კომპიუტერზე ეშვება</p>
        <p className="mt-2 text-sm leading-6 text-neutral-500">
          DigitalOcean-ის სერვერი მაღაზიას არ ეკითხება. ამ კომპიუტერზე გაუშვი სკანერი, ის Price's
          Corner-ის მარაგს აქედან ამოწმებს და მერე მხოლოდ შედეგს ტვირთავს საიტზე. ზომა ან ფერი, რომელიც
          მაღაზიაში აღარ დევს, მარაგში 0 ხდება და ვიტრინაზე გადაიხაზება.
        </p>
        <p className="mt-4 rounded-xl bg-neutral-100 px-3 py-2 font-mono text-sm">npm run scan:famousfootwear</p>
      </div>
    </div>
  )
}
