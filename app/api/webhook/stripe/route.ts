import { completePendingPayment } from "@/lib/orders/actions"
import { stripeServer } from "@/lib/stripe"

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? ""
  const stripe = stripeServer()
  if (!secret || !stripe) return new Response(null, { status: 500 })

  const signature = request.headers.get("stripe-signature") ?? ""
  const body = await request.text()
  let event
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret)
  } catch {
    return new Response(null, { status: 400 })
  }

  if (event.type !== "payment_intent.succeeded") return new Response(null, { status: 200 })
  const paymentIntent = event.data.object
  if (!("id" in paymentIntent) || typeof paymentIntent.id !== "string") return new Response(null, { status: 200 })
  if (!paymentIntent.metadata?.customerId) return new Response(null, { status: 200 })

  const result = await completePendingPayment(paymentIntent.id)
  if (!result.ok && result.retry) return new Response(null, { status: 500 })
  return new Response(null, { status: 200 })
}
