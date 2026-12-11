import { Suspense } from "react"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { AdminBack } from "@/components/admin/admin-back"
import { SunglassScanPanel } from "@/components/admin/sunglass-scan-panel"
import { requireAdmin } from "@/lib/admin/guard"

export const metadata: Metadata = {
  title: "sunglasshut.com",
}

export default async function SunglassHutScannerPage() {
  await requireAdmin("scanners")
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack href="/admin/scanners" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">sunglasshut.com</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
          Christiana Mall, Newark. შემოწმება ამ კომპიუტერიდან ხდება.
        </p>
      </div>
      <div className="rounded-3xl border border-neutral-200 bg-white p-6">
        <p className="text-sm font-medium">მარაგი და ახალი მოდელები</p>
        <p className="mt-2 text-sm leading-6 text-neutral-500">
          განახლება გადაიხაზავს იმ ფერებს და ზომებს, რომლებიც ფილიალში აღარ დევს. დამატება აგრძელებს
          სიას, სანამ ზუსტად შერჩეულ რაოდენობას არ შეაგროვებს. სერვერზე გაშვება ამ კომპიუტერზე
          შენახულ სათვალეებს shopohit.com-ზე გადაიტანს.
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
  return <SunglassScanPanel />
}
