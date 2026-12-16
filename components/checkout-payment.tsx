"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { loadStripe, type Stripe, type StripeExpressCheckoutElementClickEvent, type StripeExpressCheckoutElementConfirmEvent } from "@stripe/stripe-js"
import { Elements, ExpressCheckoutElement, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { useI18n } from "@/components/i18n-provider"
import { beginCheckoutPayment, stageCheckoutDraft, type CheckoutError } from "@/lib/orders/actions"
import { TERMS_VERSION } from "@/lib/orders/terms"

const draftKey = "shopohit-checkout-draft"
const attemptKey = "shopohit-checkout-attempt"

export type CheckoutDraft = {
  firstName: string
  lastName: string
  email: string
  phone: string
  forwarderId: string
  roomId: string
  termsAccepted: boolean
  termsAcceptedAt: string
  termsVersion: string
  userAgent: string
  customerSignature: string
  lines: { productId: string; qty: number; color: string; optionLabel: string; hotSaleItemId?: string }[]
}

const stripeCache = new Map<string, Promise<Stripe | null>>()

function stripePromise(key: string) {
  const cached = stripeCache.get(key)
  if (cached) return cached
  const created = loadStripe(key)
  stripeCache.set(key, created)
  return created
}

const appearance = {
  theme: "stripe" as const,
  variables: {
    colorPrimary: "#0a0a0a",
    colorBackground: "#ffffff",
    colorText: "#0a0a0a",
    colorDanger: "#dc2626",
    borderRadius: "12px",
    fontFamily: "ui-sans-serif, system-ui, sans-serif",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": { border: "1px solid #e5e5e5", boxShadow: "none", padding: "12px 14px" },
    ".Input:focus": { border: "1px solid #0a0a0a", boxShadow: "none" },
    ".Label": { fontWeight: "500", color: "#404040" },
  },
}

const expressOptions = {
  buttonHeight: 48,
  buttonTheme: { applePay: "black" as const, googlePay: "white" as const },
  buttonType: { applePay: "plain" as const, googlePay: "plain" as const },
  layout: { maxColumns: 2, maxRows: 1, overflow: "never" as const },
  paymentMethods: {
    applePay: "always" as const,
    googlePay: "always" as const,
    link: "never" as const,
    paypal: "never" as const,
    amazonPay: "never" as const,
    klarna: "never" as const,
  },
}

const cardOptions = {
  layout: { type: "tabs" as const, defaultCollapsed: false },
  wallets: { applePay: "never" as const, googlePay: "never" as const, link: "never" as const },
  fields: {
    billingDetails: {
      name: "never" as const,
      email: "never" as const,
      phone: "never" as const,
      address: "never" as const,
    },
  },
}

function remember(draft: CheckoutDraft) {
  sessionStorage.setItem(draftKey, JSON.stringify(draft))
}

function attemptId() {
  const existing = sessionStorage.getItem(attemptKey) ?? ""
  if (/^[0-9a-f-]{36}$/i.test(existing)) return existing
  const created = crypto.randomUUID()
  sessionStorage.setItem(attemptKey, created)
  return created
}

export function clearCheckoutSession() {
  sessionStorage.removeItem(draftKey)
  sessionStorage.removeItem(attemptKey)
}

export function CheckoutPayment({
  publishableKey,
  draft,
  canPay,
  pending,
  validate,
  onPaid,
  onStock,
  onPrices,
  onError,
  className = "mt-10",
}: {
  publishableKey: string
  draft: CheckoutDraft
  canPay: boolean
  pending: boolean
  validate: () => boolean
  onPaid: (paymentIntentId: string) => Promise<void>
  onStock: (productIds: string[]) => void
  onPrices: (prices: { productId: string; price: number }[]) => void
  onError: (error: CheckoutError | null) => void
  className?: string
}) {
  const lineKey = draft.lines.map((line) => `${line.productId}:${line.qty}`).join(",")
  const linesRef = useRef(draft.lines)
  linesRef.current = draft.lines
  const draftRef = useRef(draft)
  draftRef.current = draft
  const [clientSecret, setClientSecret] = useState("")
  const [loading, setLoading] = useState(Boolean(publishableKey && draft.termsAccepted))
  const [retry, setRetry] = useState(0)
  const termsReady = draft.termsAccepted && draft.termsAcceptedAt && draft.termsVersion === TERMS_VERSION
  const stockRef = useRef(onStock)
  const pricesRef = useRef(onPrices)
  const errorRef = useRef(onError)
  stockRef.current = onStock
  pricesRef.current = onPrices
  errorRef.current = onError

  useEffect(() => {
    if (!publishableKey || !termsReady) {
      setClientSecret("")
      setLoading(false)
      return
    }
    let cancel = false
    setLoading(true)
    setClientSecret("")
    const current = draftRef.current
    void beginCheckoutPayment({
      lines: linesRef.current,
      attempt: attemptId(),
      forwarderId: current.forwarderId,
      roomId: current.roomId,
      termsAccepted: current.termsAccepted,
      termsAcceptedAt: current.termsAcceptedAt,
      termsVersion: current.termsVersion,
      userAgent: current.userAgent || navigator.userAgent,
    }).then((result) => {
      if (cancel) return
      if (!result.ok) {
        if (result.error === "stock") stockRef.current(result.removedIds ?? [])
        errorRef.current(result.error)
        setLoading(false)
        return
      }
      pricesRef.current(result.prices)
      errorRef.current(null)
      setClientSecret(result.clientSecret)
      setLoading(false)
    }).catch(() => {
      if (!cancel) {
        errorRef.current("verify")
        setLoading(false)
      }
    })
    return () => {
      cancel = true
    }
  }, [publishableKey, lineKey, termsReady, draft.forwarderId, draft.roomId, draft.termsAcceptedAt, retry])

  if (!publishableKey || !termsReady || !clientSecret) {
    return (
      <PaymentShell
        className={className}
        disabled={!canPay || !termsReady}
        paying={loading || pending}
        onCheck={loading || pending ? undefined : () => setRetry((value) => value + 1)}
      />
    )
  }

  return (
    <Elements stripe={stripePromise(publishableKey)} options={{ clientSecret, appearance }}>
      <LivePayment
        className={className}
        clientSecret={clientSecret}
        draft={draft}
        canPay={canPay}
        pending={pending}
        validate={validate}
        onPaid={onPaid}
      />
    </Elements>
  )
}

function LivePayment({
  className,
  clientSecret,
  draft,
  canPay,
  pending,
  validate,
  onPaid,
}: {
  className: string
  clientSecret: string
  draft: CheckoutDraft
  canPay: boolean
  pending: boolean
  validate: () => boolean
  onPaid: (paymentIntentId: string) => Promise<void>
}) {
  const stripe = useStripe()
  const elements = useElements()
  const { t } = useI18n()
  const [paying, setPaying] = useState(false)
  const [cardError, setCardError] = useState("")
  const busy = paying || pending || !stripe || !elements

  async function charge(event?: StripeExpressCheckoutElementConfirmEvent) {
    if (!stripe || !elements) return
    if (!canPay || !validate()) {
      event?.paymentFailed({ reason: "fail" })
      return
    }
    remember(draft)
    setCardError("")
    setPaying(true)
    const paymentIntentId = clientSecret.split("_secret_")[0] ?? ""
    let staged: Awaited<ReturnType<typeof stageCheckoutDraft>>
    try {
      staged = await stageCheckoutDraft({
        paymentIntentId,
        firstName: draft.firstName,
        lastName: draft.lastName,
        email: draft.email,
        phone: draft.phone,
        forwarderId: draft.forwarderId,
        roomId: draft.roomId,
        lines: draft.lines,
        termsAccepted: draft.termsAccepted,
        termsAcceptedAt: draft.termsAcceptedAt,
        termsVersion: draft.termsVersion,
        userAgent: draft.userAgent || navigator.userAgent,
        customerSignature: draft.customerSignature,
      })
    } catch {
      setCardError(t.checkout.paymentFailed)
      event?.paymentFailed({ reason: "fail" })
      setPaying(false)
      return
    }
    if (!staged.ok) {
      setCardError(t.checkout.paymentFailed)
      event?.paymentFailed({ reason: "fail" })
      setPaying(false)
      return
    }
    let error: { message?: string } | undefined
    let paymentIntent: { id: string; status: string } | undefined
    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/checkout`,
          payment_method_data: {
            billing_details: {
              name: `${draft.firstName} ${draft.lastName}`.trim(),
              email: draft.email,
              phone: draft.phone.trim() || undefined,
              address: {
                country: "US",
                postal_code: "19702",
                state: "DE",
                city: "Newark",
                line1: "Christiana Mall",
              },
            },
          },
        },
        redirect: "if_required",
      })
      error = result.error
      paymentIntent = result.paymentIntent
    } catch (failure) {
      setCardError(failure instanceof Error ? failure.message : t.checkout.paymentFailed)
      event?.paymentFailed({ reason: "fail" })
      setPaying(false)
      return
    }
    if (error || paymentIntent?.status !== "succeeded") {
      setCardError(error?.message || t.checkout.paymentFailed)
      event?.paymentFailed({ message: error?.message })
      setPaying(false)
      return
    }
    await onPaid(paymentIntent.id)
    setPaying(false)
  }

  function onWalletClick(event: StripeExpressCheckoutElementClickEvent) {
    if (!canPay || !validate()) {
      event.reject()
      return
    }
    remember(draft)
    event.resolve()
  }

  const locked = !canPay

  return (
    <div className={`${className} grid gap-3`}>
      {locked ? <p className="text-sm text-neutral-500">{t.checkout.payLockedHint}</p> : null}
      <div className={`grid gap-4 ${locked ? "pointer-events-none opacity-50" : ""}`} aria-disabled={locked}>
        <ExpressCheckoutElement options={expressOptions} onClick={onWalletClick} onConfirm={(event) => void charge(event)} />
        <CardDivider label={t.checkout.payWithCard} />
        <div>
          <div className="mb-2 flex justify-end gap-1.5">
            <VisaMark />
            <MastercardMark />
          </div>
          <PaymentElement options={cardOptions} />
        </div>
        {cardError ? <p className="text-sm text-red-600">{cardError}</p> : null}
        <PayButton disabled={locked || busy} muted={busy} label={busy ? t.checkout.paying : t.checkout.pay} onClick={() => void charge()} />
      </div>
    </div>
  )
}

function PaymentShell({
  className,
  disabled,
  paying,
  onCheck,
}: {
  className: string
  disabled?: boolean
  paying: boolean
  onCheck?: () => void
}) {
  const { t } = useI18n()
  const locked = Boolean(disabled)
  return (
    <div className={`${className} grid gap-3`}>
      {paying ? <p className="text-sm text-neutral-700">{t.checkout.checkingStock}</p> : null}
      {locked ? <p className="text-sm text-neutral-500">{t.checkout.payLockedHint}</p> : null}
      <div className={`grid gap-4 ${locked ? "pointer-events-none opacity-50" : ""}`} aria-disabled={locked}>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" disabled className="flex h-12 items-center justify-center gap-2 rounded-xl bg-black text-sm font-medium text-white disabled:opacity-100">
            <AppleMark />
            Apple Pay
          </button>
          <button type="button" disabled className="flex h-12 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white text-sm font-medium text-neutral-950 disabled:opacity-100">
            <GoogleMark />
            Google Pay
          </button>
        </div>
        <CardDivider label={t.checkout.payWithCard} />
        <div className="grid gap-3">
          <ShellField label={t.checkout.cardNumber} logos={<><VisaMark /><MastercardMark /></>} />
          <div className="grid grid-cols-2 gap-3">
            <ShellField label={t.checkout.expiry} hint="MM / YY" />
            <ShellField label={t.checkout.cvc} hint="CVC" />
          </div>
        </div>
        <PayButton
          disabled={locked || paying || !onCheck}
          muted={paying || locked}
          label={paying ? t.checkout.checkingStock : t.checkout.pay}
          onClick={onCheck}
        />
      </div>
    </div>
  )
}

function CardDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-neutral-200" />
      <span className="text-xs text-neutral-500">{label}</span>
      <span className="h-px flex-1 bg-neutral-200" />
    </div>
  )
}

function ShellField({ label, hint, logos }: { label: string; hint?: string; logos?: ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 flex items-center justify-between gap-3 text-sm font-medium text-neutral-700">
        {label}
        {logos ? <span className="flex gap-1.5">{logos}</span> : null}
      </span>
      <div className="flex h-12 items-center rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-300">{hint}</div>
    </div>
  )
}

function PayButton({ label, disabled, muted, onClick }: { label: string; disabled?: boolean; muted?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`min-h-12 w-full rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium leading-5 text-white hover:bg-neutral-800 ${muted ? "disabled:opacity-60" : "disabled:opacity-100"}`}
    >
      {label}
    </button>
  )
}

function AppleMark() {
  return (
    <svg width="14" height="16" viewBox="0 0 14 17" aria-hidden="true" fill="currentColor">
      <path d="M11.4 8.9c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8s-1.6-.7-2.7-.7C2.9 4.1 1.3 5.2.6 6.9c-1.4 2.4-.4 6 .9 8 .7 1 1.5 2 2.6 2 1 0 1.4-.7 2.7-.7s1.6.7 2.7.7 1.8-1 2.5-2c.8-1.1 1.1-2.2 1.1-2.2s-2.1-.8-2.1-3.5zM9.3 2.7c.6-.7 1-1.7.9-2.7-1 .1-2.1.6-2.7 1.4-.6.7-1.1 1.7-.9 2.6 1 .1 2.1-.5 2.7-1.3z" />
    </svg>
  )
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path fill="#4285F4" d="M15 8.2c0-.5-.1-1-.2-1.5H8v2.8h3.9a3.4 3.4 0 0 1-1.5 2.2v1.8h2.4C14.2 12.2 15 10.4 15 8.2z" />
      <path fill="#34A853" d="M8 15c2 0 3.7-.7 4.9-1.8l-2.4-1.8c-.7.4-1.5.7-2.5.7-1.9 0-3.6-1.3-4.2-3.1H1.3v1.9A7 7 0 0 0 8 15z" />
      <path fill="#FBBC05" d="M3.8 9c-.2-.4-.3-.9-.3-1.5s.1-1 .3-1.5V4.1H1.3a7 7 0 0 0 0 6.8L3.8 9z" />
      <path fill="#EA4335" d="M8 3.6c1.1 0 2.1.4 2.8 1.1l2.1-2.1A7 7 0 0 0 1.3 4.1L3.8 6C4.4 4.2 6.1 3.6 8 3.6z" />
    </svg>
  )
}

function VisaMark() {
  return (
    <span className="inline-flex h-5 items-center rounded border border-neutral-200 bg-white px-1 text-[10px] font-semibold tracking-tight text-[#1a1f71]">
      VISA
    </span>
  )
}

function MastercardMark() {
  return (
    <span className="inline-flex h-5 items-center rounded border border-neutral-200 bg-white px-1" aria-hidden="true">
      <svg width="22" height="14" viewBox="0 0 22 14">
        <circle cx="8" cy="7" r="5" fill="#EB001B" />
        <circle cx="14" cy="7" r="5" fill="#F79E1B" />
        <path d="M11 3.2a5 5 0 0 1 0 7.6 5 5 0 0 1 0-7.6z" fill="#FF5F00" />
      </svg>
    </span>
  )
}

export function checkoutDraftStorageKey() {
  return draftKey
}
