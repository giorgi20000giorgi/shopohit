"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { signIn, signOut } from "next-auth/react"
import { AccountHub } from "@/components/account-hub"
import type { AccountForwarder, AccountProfile, AccountViewId } from "@/lib/account/views"
import { AppleMark, FacebookMark, GoogleMark } from "@/components/brand-marks"
import { Logo } from "@/components/logo"
import { Input } from "@/components/ui/input"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import { registerWithEmail, signInWithEmail, type EmailAuthState } from "@/lib/auth/actions"
import type { AccountProvider, SocialProvider } from "@/lib/auth/customers"
import type { AccountOrder } from "@/lib/orders/present"

const providers: SocialProvider[] = ["google", "facebook", "apple"]
const initialEmailState: EmailAuthState = { error: null }

export function AccountView({
  user,
  enabled,
  error,
  orders,
  profile,
  forwarders,
  view,
}: {
  user: {
    name: string
    email: string
    image: string
    provider: AccountProvider | ""
  } | null
  enabled: Record<SocialProvider, boolean>
  error: string | null
  orders: AccountOrder[]
  profile: AccountProfile
  forwarders: AccountForwarder[]
  view: AccountViewId | ""
}) {
  const { t } = useI18n()
  const [mode, setMode] = useState<"register" | "signin">("signin")
  const [pending, setPending] = useState<SocialProvider | "out" | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  usePageTitle(user ? undefined : mode === "register" ? t.account.registerTitle : t.account.signInTitle)
  const notice = localError ?? errorMessage(error, t.account)

  async function start(provider: SocialProvider) {
    if (!enabled[provider]) {
      setLocalError(t.account.notReady)
      return
    }
    setLocalError(null)
    setPending(provider)
    try {
      await signIn(provider, { callbackUrl: "/" })
    } catch {
      setPending(null)
      setLocalError(t.account.failed)
    }
  }

  async function leave() {
    setPending("out")
    await signOut({ callbackUrl: "/account" })
  }

  if (user) {
    return (
      <AccountHub
        user={user}
        orders={orders}
        profile={profile}
        forwarders={forwarders}
        view={view}
        signingOut={pending === "out"}
        onSignOut={() => void leave()}
      />
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 px-4 py-16">
      <div className="w-full rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
        <Logo />
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">
              {mode === "register" ? t.account.registerTitle : t.account.signInTitle}
            </h1>
            <p className="mt-2 text-sm leading-6 text-neutral-500">{t.account.lead}</p>
            <div className="mt-6 grid gap-3">
              {providers.map((provider) => (
                <ProviderButton
                  key={provider}
                  provider={provider}
                  label={t.account[provider]}
                  pendingLabel={t.account.signingIn}
                  pending={pending === provider}
                  disabled={pending !== null}
                  onClick={() => void start(provider)}
                />
              ))}
            </div>
            <div className="my-5 flex items-center gap-3 text-xs text-neutral-400">
              <span className="h-px flex-1 bg-neutral-200" />
              {t.account.or}
              <span className="h-px flex-1 bg-neutral-200" />
            </div>
            <EmailForm key={mode} mode={mode} />
            <button
              type="button"
              className="mt-4 text-sm text-neutral-600 underline-offset-4 hover:underline"
              onClick={() => {
                setLocalError(null)
                setMode((current) => (current === "register" ? "signin" : "register"))
              }}
            >
              {mode === "register" ? t.account.switchToSignIn : t.account.switchToRegister}
            </button>
            {notice ? <p className="mt-4 text-sm text-red-600">{notice}</p> : null}
      </div>
    </div>
  )
}

function errorMessage(
  error: string | null,
  copy: { cancelled: string; notReady: string; failed: string; blocked: string },
) {
  if (!error) return null
  if (error === "Blocked") return copy.blocked
  if (error === "AccessDenied") return copy.cancelled
  if (error === "Configuration") return copy.notReady
  return copy.failed
}

function EmailForm({ mode }: { mode: "register" | "signin" }) {
  const { t } = useI18n()
  const action = mode === "register" ? registerWithEmail : signInWithEmail
  const [state, formAction, pending] = useActionState(action, initialEmailState)
  const message =
    state.error === "exists"
      ? t.account.emailTaken
      : state.error === "weak"
        ? t.account.weak
        : state.error === "blocked"
          ? t.account.blocked
          : state.error === "bad"
            ? t.account.badLogin
            : state.error === "invalid"
            ? t.account.badLogin
            : null

  return (
    <form action={formAction} className="grid gap-3">
      {mode === "register" ? (
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{t.account.name}</span>
          <Input name="name" autoComplete="name" required minLength={2} className="h-11" />
        </label>
      ) : null}
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">{t.account.email}</span>
        <Input name="email" type="email" autoComplete="email" required className="h-11" />
      </label>
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">{t.account.password}</span>
        <Input
          name="password"
          type="password"
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          required
          minLength={mode === "register" ? 8 : 1}
          className="h-11"
        />
      </label>
      {mode === "signin" ? (
        <div className="-mt-1 flex justify-end">
          <Link
            href="/account/reset"
            className="text-sm font-semibold text-neutral-950 underline underline-offset-4"
          >
            {t.account.forgot}
          </Link>
        </div>
      ) : null}
      {message ? <p className="text-sm text-red-600">{message}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
      >
        {pending ? t.account.signingIn : mode === "register" ? t.account.create : t.account.signInTitle}
      </button>
    </form>
  )
}

function ProviderButton({
  provider,
  label,
  pendingLabel,
  pending,
  disabled,
  onClick,
}: {
  provider: SocialProvider
  label: string
  pendingLabel: string
  pending: boolean
  disabled: boolean
  onClick: () => void
}) {
  const tone =
    provider === "facebook"
      ? "bg-[#0866FF] text-white hover:bg-[#0654d4]"
      : provider === "apple"
        ? "bg-black text-white hover:bg-neutral-800"
        : "border border-neutral-300 bg-white text-neutral-950 hover:bg-neutral-50"
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={pending}
      className={`relative flex h-12 w-full items-center justify-center rounded-xl px-12 text-sm font-medium transition disabled:opacity-60 ${tone}`}
    >
      <span className="absolute left-4 grid size-5 place-items-center">
        {provider === "google" ? <GoogleMark /> : provider === "facebook" ? <FacebookMark /> : <AppleMark />}
      </span>
      {pending ? pendingLabel : label}
    </button>
  )
}
