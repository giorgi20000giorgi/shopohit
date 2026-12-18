"use client"

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ForwarderMark } from "@/components/forwarder-mark"
import { Input } from "@/components/ui/input"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import { usePublicPrice } from "@/components/price"
import { formatUsdEquivalent } from "@/lib/products/money"
import { useCart } from "@/lib/cart"
import { CheckoutPayment, checkoutDraftStorageKey, clearCheckoutSession, type CheckoutDraft } from "@/components/checkout-payment"
import { SignaturePad } from "@/components/signature-pad"
import { confirmCheckout, type CheckoutError } from "@/lib/orders/actions"
import { freightTermsText, TERMS_VERSION } from "@/lib/orders/terms"

type Contact = {
  firstName: string
  lastName: string
  email: string
  phone: string
}

type Carrier = {
  id: string
  name: string
  info: string
  warning: string
  registerUrl: string
  registerLabel: string
}

export function CheckoutView({
  signedIn,
  contact,
  carriers,
  publishableKey,
}: {
  signedIn: boolean
  contact: Contact
  carriers: Carrier[]
  publishableKey: string
}) {
  const { t } = useI18n()
  const { format, local } = usePublicPrice()
  const router = useRouter()
  const { items, subtotal, clear, removeProducts, setPrices } = useCart()
  const [firstName, setFirstName] = useState(contact.firstName)
  const [lastName, setLastName] = useState(contact.lastName)
  const [email, setEmail] = useState(contact.email)
  const [phone, setPhone] = useState(contact.phone)
  const [forwarderId, setForwarderId] = useState("")
  const [roomId, setRoomId] = useState("")
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [termsAcceptedAt, setTermsAcceptedAt] = useState("")
  const [customerSignature, setCustomerSignature] = useState("")
  const [step, setStep] = useState<1 | 2>(1)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<CheckoutError | null>(null)
  const paymentRef = useRef<HTMLDivElement>(null)
  usePageTitle(t.checkout.title)

  const message =
    error === "contact"
      ? t.checkout.contactRequired
      : error === "phone"
        ? t.checkout.phoneInvalid
        : error === "room"
          ? t.checkout.roomRequired
          : error === "forwarder"
            ? t.checkout.chooseCarrier
            : error === "empty"
              ? t.checkout.empty
              : error === "auth"
                ? t.checkout.signIn
                : error === "payment"
                  ? t.checkout.paymentFailed
                  : error === "terms"
                    ? t.checkout.termsRequired
                      : error === "signature"
                      ? t.checkout.signatureRequired
                      : error === "stock"
                        ? t.checkout.stockGone
                        : error === "verify"
                          ? t.checkout.verifyFailed
                          : error
                            ? t.checkout.failed
                            : null

  const draft: CheckoutDraft = {
    firstName,
    lastName,
    email,
    phone,
    forwarderId,
    roomId,
    termsAccepted,
    termsAcceptedAt,
    termsVersion: TERMS_VERSION,
    userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
    customerSignature,
    lines: items.map((item) => ({
      productId: item.productSlug,
      qty: item.hotSaleItemId ? 1 : item.qty,
      color: item.color,
      optionLabel: item.optionLabel,
      hotSaleItemId: item.hotSaleItemId,
    })),
  }

  function validate() {
    const phoneValue = phone.replace(/[^\d+\-() ]/g, "").trim()
    if (phoneValue) {
      const digits = phoneValue.replace(/\D/g, "")
      if (digits.length < 6 || digits.length > 15) {
        setError("phone")
        return false
      }
    }
    if (firstName.trim().length < 1 || lastName.trim().length < 1 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("contact")
      return false
    }
    if (!forwarderId || carriers.length === 0) {
      setError("forwarder")
      return false
    }
    if (!/^[A-Za-z0-9-]{2,40}$/.test(roomId.trim())) {
      setError("room")
      return false
    }
    if (step === 2 && (!termsAccepted || !termsAcceptedAt)) {
      setError("terms")
      return false
    }
    if (step === 2 && !customerSignature) {
      setError("signature")
      return false
    }
    setError(null)
    return true
  }

  function continueToPay() {
    if (!validate()) return
    setTermsAccepted(false)
    setTermsAcceptedAt("")
    setCustomerSignature("")
    setStep(2)
    requestAnimationFrame(() => paymentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }))
  }

  function acceptTerms(checked: boolean) {
    setTermsAccepted(checked)
    setTermsAcceptedAt(checked ? new Date().toISOString() : "")
    if (checked) setError(null)
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("redirect_status") !== "succeeded") return
    const paymentIntentId = params.get("payment_intent") ?? ""
    if (!/^pi_[A-Za-z0-9_]+$/.test(paymentIntentId)) return
    const raw = sessionStorage.getItem(checkoutDraftStorageKey())
    if (!raw) return
    let saved: CheckoutDraft
    try {
      saved = JSON.parse(raw) as CheckoutDraft
    } catch {
      return
    }
    let cancel = false
    setPending(true)
    void confirmCheckout({ ...saved, paymentIntentId }).then((result) => {
      if (cancel) return
      if (!result.ok) {
        setError(result.error)
        setPending(false)
        return
      }
      clearCheckoutSession()
      clear()
      router.replace(`/checkout/success?n=${encodeURIComponent(result.orderIds.join(","))}`)
    })
    return () => {
      cancel = true
    }
  }, [clear, router])

  async function confirm(paymentIntentId?: string) {
    setError(null)
    setPending(true)
    try {
      const result = await confirmCheckout({
        firstName,
        lastName,
        email,
        phone,
        forwarderId,
        roomId,
        lines: draft.lines,
        paymentIntentId,
        termsAccepted: draft.termsAccepted,
        termsAcceptedAt: draft.termsAcceptedAt,
        termsVersion: draft.termsVersion,
        userAgent: draft.userAgent || navigator.userAgent,
        customerSignature: draft.customerSignature,
      })
      if (!result.ok) {
        setError(result.error)
        setPending(false)
        return
      }
      clearCheckoutSession()
      clear()
      router.push(`/checkout/success?n=${encodeURIComponent(result.orderIds.join(","))}`)
    } catch {
      setError("save")
      setPending(false)
    }
  }

  if (!signedIn) {
    return (
      <CheckoutShell>
        <p className="text-sm text-neutral-600">{t.checkout.signIn}</p>
        <Link href="/account" className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white">
          {t.checkout.signInAction}
        </Link>
      </CheckoutShell>
    )
  }

  if (items.length === 0) {
    return (
      <CheckoutShell>
        <p className="text-sm text-neutral-600">{error === "stock" ? t.checkout.stockGone : t.checkout.empty}</p>
        <Link href="/catalog" className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white">
          {t.checkout.viewCatalog}
        </Link>
      </CheckoutShell>
    )
  }

  const carrier = carriers.find((item) => item.id === forwarderId)

  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-6 lg:py-16">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold tracking-tight">{t.checkout.title}</h1>
        {step === 1 ? (
          <div className="animate-in fade-in slide-in-from-top-2 duration-300">
            <section className="mt-10">
              <h2 className="text-sm font-medium text-neutral-950">{t.checkout.contact}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label={t.checkout.firstName} value={firstName} onChange={setFirstName} autoComplete="given-name" />
                <Field label={t.checkout.lastName} value={lastName} onChange={setLastName} autoComplete="family-name" />
                <Field label={t.checkout.email} value={email} onChange={setEmail} type="email" autoComplete="email" className="sm:col-span-2" />
                <Field
                  label={t.checkout.phone}
                  hint={t.checkout.optional}
                  value={phone}
                  onChange={setPhone}
                  type="tel"
                  autoComplete="tel"
                  className="sm:col-span-2"
                />
              </div>
            </section>
            <section className="mt-10">
              <h2 className="text-sm font-medium text-neutral-950">{t.checkout.carrier}</h2>
              <p className="mt-1 text-sm text-neutral-500">{t.checkout.carrierHint}</p>
              {carriers.length === 0 ? (
                <p className="mt-4 text-sm text-neutral-600">{t.checkout.noCarrier}</p>
              ) : (
                <div className="mt-4 grid gap-2">
                  {carriers.map((item) => (
                    <CarrierCard
                      key={item.id}
                      carrier={item}
                      selected={item.id === forwarderId}
                      onSelect={() => setForwarderId(item.id)}
                    />
                  ))}
                </div>
              )}
              <div className="mt-4">
                <Field label={t.checkout.room} value={roomId} onChange={setRoomId} placeholder={t.checkout.roomPlaceholder} autoComplete="off" />
              </div>
              <button
                type="button"
                onClick={continueToPay}
                className="mt-6 h-12 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white hover:bg-neutral-800"
              >
                {t.checkout.continueToPay}
              </button>
              {message && <p className="mt-3 text-sm text-red-600">{message}</p>}
            </section>
          </div>
        ) : (
          <div ref={paymentRef} className="animate-in fade-in slide-in-from-top-2 mt-10 duration-300">
            <div className="flex items-start justify-between gap-4 rounded-3xl border border-neutral-200 px-5 py-4">
              <div className="min-w-0 text-sm">
                <p className="font-medium">
                  {firstName.trim()} {lastName.trim()}
                </p>
                <p className="mt-1 truncate text-neutral-500">{email.trim()}</p>
                {phone.trim() ? <p className="truncate text-neutral-500">{phone.trim()}</p> : null}
                <p className="mt-3 font-medium">{carrier?.name}</p>
                <p className="text-neutral-500">{roomId.trim()}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTermsAccepted(false)
                  setTermsAcceptedAt("")
                  setCustomerSignature("")
                  setStep(1)
                }}
                className="shrink-0 text-sm font-medium underline underline-offset-4"
              >
                {t.checkout.change}
              </button>
            </div>
            <div className="mt-6 rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm leading-6 text-neutral-700">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(event) => acceptTerms(event.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-neutral-950"
                />
                <span>
                  {freightTermsText(carrier?.name ?? "", roomId)}
                  {t.checkout.termsLocal(carrier?.name ?? "", roomId.trim()) !== freightTermsText(carrier?.name ?? "", roomId) ? (
                    <span className="mt-2 block text-neutral-500">{t.checkout.termsLocal(carrier?.name ?? "", roomId)}</span>
                  ) : null}
                </span>
              </label>
              <SignaturePad label={t.checkout.signBelow} clearLabel={t.checkout.clearSignature} onChange={setCustomerSignature} />
            </div>
            <CheckoutPayment
              className="mt-8"
              publishableKey={publishableKey}
              draft={draft}
              canPay={carriers.length > 0 && termsAccepted && customerSignature.length > 0}
              pending={pending}
              validate={validate}
              onPaid={async (paymentIntentId) => {
                await confirm(paymentIntentId)
              }}
              onStock={(productIds) => {
                removeProducts(productIds)
                setError("stock")
              }}
              onPrices={(prices) => {
                setPrices(prices.map((item) => ({ productSlug: item.productId, price: item.price })))
              }}
              onError={(next) => {
                setError((current) => (next === null && current === "stock" ? current : next))
              }}
            />
            {message && <p className="mt-3 text-sm text-red-600">{message}</p>}
          </div>
        )}
      </div>
      <aside className="h-fit min-w-0 rounded-3xl border border-neutral-200 bg-neutral-50 p-5 lg:sticky lg:top-24">
        <h2 className="text-sm font-medium">{t.checkout.summary}</h2>
        <ul className="mt-4 grid min-w-0 gap-4">
          {items.map((item) => (
            <li key={item.lineId} className="flex min-w-0 gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-white">
                <Image src={item.image} alt="" fill unoptimized={item.image.startsWith("https://")} sizes="56px" className="object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="truncate text-xs text-neutral-500">
                  {item.brand}
                  {item.color ? ` · ${item.color}` : ""}
                  {item.optionLabel ? ` · ${item.optionLabel}` : ""}
                  {` · × ${item.qty}`}
                </p>
              </div>
              <p className="text-sm font-medium">{format(item.price * item.qty)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex items-center justify-between border-t border-neutral-200 pt-4">
          <span className="text-sm text-neutral-600">{t.checkout.total}</span>
          <span className="text-right text-base font-semibold">
            {format(subtotal)}
            {local ? <span className="ml-2 text-sm font-normal text-neutral-400">{formatUsdEquivalent(subtotal)}</span> : null}
          </span>
        </div>
      </aside>
    </div>
  )
}

function CarrierCard({
  carrier,
  selected,
  onSelect,
}: {
  carrier: Carrier
  selected: boolean
  onSelect: () => void
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const label = carrier.registerLabel || t.checkout.register
  return (
    <div
      className={`rounded-2xl border px-4 py-3 transition ${
        selected ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 bg-white"
      }`}
    >
      <div className="flex items-start gap-3">
        <button type="button" aria-pressed={selected} onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-3 text-left text-sm font-medium">
          <ForwarderMark name={carrier.name} />
          <span className="min-w-0">{carrier.name}</span>
        </button>
        {carrier.info ? (
          <button
            type="button"
            aria-label={t.checkout.carrierInfo}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold ${
              selected ? "border-white/40 text-white hover:border-white" : "border-neutral-300 text-neutral-600 hover:border-neutral-950"
            }`}
          >
            ?
          </button>
        ) : null}
      </div>
      {open && carrier.info ? (
        <p role="tooltip" className="mt-3 rounded-xl bg-white px-3 py-2 text-sm leading-6 font-normal text-neutral-700">
          {carrier.info}
        </p>
      ) : null}
      {carrier.warning ? (
        <p className={`mt-2 text-sm leading-6 ${selected ? "text-white/80" : "text-neutral-600"}`}>{carrier.warning}</p>
      ) : null}
      {carrier.registerUrl ? (
        <a
          href={carrier.registerUrl}
          target="_blank"
          rel="noreferrer"
          className={`mt-2 inline-block text-sm underline underline-offset-4 ${selected ? "text-white" : "text-neutral-950"}`}
        >
          {label}
        </a>
      ) : null}
    </div>
  )
}

function CheckoutShell({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  usePageTitle(t.checkout.title)
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{t.checkout.title}</h1>
      <div className="mt-8">{children}</div>
    </div>
  )
}

function Field({
  label,
  hint,
  value,
  onChange,
  className,
  ...props
}: {
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  className?: string
} & Omit<ComponentProps<typeof Input>, "value" | "onChange" | "className">) {
  return (
    <label className={`grid gap-1.5 text-sm ${className ?? ""}`}>
      <span className="font-medium text-neutral-700">
        {label}
        {hint ? <span className="ml-2 font-normal text-neutral-400">{hint}</span> : null}
      </span>
      <Input value={value} onChange={(event) => onChange(event.target.value)} className="h-12 bg-white" {...props} />
    </label>
  )
}
