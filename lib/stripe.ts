import Stripe from "stripe"

export function stripeSecretKey() {
  return process.env.STRIPE_SECRET_KEY?.trim() ?? ""
}

export function stripePublishableKey() {
  return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? ""
}

export function stripeServer() {
  const key = stripeSecretKey()
  if (!key) return null
  return new Stripe(key)
}
