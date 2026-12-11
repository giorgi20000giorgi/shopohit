import { Suspense } from "react"
import type { Metadata } from "next"
import { auth } from "@/auth"
import { AccountView } from "@/components/account-view"
import type { AccountProvider } from "@/lib/auth/customers"
import { enabledSocialProviders } from "@/lib/auth/providers"
import { toAccountOrder } from "@/lib/orders/present"
import { listOrders } from "@/lib/orders/store"

export const metadata: Metadata = {
  title: "ანგარიში",
}

export default function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountGate searchParams={searchParams} />
    </Suspense>
  )
}

async function AccountGate({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [session, params] = await Promise.all([auth(), searchParams])
  const rawError = params.error
  const error = Array.isArray(rawError) ? rawError[0] : rawError
  const enabled = enabledSocialProviders()
  const blocked = session?.blocked === true
  const provider = session?.user?.provider
  const customerId = !blocked && typeof session?.customerId === "string" ? session.customerId : ""
  const user =
    !blocked && session?.user
      ? {
          name: session.user.name ?? "",
          email: session.user.email ?? "",
          image: session.user.image ?? "",
          provider: (provider ?? "") as AccountProvider | "",
        }
      : null
  const orders = customerId
    ? (await listOrders()).filter((order) => order.customerId === customerId).map(toAccountOrder)
    : []

  return (
    <AccountView
      user={user}
      enabled={enabled}
      error={blocked ? "Blocked" : typeof error === "string" ? error : null}
      orders={orders}
    />
  )
}

function AccountFallback() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-16">
      <div className="h-80 animate-pulse rounded-3xl border border-neutral-200 bg-neutral-50" />
    </div>
  )
}
