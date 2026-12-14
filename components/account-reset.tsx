"use client"

import { useActionState } from "react"
import Link from "next/link"
import { Logo } from "@/components/logo"
import { Input } from "@/components/ui/input"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import { requestResetAction, saveResetAction, type ResetState } from "@/lib/auth/reset-actions"

const initial: ResetState = { status: "idle" }

export function AccountReset({ token }: { token: string }) {
  const { t } = useI18n()
  usePageTitle(t.account.resetTitle)
  const [requestState, requestAction, requestPending] = useActionState(requestResetAction, initial)
  const [saveState, saveAction, savePending] = useActionState(saveResetAction, initial)
  const state = token ? saveState : requestState
  const message =
    state.status === "sent"
      ? t.account.resetSent
      : state.status === "done"
        ? t.account.resetDone
        : state.status === "limited"
          ? t.account.resetLimited
          : state.status === "expired"
            ? t.account.resetExpired
            : state.status === "weak"
              ? t.account.weak
              : state.status === "invalid"
                ? t.account.resetLead
                : null

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 px-4 py-16">
      <div className="w-full rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
        <Logo />
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">{t.account.resetTitle}</h1>
        <p className="mt-2 text-sm leading-6 text-neutral-500">{token ? t.account.resetNew : t.account.resetLead}</p>
        {token ? (
          <form action={saveAction} className="mt-6 grid gap-3">
            <input type="hidden" name="token" value={token} />
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">{t.account.resetNew}</span>
              <Input name="password" type="password" autoComplete="new-password" required minLength={8} className="h-11" />
            </label>
            <button
              type="submit"
              disabled={savePending || saveState.status === "done"}
              className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
            >
              {t.account.resetSave}
            </button>
          </form>
        ) : (
          <form action={requestAction} className="mt-6 grid gap-3">
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">{t.account.email}</span>
              <Input name="email" type="email" autoComplete="email" required className="h-11" />
            </label>
            <button
              type="submit"
              disabled={requestPending}
              className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
            >
              {t.account.resetTitle}
            </button>
          </form>
        )}
        {message ? <p className="mt-4 text-sm text-neutral-700">{message}</p> : null}
        <Link href="/account" className="mt-4 inline-block text-sm text-neutral-600 underline-offset-4 hover:underline">
          {t.account.resetBack}
        </Link>
      </div>
    </div>
  )
}
