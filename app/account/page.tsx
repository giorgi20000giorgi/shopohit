import { Suspense } from "react"
import type { Metadata } from "next"
import { auth } from "@/auth"
import { AccountView } from "@/components/account-view"
import { isAccountView, type AccountForwarder, type AccountProfile } from "@/lib/account/views"
import { getAccountProfile, type AccountProvider } from "@/lib/auth/customers"
import { enabledSocialProviders } from "@/lib/auth/providers"
import { getPublicContext } from "@/lib/countries/context"
import { formatPostalAddress } from "@/lib/logistics/place"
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
    ? (await listOrders())
        .filter((order) => order.customerId === customerId)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
        .map(toAccountOrder)
    : []
  const rawView = params.view
  const viewValue = Array.isArray(rawView) ? rawView[0] : rawView
  const view = user && isAccountView(viewValue) ? viewValue : ""
  let profile: AccountProfile = { phone: "", forwarderId: "", roomId: "" }
  let forwarders: AccountForwarder[] = []
  if (customerId) {
    const [saved, context] = await Promise.all([getAccountProfile(customerId), getPublicContext()])
    if (saved) profile = saved
    const countries = context.country.forwarders.length > 0 ? [context.country] : context.visible
    forwarders = countries.flatMap((country) =>
      country.forwarders.map((forwarder) => ({
        id: forwarder.id,
        name: forwarder.name,
        address: formatPostalAddress(forwarder.address),
      })),
    )
  }

  return (
    <AccountView
      user={user}
      enabled={enabled}
      error={blocked ? "Blocked" : typeof error === "string" ? error : null}
      orders={orders}
      profile={profile}
      forwarders={forwarders}
      view={view}
    />
  )
}

function AccountFallback() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <div className="h-24 animate-pulse rounded-xl border border-gray-200 bg-neutral-50" />
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className="h-44 animate-pulse rounded-xl border border-gray-200 bg-neutral-50" />
        <div className="h-44 animate-pulse rounded-xl border border-gray-200 bg-neutral-50" />
        <div className="h-44 animate-pulse rounded-xl border border-gray-200 bg-neutral-50" />
      </div>
    </div>
  )
}
