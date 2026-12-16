"use server"

import { auth } from "@/auth"
import { getCustomerContact, setCustomerPhone } from "@/lib/auth/customers"
import { forwardersForCheckout } from "@/lib/countries/forwarders"
import { getPublicContext } from "@/lib/countries/context"
import { branchForSource, readBranches } from "@/lib/logistics/branches"
import { parseCustomerSignature, readRequestAudit } from "@/lib/orders/audit"
import { claimHotSale, hotSaleExpired, hotSalePickupBranchId, readHotSales, releaseHotSale } from "@/lib/hot-sales/store"
import { deletePendingCheckout, readPendingCheckout, savePendingCheckout, type PendingCheckout } from "@/lib/orders/pending-checkout"
import { sendOrderInvoice } from "@/lib/mail/orders"
import { listOrders, placeOrder } from "@/lib/orders/store"
import { parseTermsAcceptance } from "@/lib/orders/terms"
import type { Order, OrderContact, OrderLine } from "@/lib/orders/types"
import { customerUnitPrice, unitStoreCost } from "@/lib/products/price-adjust"
import { verifyCheckoutStock, type StockQuote } from "@/lib/orders/checkout-stock"
import { readPriceRules } from "@/lib/products/price-rules-store"
import { readStoredProducts } from "@/lib/products/store"
import { productPhoto } from "@/lib/orders/line-photo"
import { stripeServer } from "@/lib/stripe"

export type CheckoutError = "auth" | "contact" | "phone" | "room" | "forwarder" | "empty" | "pickup" | "payment" | "save" | "terms" | "signature" | "sold" | "stock" | "verify"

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
  hotSaleItemId?: string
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
      hotSaleIds: string[]
    }

const hotSaleIdPattern = /^hs_[0-9a-f-]{36}$/i

function hotSaleLineId(line: CheckoutLineInput) {
  const tagged = typeof line.hotSaleItemId === "string" ? line.hotSaleItemId : ""
  if (hotSaleIdPattern.test(tagged)) return tagged
  if (hotSaleIdPattern.test(line.productId)) return line.productId
  return ""
}

