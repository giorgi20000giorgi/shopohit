import { Suspense } from "react"
import type { Metadata } from "next"
import { Logo } from "@/components/logo"
import { safeAdminPath } from "@/lib/admin/session"
import { LoginForm } from "./login-form"

export const metadata: Metadata = {
  title: "შესვლა",
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <Logo href="/" />
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">ადმინ პანელი</h1>
        <p className="mt-2 text-sm leading-6 text-neutral-500">შესასვლელად შეიყვანე ელფოსტა და პაროლი.</p>
        <div className="mt-6">
          <Suspense fallback={<LoginForm next="/admin" />}>
            <LoginFields searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}

async function LoginFields({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const next = safeAdminPath(typeof params.next === "string" ? params.next : undefined)
  return <LoginForm next={next} />
}
