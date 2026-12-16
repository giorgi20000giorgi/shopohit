import { Suspense } from "react"
import type { Metadata } from "next"
import { CheckoutView } from "@/components/checkout-view"
import { forwardersForCheckout } from "@/lib/countries/forwarders"
import { getPublicContext } from "@/lib/countries/context"
import { checkoutContact } from "@/lib/orders/actions"
import { stripePublishableKey } from "@/lib/stripe"

export const metadata: Metadata = {
  title: "შეკვეთა",
}

export const maxDuration = 90

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-80 w-full max-w-5xl animate-pulse px-4 py-16" />}>
      <CheckoutGate />
    </Suspense>
  )
}

async function CheckoutGate() {
  const [contact, context] = await Promise.all([checkoutContact(), getPublicContext()])
  const carriers = forwardersForCheckout(context.countries, context.country).map((item) => ({
    id: item.id,
    name: item.name,
    info: item.info,
    warning: item.warning,
    registerUrl: item.registerUrl,
    registerLabel: item.registerLabel,
  }))
  return (
    <CheckoutView
      signedIn={contact !== null}
      contact={contact ?? { firstName: "", lastName: "", email: "", phone: "" }}
      carriers={carriers}
      publishableKey={stripePublishableKey()}
    />
  )
}
