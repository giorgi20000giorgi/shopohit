import { Suspense } from "react"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { AdminBack } from "@/components/admin/admin-back"
import { UniqloScanPanel } from "@/components/admin/uniqlo-scan-panel"
import { requireAdmin } from "@/lib/admin/guard"

export const metadata: Metadata = {
  title: "uniqlo.com",
}

export default async function UniqloScannerPage() {
  await requireAdmin("scanners")
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack href="/admin/scanners" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">uniqlo.com</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
          Christiana Mall, Newark. შემოწმება ამ კომპიუტერიდან ხდება.
        </p>
      </div>
      <div className="rounded-3xl border border-neutral-200 bg-white p-6">
        <p className="text-sm font-medium">მარაგი და ახალი მოდელები</p>
        <p className="mt-2 text-sm leading-6 text-neutral-500">
          განახლება გადაიხაზავს იმ ფერებს და ზომებს, რომლებიც UNIQLO Christiana Mall-ში პიკაპზე აღარ
          დევს. დამატება იწყებს ყველაზე პოპულარული მოდელებით. 100 ნივთი ნაწილდება 34 ქალის, 33 კაცის
          და 33 საბავშვო მოდელად. თუ რაოდენობას შეცვლი, იგივე პროპორცია რჩება. პროდუქტი, რომელსაც ამ
          ფილიალში პიკაპზე არც ერთი ფერი და ზომა არ აქვს, გამოტოვდება და მის ნაცვლად შემდეგი
          პოპულარული მოდელი მოდის. სერვერზე გაშვება ამ კომპიუტერზე შენახულ ნივთებს shopohit.com-ზე
          გადაიტანს.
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
  return <UniqloScanPanel />
}
