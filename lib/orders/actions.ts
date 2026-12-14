"use server"

import { auth } from "@/auth"
import { getCustomerContact, setCustomerPhone } from "@/lib/auth/customers"
import { forwardersForCheckout } from "@/lib/countries/forwarders"
import { getPublicContext } from "@/lib/countries/context"
import { branchForSource, readBranches } from "@/lib/logistics/branches"
import { parseCustomerSignature, readRequestAudit } from "@/lib/orders/audit"
import { placeOrder } from "@/lib/orders/store"
import { parseTermsAcceptance } from "@/lib/orders/terms"
import type { OrderContact, OrderLine } from "@/lib/orders/types"
import { customerUnitPrice } from "@/lib/products/price-adjust"
import { activeShelf } from "@/lib/products/sale-window"
import { readPriceRules } from "@/lib/products/price-rules-store"
import { readStoredProducts } from "@/lib/products/store"
import { stripeServer } from "@/lib/stripe"

export type CheckoutError = "auth" | "contact" | "phone" | "room" | "forwarder" | "empty" | "pickup" | "payment" | "save" | "terms" | "signature"

export type CheckoutTermsInput = {
  termsAccepted?: boolean
  termsAcceptedAt?: string
  termsVersion?: string
  userAgent?: string
  customerSignature?: string
}

export type CheckoutLineInput = {
  productId: string
  qty: number
  color: string
  optionLabel: string
}

function text(value: string, max: number) {
  return value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, max)
}

function phoneOrEmpty(value: string) {
  const phone = value.replace(/[^\d+\-() ]/g, "").trim().slice(0, 20)
  if (!phone) return ""
  const digits = phone.replace(/\D/g, "")
  if (digits.length < 6 || digits.length > 15) return null
  return phone
}

type PreparedCheckout =
  | { ok: false; error: CheckoutError }
  | {
      ok: true
      customerId: string
      forwarderId: string
      forwarderName: string
      roomId: string
      contact: OrderContact
      groups: Map<string, OrderLine[]>
      amount: number
    }

async function prepareCheckout(input: {
  firstName: string
  lastName: string
  email: string
  phone: string
  forwarderId: string
  roomId: string
  lines: CheckoutLineInput[]
}): Promise<PreparedCheckout> {
  const session = await auth()
  const customerId = session?.customerId ?? ""
  if (!customerId || session?.blocked) return { ok: false, error: "auth" }

  const firstName = text(input.firstName, 80)
  const lastName = text(input.lastName, 80)
  const email = text(input.email, 200).toLowerCase()
  const phone = phoneOrEmpty(input.phone)
  const roomId = text(input.roomId, 40)
  if (firstName.length < 1 || lastName.length < 1 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "contact" }
  }
  if (phone === null) return { ok: false, error: "phone" }
  if (!/^[A-Za-z0-9-]{2,40}$/.test(roomId)) return { ok: false, error: "room" }
  if (!Array.isArray(input.lines) || input.lines.length === 0 || input.lines.length > 30) {
    return { ok: false, error: "empty" }
  }

  const [context, branches, products, rules] = await Promise.all([
    getPublicContext(),
    readBranches(),
    readStoredProducts(),
    readPriceRules(),
  ])
  const forwarder = forwardersForCheckout(context.countries, context.country).find((item) => item.id === input.forwarderId)
  if (!forwarder) return { ok: false, error: "forwarder" }

  const byId = new Map(products.map((product) => [product.id, product]))
  const groups = new Map<string, OrderLine[]>()
  for (const raw of input.lines) {
    if (!raw || typeof raw.productId !== "string" || typeof raw.qty !== "number") return { ok: false, error: "empty" }
    if (!Number.isInteger(raw.qty) || raw.qty < 1 || raw.qty > 20) return { ok: false, error: "empty" }
    const product = byId.get(raw.productId)
    const branch = product ? branchForSource(branches, product.source) : null
    if (!product || !branch) return { ok: false, error: "pickup" }
    const line: OrderLine = {
      productId: product.id,
      name: product.name,
      brand: product.brand,
      qty: raw.qty,
      price: customerUnitPrice(activeShelf(product), rules).price,
      color: text(typeof raw.color === "string" ? raw.color : "", 80),
      optionLabel: text(typeof raw.optionLabel === "string" ? raw.optionLabel : "", 80),
    }
    groups.set(branch.id, [...(groups.get(branch.id) ?? []), line])
  }

  const amount = [...groups.values()].flat().reduce((sum, line) => sum + Math.round(line.price * 100) * line.qty, 0)
  if (amount < 50) return { ok: false, error: "payment" }
  return {
    ok: true,
    customerId,
    forwarderId: input.forwarderId,
    forwarderName: forwarder.name,
    roomId,
    contact: { firstName, lastName, email, phone },
    groups,
    amount,
  }
}

