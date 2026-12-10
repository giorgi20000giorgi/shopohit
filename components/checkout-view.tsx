"use client"

import { useEffect, useState, type ComponentProps, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import { formatPrice } from "@/lib/catalog"
import { useCart } from "@/lib/cart"
import { CheckoutPayment, checkoutDraftStorageKey, clearCheckoutSession, type CheckoutDraft } from "@/components/checkout-payment"
import { confirmCheckout, type CheckoutError } from "@/lib/orders/actions"

type Contact = {
  firstName: string
  lastName: string
  email: string
  phone: string
}

export function CheckoutView({
  signedIn,
  contact,
  carriers,
  publishableKey,
}: {
  signedIn: boolean
  contact: Contact
  carriers: { id: string; name: string }[]
  publishableKey: string
}) {
  const { t } = useI18n()
  const router = useRouter()
  const { items, subtotal, clear } = useCart()
  const [firstName, setFirstName] = useState(contact.firstName)
  const [lastName, setLastName] = useState(contact.lastName)
  const [email, setEmail] = useState(contact.email)
  const [phone, setPhone] = useState(contact.phone)
  const [forwarderId, setForwarderId] = useState("")
  const [roomId, setRoomId] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<CheckoutError | null>(null)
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
    lines: items.map((item) => ({
      productId: item.productSlug,
      qty: item.qty,
      color: item.color,
      optionLabel: item.optionLabel,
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
    setError(null)
    return true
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
        <p className="text-sm text-neutral-600">{t.checkout.empty}</p>
        <Link href="/catalog" className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white">
          {t.checkout.viewCatalog}
        </Link>
      </CheckoutShell>
    )
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-6 lg:py-16">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold tracking-tight">{t.checkout.title}</h1>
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
              {carriers.map((carrier) => {
                const selected = carrier.id === forwarderId
                return (
                  <button
                    key={carrier.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setForwarderId(carrier.id)}
                    className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
                      selected ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 bg-white hover:border-neutral-400"
                    }`}
                  >
                    {carrier.name}
                  </button>
                )
              })}
            </div>
          )}
          {forwarderId && (
            <div className="mt-4">
              <Field label={t.checkout.room} value={roomId} onChange={setRoomId} placeholder={t.checkout.roomPlaceholder} autoComplete="off" />
            </div>
          )}
        </section>
        <CheckoutPayment
          publishableKey={publishableKey}
          draft={draft}
          canPay={carriers.length > 0}
          pending={pending}
          validate={validate}
          onPaid={async (paymentIntentId) => {
            await confirm(paymentIntentId)
          }}
        />
        {message && <p className="mt-6 text-sm text-red-600">{message}</p>}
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
              <p className="text-sm font-medium">{formatPrice(item.price * item.qty)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex items-center justify-between border-t border-neutral-200 pt-4">
          <span className="text-sm text-neutral-600">{t.checkout.total}</span>
          <span className="text-base font-semibold">{formatPrice(subtotal)}</span>
        </div>
        {publishableKey ? null : (
          <button
            type="button"
            disabled={pending || carriers.length === 0}
            onClick={() => void confirm()}
            className="mt-5 h-12 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
          >
            {pending ? t.checkout.confirming : t.checkout.confirm}
          </button>
        )}
      </aside>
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
