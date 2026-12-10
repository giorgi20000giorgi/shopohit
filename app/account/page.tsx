import { Suspense } from "react"
import type { Metadata } from "next"
import { auth } from "@/auth"
import { AccountView } from "@/components/account-view"
import type { SocialProvider } from "@/lib/auth/customers"
import { enabledSocialProviders } from "@/lib/auth/providers"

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
  const provider = session?.user?.provider
  const user = session?.user
    ? {
        name: session.user.name ?? "",
        email: session.user.email ?? "",
        image: session.user.image ?? "",
        provider: (provider ?? "") as SocialProvider | "",
      }
    : null

  return (
    <AccountView
      user={user}
      enabled={enabled}
      error={typeof error === "string" ? error : null}
      showSetup={process.env.NODE_ENV === "development"}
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