async function priceCheckoutLines(lines: CheckoutLineInput[], allowClosedHotSale: boolean) {
  const needsHotSale = lines.some((line) => line && hotSaleLineId(line))
  const [branches, products, rules, hotSales] = await Promise.all([
    readBranches(),
    readStoredProducts(),
    readPriceRules(),
    needsHotSale ? readHotSales() : Promise.resolve(null),
  ])
  const byId = new Map(products.map((product) => [product.id, product]))
  const groups = new Map<string, OrderLine[]>()
  const hotSaleIds: string[] = []
  for (const raw of lines) {
    if (!raw || typeof raw.productId !== "string" || typeof raw.qty !== "number") return { ok: false as const, error: "empty" as const }
    if (!Number.isInteger(raw.qty) || raw.qty < 1 || raw.qty > 20) return { ok: false as const, error: "empty" as const }
    const hotId = hotSaleLineId(raw)
    if (hotId) {
      if (hotSaleIdPattern.test(raw.productId) && raw.productId !== hotId) return { ok: false as const, error: "empty" as const }
      if (raw.qty !== 1) return { ok: false as const, error: "empty" as const }
      const item = hotSales?.items.find((entry) => entry.id === hotId)
      if (!item || item.sold || item.is_archived) return { ok: false as const, error: "sold" as const }
      if (!allowClosedHotSale && hotSaleExpired(item.expires_at)) return { ok: false as const, error: "sold" as const }
      const branch = branches.find((entry) => entry.id === hotSalePickupBranchId)
      if (!branch) return { ok: false as const, error: "pickup" as const }
      const hotImage = /^\/uploads\/hot-sales\/hs_[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(item.image_url) ? item.image_url : ""
      const line: OrderLine = {
        productId: item.id,
        name: item.name,
        brand: "",
        qty: 1,
        price: item.price,
        storeCost: item.storeCost,
        color: "",
        optionLabel: item.size,
        ...(hotImage ? { image: hotImage } : {}),
      }
      groups.set(branch.id, [...(groups.get(branch.id) ?? []), line])
      if (!hotSaleIds.includes(item.id)) hotSaleIds.push(item.id)
      continue
    }
    const product = byId.get(raw.productId)
    const branch = product ? branchForSource(branches, product.source) : null
    if (!product || !branch) return { ok: false as const, error: "pickup" as const }
    const color = text(typeof raw.color === "string" ? raw.color : "", 80)
    const image = productPhoto(product, color)
    const storeCost = unitStoreCost(product)
    const line: OrderLine = {
      productId: product.id,
      name: product.name,
      brand: product.brand,
      qty: raw.qty,
      price: customerUnitPrice(product, rules).price,
      ...(storeCost ? { storeCost } : {}),
      color,
      optionLabel: text(typeof raw.optionLabel === "string" ? raw.optionLabel : "", 80),
      ...(product.sourceUrl ? { sourceUrl: product.sourceUrl } : {}),
      ...(image ? { image } : {}),
    }
    groups.set(branch.id, [...(groups.get(branch.id) ?? []), line])
  }
  const amount = [...groups.values()].flat().reduce((sum, line) => sum + Math.round(line.price * 100) * line.qty, 0)
  if (amount < 50) return { ok: false as const, error: "payment" as const }
  return { ok: true as const, groups, amount, hotSaleIds }
}

async function prepareCheckout(input: {
  firstName: string
  lastName: string
  email: string
  phone: string
  forwarderId: string
  roomId: string
  lines: CheckoutLineInput[]
  paymentIntentId?: string
}, allowClosedHotSale = false, trustedCustomerId = ""): Promise<PreparedCheckout> {
  const session = trustedCustomerId ? null : await auth()
  const customerId = trustedCustomerId || session?.customerId || ""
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

  const context = await getPublicContext()
  const forwarder = forwardersForCheckout(context.countries, context.country).find((item) => item.id === input.forwarderId)
  if (!forwarder) return { ok: false, error: "forwarder" }

  const priced = await priceCheckoutLines(input.lines, allowClosedHotSale)
  if (!priced.ok) return priced
  return {
    ok: true,
    customerId,
    forwarderId: input.forwarderId,
    forwarderName: forwarder.name,
    roomId,
    contact: { firstName, lastName, email, phone },
    groups: priced.groups,
    amount: priced.amount,
    hotSaleIds: priced.hotSaleIds,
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

const checkoutHits = new Map<string, number[]>()

async function allowCheckoutCreate() {
  const audit = await readRequestAudit()
  const key = audit.clientIp || "unknown"
  const now = Date.now()
  const windowMs = 10 * 60 * 1000
  const recent = (checkoutHits.get(key) ?? []).filter((stamp) => now - stamp < windowMs)
  if (recent.length >= 10) {
    checkoutHits.set(key, recent)
    return false
  }
  recent.push(now)
  checkoutHits.set(key, recent)
  if (checkoutHits.size > 5000) {
    for (const [ip, stamps] of checkoutHits) {
      if (stamps.every((stamp) => now - stamp >= windowMs)) checkoutHits.delete(ip)
    }
  }
  return true
}

let payQueue: Promise<void> = Promise.resolve()

function payLock<T>(work: () => Promise<T>) {
  const run = payQueue.then(work, work)
  payQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export async function beginCheckoutPayment(input: {
  lines: CheckoutLineInput[]
  attempt: string
  forwarderId: string
  roomId: string
} & CheckoutTermsInput): Promise<
  { ok: true; clientSecret: string; prices: StockQuote[] } | { ok: false; error: CheckoutError; removedIds?: string[] }
> {
  const stripe = stripeServer()
  if (!stripe) return { ok: false, error: "payment" }
  if (!(await allowCheckoutCreate())) return { ok: false, error: "payment" }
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

  const rules = await readPriceRules()
  const stock = await verifyCheckoutStock(input.lines, rules)
  if (!stock.ok) return stock
  if (stock.removedIds.length > 0) return { ok: false, error: "stock", removedIds: stock.removedIds }

  const priced = await priceCheckoutLines(input.lines, false)
  if (!priced.ok) return priced

  const fingerprint = [...priced.groups.values()]
    .flat()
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
  const metadata: Record<string, string> = {
    customerId: meta.customerId,
    freight_forwarder: meta.freight_forwarder,
    room_number: meta.room_number,
    terms_accepted_at: meta.terms_accepted_at,
    client_ip: meta.client_ip,
  }
  if (fingerprint.length <= 500) metadata.lines = fingerprint
  const intent = await stripe.paymentIntents.create(
    {
      amount: priced.amount,
      currency: "usd",
      allowed_payment_method_types: ["card"],
      metadata,
    },
    { idempotencyKey: `checkout_${customerId}_${attempt}_${priced.amount}_${fingerprint}`.slice(0, 255) },
  )
  if (!intent.client_secret) return { ok: false, error: "payment" }
  await stripe.paymentIntents.update(intent.id, { metadata })
  return { ok: true, clientSecret: intent.client_secret, prices: stock.prices }
}

function lineFingerprint(lines: OrderLine[]) {
  return lines
    .map((line) => `${line.productId}:${line.qty}`)
    .sort()
    .join(",")
}

async function ordersForPayment(paymentIntentId: string) {
  if (!paymentIntentId) return []
  const orders = await listOrders()
  return orders.filter((order) => order.paymentIntentId === paymentIntentId)
}

async function placePrepared(
  prepared: Extract<PreparedCheckout, { ok: true }>,
  extra: { paymentIntentId: string; clientIp: string; userAgent: string; termsAcceptedAt: string; termsVersion: string; customerSignature: string },
) {
  return payLock(async () => {
    if (extra.paymentIntentId) {
      const existing = await ordersForPayment(extra.paymentIntentId)
      if (existing.length > 0) return { ok: true as const, orderIds: existing.map((order) => order.id) }
    }
    const claimed: string[] = []
    for (const id of prepared.hotSaleIds) {
      const claimedItem = await claimHotSale(id)
      if (!claimedItem.ok) {
        const existing = extra.paymentIntentId ? await ordersForPayment(extra.paymentIntentId) : []
        if (existing.length > 0) return { ok: true as const, orderIds: existing.map((order) => order.id) }
        for (const previous of claimed) await releaseHotSale(previous)
        return { ok: false as const, error: "sold" as const }
      }
      claimed.push(id)
    }
    const orderIds: string[] = []
    const freshOrders: Order[] = []
    for (const [branchId, lines] of prepared.groups) {
      const placed = await placeOrder({
        customerId: prepared.customerId,
        branchId,
        forwarderId: prepared.forwarderId,
        roomId: prepared.roomId,
        contact: prepared.contact,
        lines,
        paymentIntentId: extra.paymentIntentId,
        clientIp: extra.clientIp,
        userAgent: extra.userAgent,
        termsAcceptedAt: extra.termsAcceptedAt,
        termsVersion: extra.termsVersion,
        customerSignature: extra.customerSignature,
      })
      if (!placed.ok) {
        for (const id of claimed) await releaseHotSale(id)
        return { ok: false as const, error: "save" as const }
      }
      orderIds.push(placed.order.id)
      if (placed.fresh) freshOrders.push(placed.order)
    }
    if (prepared.contact.phone) await setCustomerPhone(prepared.customerId, prepared.contact.phone)
    if (extra.paymentIntentId) await deletePendingCheckout(extra.paymentIntentId)
    for (const order of freshOrders) {
      try {
        await sendOrderInvoice(order)
      } catch {
        // Payment already succeeded. A mail failure must not undo the order.
      }
    }
    return { ok: true as const, orderIds }
  })
}

export async function stageCheckoutDraft(input: {
  paymentIntentId: string
  firstName: string
  lastName: string
  email: string
  phone: string
  forwarderId: string
  roomId: string
  lines: CheckoutLineInput[]
} & CheckoutTermsInput): Promise<{ ok: true } | { ok: false; error: CheckoutError }> {
  const stripe = stripeServer()
  if (!stripe) return { ok: false, error: "payment" }
  const session = await auth()
  const customerId = session?.customerId ?? ""
  if (!customerId || session?.blocked) return { ok: false, error: "auth" }
  const paymentIntentId = text(input.paymentIntentId, 80)
  if (!/^pi_[A-Za-z0-9_]+$/.test(paymentIntentId)) return { ok: false, error: "payment" }
  const terms = parseTermsAcceptance(input)
  if (!terms.ok) return { ok: false, error: "terms" }
  const customerSignature = parseCustomerSignature(input.customerSignature)
  if (!customerSignature) return { ok: false, error: "signature" }
  const intent = await stripe.paymentIntents.retrieve(paymentIntentId)
  if (intent.metadata.customerId !== customerId || intent.currency !== "usd" || intent.status === "canceled") {
    return { ok: false, error: "payment" }
  }
  const priced = await priceCheckoutLines(input.lines, true)
  if (!priced.ok) return priced
  const fingerprint = lineFingerprint([...priced.groups.values()].flat())
  if (intent.amount !== priced.amount) return { ok: false, error: "payment" }
  if (intent.metadata.lines && intent.metadata.lines !== fingerprint) return { ok: false, error: "payment" }
  const audit = await readRequestAudit(input.userAgent)
  const pending: PendingCheckout = {
    paymentIntentId,
    customerId,
    firstName: text(input.firstName, 80),
    lastName: text(input.lastName, 80),
    email: text(input.email, 200).toLowerCase(),
    phone: input.phone,
    forwarderId: input.forwarderId,
    roomId: text(input.roomId, 40),
    lines: input.lines,
    termsAccepted: true,
    termsAcceptedAt: terms.termsAcceptedAt,
    termsVersion: terms.termsVersion,
    userAgent: audit.userAgent,
    customerSignature,
    clientIp: audit.clientIp,
    savedAt: new Date().toISOString(),
  }
  await savePendingCheckout(pending)
  return { ok: true }
}

export async function completePendingPayment(paymentIntentId: string): Promise<{ ok: true; orderIds: string[] } | { ok: false; error: CheckoutError; retry?: boolean }> {
  const id = text(paymentIntentId, 80)
  if (!/^pi_[A-Za-z0-9_]+$/.test(id)) return { ok: false, error: "payment" }
  const stripe = stripeServer()
  if (!stripe) return { ok: false, error: "payment" }
  const pending = await readPendingCheckout(id)
  if (!pending) {
    const existing = await ordersForPayment(id)
    if (existing.length > 0) return { ok: true, orderIds: existing.map((order) => order.id) }
    return { ok: false, error: "payment", retry: true }
  }
  const intent = await stripe.paymentIntents.retrieve(id)
  if (intent.status !== "succeeded" || intent.currency !== "usd" || intent.metadata.customerId !== pending.customerId) {
    return { ok: false, error: "payment" }
  }
  const prepared = await prepareCheckout(
    {
      firstName: pending.firstName,
      lastName: pending.lastName,
      email: pending.email,
      phone: pending.phone,
      forwarderId: pending.forwarderId,
      roomId: pending.roomId,
      lines: pending.lines,
    },
    true,
    pending.customerId,
  )
  if (!prepared.ok) return prepared
  if (prepared.customerId !== pending.customerId || intent.amount !== prepared.amount) return { ok: false, error: "payment" }
  const fingerprint = lineFingerprint([...prepared.groups.values()].flat())
  if (intent.metadata.lines && intent.metadata.lines !== fingerprint) return { ok: false, error: "payment" }
  const meta = await paymentMetadata({
    customerId: prepared.customerId,
    forwarderName: prepared.forwarderName,
    roomId: prepared.roomId,
    termsAcceptedAt: pending.termsAcceptedAt,
    userAgent: pending.userAgent,
  })
  await stripe.paymentIntents.update(id, {
    metadata: {
      customerId: meta.customerId,
      freight_forwarder: meta.freight_forwarder,
      room_number: meta.room_number,
      terms_accepted_at: meta.terms_accepted_at,
      client_ip: meta.client_ip,
      ...(intent.metadata.lines ? { lines: intent.metadata.lines } : {}),
    },
  })
  const placed = await placePrepared(prepared, {
    paymentIntentId: id,
    clientIp: pending.clientIp || meta.audit.clientIp,
    userAgent: pending.userAgent || meta.audit.userAgent,
    termsAcceptedAt: pending.termsAcceptedAt,
    termsVersion: pending.termsVersion,
    customerSignature: pending.customerSignature,
  })
  if (!placed.ok && placed.error === "save") return { ok: false, error: "save", retry: true }
  return placed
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
  const stripe = stripeServer()
  if (process.env.NODE_ENV === "production" && !stripe) return { ok: false, error: "payment" }
  if (stripe) {
    const paymentIntentId = text(input.paymentIntentId ?? "", 80)
    if (!/^pi_[A-Za-z0-9_]+$/.test(paymentIntentId)) return { ok: false, error: "payment" }
    return completePendingPayment(paymentIntentId)
  }

  const prepared = await prepareCheckout(input, false)
  if (!prepared.ok) return prepared
  const meta = await paymentMetadata({
    customerId: prepared.customerId,
    forwarderName: prepared.forwarderName,
    roomId: prepared.roomId,
    termsAcceptedAt: terms.termsAcceptedAt,
    userAgent: input.userAgent,
  })
  return placePrepared(prepared, {
    paymentIntentId: "",
    clientIp: meta.audit.clientIp,
    userAgent: meta.audit.userAgent,
    termsAcceptedAt: terms.termsAcceptedAt,
    termsVersion: terms.termsVersion,
    customerSignature,
  })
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
