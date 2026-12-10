import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { BranchesManager } from "@/components/admin/branches-manager"
import { requireAdmin } from "@/lib/admin/guard"
import { readBranches } from "@/lib/logistics/branches"

export const metadata: Metadata = {
  title: "ფილიალები",
}

export default function BranchesPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">ფილიალები</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">
        პიკაპი მხოლოდ ამ სამი დელავერის ფილიალია. მისამართი ცალკე ველებშია, განედი, გრძედი და Place ID კი რუკის A
        წერტილისთვის. შეკვეთისას ეს მონაცემი ასლის სახით ინახება.
      </p>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <BranchesLoader />
      </Suspense>
    </div>
  )
}

async function BranchesLoader() {
  await requireAdmin()
  const branches = await readBranches()
  return (
    <div className="mt-6">
      <BranchesManager branches={branches} />
    </div>
  )
}