function stripeMeta(value: string) {
  return value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 500)
}

async function paymentMetadata(input: {
  customerId: string
  forwarderName: string
  roomId: string
  termsAcceptedAt: string
  userAgent?: string
}) {
  const audit = await readRequestAudit(input.userAgent)
  return {
    customerId: stripeMeta(input.customerId),
    freight_forwarder: stripeMeta(input.forwarderName),
    room_number: stripeMeta(input.roomId),
    terms_accepted_at: stripeMeta(input.termsAcceptedAt),
    client_ip: stripeMeta(audit.clientIp),
    audit,
  }
}

export async function beginCheckoutPayment(input: {
  lines: CheckoutLineInput[]
  attempt: string
  forwarderId: string
  roomId: string
} & CheckoutTermsInput): Promise<{ ok: true; clientSecret: string } | { ok: false; error: CheckoutError }> {
  const stripe = stripeServer()
  if (!stripe) return { ok: false, error: "payment" }
  const attempt = text(input.attempt, 40)
  if (!/^[0-9a-f-]{36}$/i.test(attempt)) return { ok: false, error: "payment" }
  const session = await auth()
  const customerId = session?.customerId ?? ""
  if (!customerId || session?.blocked) return { ok: false, error: "auth" }
  if (!Array.isArray(input.lines) || input.lines.length === 0 || input.lines.length > 30) {
    return { ok: false, error: "empty" }
  }
  const terms = parseTermsAcceptance(input)
  if (!terms.ok) return { ok: false, error: "terms" }
  const roomId = text(input.roomId, 40)
  if (!/^[A-Za-z0-9-]{2,40}$/.test(roomId)) return { ok: false, error: "room" }
  const context = await getPublicContext()
  const forwarder = forwardersForCheckout(context.countries, context.country).find((item) => item.id === input.forwarderId)
  if (!forwarder) return { ok: false, error: "forwarder" }

  const [branches, products, rules] = await Promise.all([readBranches(), readStoredProducts(), readPriceRules()])
  const byId = new Map(products.map((product) => [product.id, product]))
  const priced: { productId: string; qty: number; cents: number }[] = []
  for (const raw of input.lines) {
    if (!raw || typeof raw.productId !== "string" || typeof raw.qty !== "number") return { ok: false, error: "empty" }
    if (!Number.isInteger(raw.qty) || raw.qty < 1 || raw.qty > 20) return { ok: false, error: "empty" }
    const product = byId.get(raw.productId)
    const branch = product ? branchForSource(branches, product.source) : null
    if (!product || !branch) return { ok: false, error: "pickup" }
    const unit = customerUnitPrice(activeShelf(product), rules).price
    priced.push({ productId: product.id, qty: raw.qty, cents: Math.round(unit * 100) * raw.qty })
  }
  const amount = priced.reduce((sum, line) => sum + line.cents, 0)
  if (amount < 50) return { ok: false, error: "payment" }

  const fingerprint = priced
    .map((line) => `${line.productId}:${line.qty}`)
    .sort()
    .join(",")
  const meta = await paymentMetadata({
    customerId,
    forwarderName: forwarder.name,
    roomId,
    termsAcceptedAt: terms.termsAcceptedAt,
    userAgent: input.userAgent,
  })
  const metadata = {
    customerId: meta.customerId,
    freight_forwarder: meta.freight_forwarder,
    room_number: meta.room_number,
    terms_accepted_at: meta.terms_accepted_at,
    client_ip: meta.client_ip,
  }
  const intent = await stripe.paymentIntents.create(
    {
      amount,
      currency: "usd",
      allowed_payment_method_types: ["card"],
      metadata,
    },
    { idempotencyKey: `checkout_${customerId}_${attempt}_${amount}_${fingerprint}`.slice(0, 255) },
  )
  if (!intent.client_secret) return { ok: false, error: "payment" }
  await stripe.paymentIntents.update(intent.id, { metadata })
  return { ok: true, clientSecret: intent.client_secret }
}

