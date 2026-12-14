import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { SuperCredentials } from "@/components/admin/super-credentials"
import { UsersTable } from "@/components/admin/users-table"
import { listAdminAccess } from "@/lib/admin/access-store"
import { currentAdminEmail } from "@/lib/admin/credentials"
import { requireAdmin } from "@/lib/admin/guard"
import { listCustomers } from "@/lib/auth/customers"

export const metadata: Metadata = {
  title: "მომხმარებლები",
}

export default function UsersPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">მომხმარებლები</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">
        Google-ით, Facebook-ით, Apple-ით ან ელფოსტით დარეგისტრირებული ანგარიშები. პაროლი აქ არ ჩანს.
      </p>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <UsersLoader />
      </Suspense>
    </div>
  )
}

async function UsersLoader() {
  const actor = await requireAdmin("users")
  const [customers, grants] = await Promise.all([listCustomers(), listAdminAccess()])
  return (
    <>
      {actor.role === "super" ? <SuperCredentials email={currentAdminEmail()} /> : null}
      <UsersTable customers={customers} grants={grants} canManage={actor.role === "super"} />
    </>
  )
}
