import { Suspense, type ReactNode } from "react"
import type { Metadata } from "next"
import { AdminShell } from "@/components/admin/admin-shell"
import { Logo } from "@/components/logo"
import { requireAdmin } from "@/lib/admin/guard"

export const metadata: Metadata = {
  title: "ადმინი",
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminFallback />}>
      <GuardedAdmin>{children}</GuardedAdmin>
    </Suspense>
  )
}

async function GuardedAdmin({ children }: { children: ReactNode }) {
  await requireAdmin()
  return <AdminShell>{children}</AdminShell>
}

function AdminFallback() {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <Logo href="/admin" />
      </div>
    </header>
  )
}
