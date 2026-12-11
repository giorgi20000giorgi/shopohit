import { Suspense } from "react"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { AdminBack } from "@/components/admin/admin-back"
import { FamousScanPanel } from "@/components/admin/famous-scan-panel"
import { requireAdmin } from "@/lib/admin/guard"

export const metadata: Metadata = {
  title: "famousfootwear.com",
}

export default async function FamousFootwearScannerPage() {
  await requireAdmin("scanners")
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack href="/admin/scanners" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">famousfootwear.com</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
          Price’s Corner, Wilmington. შემოწმება ამ კომპიუტერიდან ხდება.
        </p>
      </div>
      <div className="rounded-3xl border border-neutral-200 bg-white p-6">
        <p className="text-sm font-medium">მარაგი და ახალი მოდელები</p>
        <p className="mt-2 text-sm leading-6 text-neutral-500">
          განახლება გადაიხაზავს იმ ზომებს, რომლებიც მაღაზიაში აღარ დევს. დამატება წამოიღებს
          შემდეგ მოთხოვნად მოდელებს, რომლებიც ამ ფილიალშია და საიტზე ჯერ არ არის. სერვერზე
          გაშვება ამ კომპიუტერზე შენახულ ფეხსაცმელს shopohit.com-ზე გადაიტანს.
        </p>
        <Suspense fallback={null}>
          <LocalScan />
        </Suspense>
      </div>
    </div>
  )
}

async function LocalScan() {
  const host = (await headers()).get("host") ?? ""
  const name = host.split(":")[0]?.toLowerCase() ?? ""
  if (process.env.NODE_ENV === "production") return null
  if (name !== "localhost" && name !== "127.0.0.1" && name !== "[::1]") return null
  return <FamousScanPanel />
}
