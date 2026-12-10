"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useI18n, usePageTitle } from "@/components/i18n-provider"

function orderNumbers(value: string | null) {
  if (!value) return []
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => /^SH-[A-Z0-9]{8}$/.test(item) || /^ord_[0-9a-f-]{36}$/i.test(item))
}

export function CheckoutSuccess() {
  const { t } = useI18n()
  const params = useSearchParams()
  const numbers = orderNumbers(params.get("n"))
  usePageTitle(t.checkout.successTitle)

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-20">
      <h1 className="text-3xl font-semibold tracking-tight">{t.checkout.successTitle}</h1>
      <p className="mt-3 text-sm leading-6 text-neutral-600">{t.checkout.successBody}</p>
      {numbers.length > 0 && (
        <ul className="mt-8 grid gap-3">
          {numbers.map((number) => (
            <li key={number} className="rounded-2xl border border-neutral-200 px-4 py-3">
              <p className="text-xs text-neutral-500">{t.checkout.orderNumber}</p>
              <p className="mt-1 font-mono text-lg font-medium tracking-wide">{number}</p>
            </li>
          ))}
        </ul>
      )}
      <Link href="/" className="mt-8 inline-flex h-12 items-center justify-center rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white">
        {t.checkout.home}
      </Link>
    </div>
  )
}