export async function confirmCheckout(input: {
  firstName: string
  lastName: string
  email: string
  phone: string
  forwarderId: string
  roomId: string
  lines: CheckoutLineInput[]
  paymentIntentId?: string
} & CheckoutTermsInput): Promise<{ ok: true; orderIds: string[] } | { ok: false; error: CheckoutError }> {
  const terms = parseTermsAcceptance(input)
  if (!terms.ok) return { ok: false, error: "terms" }
  const customerSignature = parseCustomerSignature(input.customerSignature)
  if (!customerSignature) return { ok: false, error: "signature" }
  const prepared = await prepareCheckout(input)
  if (!prepared.ok) return prepared
  const meta = await paymentMetadata({
    customerId: prepared.customerId,
    forwarderName: prepared.forwarderName,
    roomId: prepared.roomId,
    termsAcceptedAt: terms.termsAcceptedAt,
    userAgent: input.userAgent,
  })

  const stripe = stripeServer()
  let paymentIntentId = ""
  if (stripe) {
    paymentIntentId = text(input.paymentIntentId ?? "", 80)
    if (!/^pi_[A-Za-z0-9_]+$/.test(paymentIntentId)) return { ok: false, error: "payment" }
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId)
    if (intent.status !== "succeeded" || intent.currency !== "usd" || intent.amount !== prepared.amount) {
      return { ok: false, error: "payment" }
    }
    if (intent.metadata.customerId !== prepared.customerId) return { ok: false, error: "payment" }
    await stripe.paymentIntents.update(paymentIntentId, {
      metadata: {
        customerId: meta.customerId,
        freight_forwarder: meta.freight_forwarder,
        room_number: meta.room_number,
        terms_accepted_at: meta.terms_accepted_at,
        client_ip: meta.client_ip,
      },
    })
  }

  const orderIds: string[] = []
  for (const [branchId, lines] of prepared.groups) {
    const placed = await placeOrder({
      customerId: prepared.customerId,
      branchId,
      forwarderId: prepared.forwarderId,
      roomId: prepared.roomId,
      contact: prepared.contact,
      lines,
      paymentIntentId,
      clientIp: meta.audit.clientIp,
      userAgent: meta.audit.userAgent,
      termsAcceptedAt: terms.termsAcceptedAt,
      termsVersion: terms.termsVersion,
      customerSignature,
    })
    if (!placed.ok) return { ok: false, error: "save" }
    orderIds.push(placed.order.id)
  }

  if (prepared.contact.phone) await setCustomerPhone(prepared.customerId, prepared.contact.phone)
  return { ok: true, orderIds }
}

export async function checkoutContact() {
  const session = await auth()
  const customerId = session?.blocked ? "" : session?.customerId ?? ""
  if (!customerId) return null
  const saved = await getCustomerContact(customerId)
  const name = saved?.name || session?.user?.name || ""
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return {
    firstName: parts.length > 1 ? parts.slice(0, -1).join(" ") : parts[0] ?? "",
    lastName: parts.length > 1 ? parts[parts.length - 1] : "",
    email: saved?.email || session?.user?.email || "",
    phone: saved?.phone || "",
  }
}
