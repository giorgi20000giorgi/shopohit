"use client"

import { useActionState, useState } from "react"
import { signIn, signOut } from "next-auth/react"
import { AppleMark, FacebookMark, GoogleMark } from "@/components/brand-marks"
import { Logo } from "@/components/logo"
import { Input } from "@/components/ui/input"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import { registerWithEmail, signInWithEmail, type EmailAuthState } from "@/lib/auth/actions"
import type { AccountProvider, SocialProvider } from "@/lib/auth/customers"

const providers: SocialProvider[] = ["google", "facebook", "apple"]
const initialEmailState: EmailAuthState = { error: null }

export function AccountView({
  user,
  enabled,
  error,
}: {
  user: {
    name: string
    email: string
    image: string
    provider: AccountProvider | ""
  } | null
  enabled: Record<SocialProvider, boolean>
  error: string | null
}) {
  const { t } = useI18n()
  const [mode, setMode] = useState<"register" | "signin">("register")
  const [pending, setPending] = useState<SocialProvider | "out" | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  usePageTitle(user ? t.account.title : mode === "register" ? t.account.registerTitle : t.account.signInTitle)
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
          </>
        )}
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

function SignedIn({
  user,
  pending,
  onSignOut,
}: {
  user: { name: string; email: string; image: string; provider: AccountProvider | "" }
  pending: boolean
  onSignOut: () => void
}) {
  const { t } = useI18n()
  const label = user.name || user.email || t.account.title
  const providerName =
    user.provider === "google"
      ? "Google"
      : user.provider === "facebook"
        ? "Facebook"
        : user.provider === "apple"
          ? "Apple"
          : user.provider === "email"
            ? t.account.email
            : ""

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
