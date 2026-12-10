import { Suspense } from "react"
import type { Metadata } from "next"
import { CheckoutSuccess } from "@/components/checkout-success"

export const metadata: Metadata = {
  title: "შეკვეთა მიღებულია",
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-64 w-full max-w-md animate-pulse px-4 py-20" />}>
      <CheckoutSuccess />
    </Suspense>
  )
}
