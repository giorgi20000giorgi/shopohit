"use client"

import { useState } from "react"
import { signIn, signOut } from "next-auth/react"
import { Logo } from "@/components/logo"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import type { SocialProvider } from "@/lib/auth/customers"

const providers: SocialProvider[] = ["google", "facebook", "apple"]

export function AccountView({
  user,
  enabled,
  error,
  showSetup,
}: {
  user: {
    name: string
    email: string
    image: string
    provider: SocialProvider | ""
  } | null
  enabled: Record<SocialProvider, boolean>
  error: string | null
  showSetup: boolean
}) {
  const { t } = useI18n()
  usePageTitle(user ? t.account.title : t.account.signInTitle)
  const [pending, setPending] = useState<SocialProvider | "out" | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const visible = providers.filter((provider) => enabled[provider] || showSetup)
  const notice = localError ?? errorMessage(error, t.account)

  async function start(provider: SocialProvider) {
    if (!enabled[provider]) {
      setLocalError(t.account.notReady)
      return
    }
    setLocalError(null)
    setPending(provider)
    try {
      await signIn(provider, { callbackUrl: "/account" })
    } catch {
      setPending(null)
      setLocalError(t.account.failed)
    }
  }

  async function leave() {
    setPending("out")
    await signOut({ callbackUrl: "/account" })
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 px-4 py-16">
      <div className="w-full rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
        <Logo />
        {user ? (
          <SignedIn user={user} pending={pending === "out"} onSignOut={leave} />
        ) : (
          <>
            <h1 className="mt-8 text-2xl font-semibold tracking-tight">{t.account.signInTitle}</h1>
            <p className="mt-2 text-sm leading-6 text-neutral-500">{t.account.lead}</p>
            <div className="mt-6 grid gap-3">
              {visible.map((provider) => (
                <ProviderButton
                  key={provider}
                  provider={provider}
                  label={t.account[provider]}
                  pendingLabel={t.account.signingIn}
                  pending={pending === provider}
                  disabled={pending !== null}
                  ready={enabled[provider]}
                  onClick={() => void start(provider)}
                />
              ))}
              {visible.length === 0 ? (
                <p className="text-sm leading-6 text-neutral-500">{t.account.unavailable}</p>
              ) : null}
            </div>
            {notice ? <p className="mt-4 text-sm text-red-600">{notice}</p> : null}
            {showSetup && visible.some((provider) => !enabled[provider]) ? (
              <p className="mt-4 text-xs leading-5 text-neutral-400">{t.account.setup}</p>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

function errorMessage(
  error: string | null,
  copy: { cancelled: string; notReady: string; failed: string },
) {
  if (!error) return null
  if (error === "AccessDenied") return copy.cancelled
  if (error === "Configuration") return copy.notReady
  return copy.failed
}

function SignedIn({
  user,
  pending,
  onSignOut,
}: {
  user: { name: string; email: string; image: string; provider: SocialProvider | "" }
  pending: boolean
  onSignOut: () => void
}) {
  const { t } = useI18n()
  const label = user.name || user.email || t.account.title
  const providerName =
    user.provider === "google" ? "Google" : user.provider === "facebook" ? "Facebook" : user.provider === "apple" ? "Apple" : ""

  return (
    <>
      <h1 className="mt-8 text-2xl font-semibold tracking-tight">{t.account.title}</h1>
      <div className="mt-6 flex items-center gap-4">
        <Avatar name={label} image={user.image} />
        <div className="min-w-0">
          <p className="text-sm text-neutral-500">{t.account.signedIn}</p>
          <p className="truncate text-base font-semibold">{label}</p>
        </div>
      </div>
      <dl className="mt-6 grid gap-3 text-sm">
        {user.email ? (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500">{t.account.email}</dt>
            <dd className="truncate font-medium">{user.email}</dd>
          </div>
        ) : null}
        {providerName ? (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500">{t.account.via}</dt>
            <dd className="font-medium">{providerName}</dd>
          </div>
        ) : null}
      </dl>
      <button
        type="button"
        onClick={onSignOut}
        disabled={pending}
        className="mt-6 h-12 w-full rounded-xl border border-neutral-300 text-sm font-medium hover:bg-neutral-50 disabled:opacity-60"
      >
        {pending ? t.account.signingIn : t.account.signOut}
      </button>
    </>
  )
}

function Avatar({ name, image }: { name: string; image: string }) {
  if (image.startsWith("https://")) {
    return (
      // OAuth avatar hosts are not on the image optimizer allowlist.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" referrerPolicy="no-referrer" className="size-14 rounded-full object-cover" />
    )
  }
  return (
    <span className="grid size-14 place-items-center rounded-full bg-neutral-950 text-lg font-semibold text-white">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  )
}

function ProviderButton({
  provider,
  label,
  pendingLabel,
  pending,
  disabled,
  ready,
  onClick,
}: {
  provider: SocialProvider
  label: string
  pendingLabel: string
  pending: boolean
  disabled: boolean
  ready: boolean
  onClick: () => void
}) {
  const tone =
    provider === "facebook"
      ? "bg-[#1877F2] text-white hover:bg-[#1666d8]"
      : provider === "apple"
        ? "bg-neutral-950 text-white hover:bg-neutral-800"
        : "border border-neutral-300 bg-white text-neutral-950 hover:bg-neutral-50"
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={pending}
      className={`relative flex h-12 w-full items-center justify-center rounded-xl px-12 text-sm font-medium transition disabled:opacity-60 ${tone} ${ready ? "" : "opacity-80"}`}
    >
      <span className="absolute left-4 grid size-5 place-items-center">
        {provider === "google" ? <GoogleMark /> : provider === "facebook" ? <FacebookMark /> : <AppleMark />}
      </span>
      {pending ? pendingLabel : label}
    </button>
  )
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.5 5.7-6.6 7.1l.1.1 6.3 5.3C37.4 38.2 44 33 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  )
}

function FacebookMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-white" aria-hidden>
      <path d="M14.5 8.5V6.7c0-.6.4-.7.7-.7H17V3.5h-2.2C12.4 3.5 11 4.9 11 7.2v1.3H9v2.6h2V21h2.7v-9.9h2.2l.3-2.6h-2.7z" />
    </svg>
  )
}

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-white" aria-hidden>
      <path d="M16.4 12.6c0-2.2 1.8-3.3 1.9-3.3-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8s-1.7-.8-2.9-.8c-1.5 0-2.8.9-3.6 2.2-1.5 2.7-.4 6.6 1.1 8.8.7 1.1 1.6 2.2 2.8 2.2 1.1 0 1.5-.7 2.8-.7s1.7.7 2.9.7 1.9-1.1 2.6-2.1c.8-1.2 1.2-2.4 1.2-2.4s-2.3-.9-2.3-3.7zM14.8 6.4c.6-.7 1-1.8.9-2.9-1 .1-2 .6-2.6 1.4-.6.7-1.1 1.7-.9 2.7 1 .1 2-.5 2.6-1.2z" />
    </svg>
  )
}
