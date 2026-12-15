import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { readBranches } from "@/lib/logistics/branches"
import { readSourceUrl } from "@/lib/products/store"
import { parseGeo, parsePostalAddress, type PostalAddress } from "@/lib/logistics/place"
import { readCountries } from "@/lib/countries/store"
import { parseClientIp, parseCustomerSignature, parseIsoDate, parseUserAgent } from "@/lib/orders/audit"
import { parseStoredStatus } from "@/lib/orders/status"
import { TERMS_VERSION } from "@/lib/orders/terms"
import type { Order, OrderActor, OrderContact, OrderLine, RouteStop } from "@/lib/orders/types"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "orders.json")

function copyAddress(address: PostalAddress): PostalAddress {
  return { ...address }
}

function stop(id: string, name: string, address: PostalAddress, latitude: number | null, longitude: number | null, placeId: string): RouteStop {
  return { id, name, address: copyAddress(address), latitude, longitude, placeId }
}

function parseStop(value: unknown): RouteStop | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<RouteStop>
  if (typeof row.id !== "string" || typeof row.name !== "string" || !row.name.trim()) return null
  const geo = parseGeo(row)
  return stop(row.id, row.name.trim(), parsePostalAddress(row.address), geo.latitude, geo.longitude, geo.placeId)
}

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, max) : ""
}

function parseActor(value: unknown): OrderActor | undefined {
  if (!value || typeof value !== "object") return undefined
  const row = value as Partial<OrderActor>
  const id = clip(row.id, 220)
  const name = clip(row.name, 120)
  if (!/^[A-Za-z0-9:@._%+-]{1,220}$/.test(id) || !name) return undefined
  return { id, name }
}

function parseContact(value: unknown): OrderContact {
  const row = value && typeof value === "object" ? (value as Partial<OrderContact>) : {}
  return {
    firstName: clip(row.firstName, 80),
    lastName: clip(row.lastName, 80),
    email: clip(row.email, 200),
    phone: clip(row.phone, 20),
  }
}

function parseLine(value: unknown): OrderLine | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<OrderLine>
  if (typeof row.productId !== "string" || typeof row.name !== "string" || typeof row.brand !== "string") return null
  if (typeof row.qty !== "number" || typeof row.price !== "number") return null
  if (!Number.isInteger(row.qty) || row.qty < 1 || row.qty > 20) return null
  if (!Number.isFinite(row.price) || row.price < 0) return null
  const sourceUrl = readSourceUrl(row.sourceUrl)
  const image = parseLineImage(row.image)
  const storeCost = parseStoreCost(row.storeCost)
  return {
    productId: row.productId,
    name: row.name,
    brand: row.brand,
    qty: row.qty,
    price: row.price,
    ...(storeCost ? { storeCost } : {}),
    color: clip(row.color, 80),
    optionLabel: clip(row.optionLabel, 80),
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(image ? { image } : {}),
  }
}

function parseStoreCost(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0 || value > 100000) return undefined
  return Math.round(value * 100) / 100
}

function parseLineImage(value: unknown) {
  if (typeof value !== "string" || value.length > 500) return undefined
  if (/^\/uploads\/products\/p_[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+$/.test(value)) return value
  if (/^\/uploads\/hot-sales\/hs_[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(value)) return value
  if (/^https:\/\/www\.famousfootwear\.com\/blob\/product-images\/[0-9/]+[A-Za-z0-9_]+\.(jpg|jpeg|png|webp)$/i.test(value)) return value
  return undefined
}

function parseOrder(value: unknown): Order | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<Order>
  if (typeof row.id !== "string" || typeof row.createdAt !== "string" || typeof row.customerId !== "string") return null
  if (typeof row.roomId !== "string") return null
  const pickup = parseStop(row.pickup)
  const dropoff = parseStop(row.dropoff)
  if (!pickup || !dropoff) return null
  const lines = Array.isArray(row.lines) ? row.lines.flatMap((item) => {
    const line = parseLine(item)
    return line ? [line] : []
  }) : []
  const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0)
  const paymentIntentId = typeof row.paymentIntentId === "string" && /^pi_[A-Za-z0-9_]+$/.test(row.paymentIntentId)
    ? row.paymentIntentId
    : undefined
  const clientIp = parseClientIp(row.clientIp)
  const userAgent = parseUserAgent(row.userAgent)
  const termsAcceptedAt = parseIsoDate(row.termsAcceptedAt)
  const termsVersion = row.termsVersion === TERMS_VERSION ? TERMS_VERSION : clip(row.termsVersion, 40)
  const customerSignature = parseCustomerSignature(row.customerSignature)
  const status = parseStoredStatus(row.status)
  const deliveryPhoto = typeof row.deliveryPhoto === "string" && /^\/uploads\/orders\/[A-Za-z0-9_-]{4,40}\/delivery\.(jpg|png|webp)$/.test(row.deliveryPhoto)
    ? row.deliveryPhoto
    : undefined
  const atPackingStation = (status === "in_transit" || status === "delivered") && row.atPackingStation === true
  const pickedUpBy = parseActor(row.pickedUpBy)
  const deliveredBy = parseActor(row.deliveredBy)
  return {
    id: row.id,
    createdAt: row.createdAt,
    customerId: row.customerId,
    roomId: row.roomId.trim(),
    contact: parseContact(row.contact),
    lines,
    total,
    ...(paymentIntentId ? { paymentIntentId } : {}),
    ...(clientIp ? { clientIp } : {}),
    ...(userAgent ? { userAgent } : {}),
    ...(termsAcceptedAt ? { termsAcceptedAt } : {}),
    ...(termsVersion ? { termsVersion } : {}),
    ...(customerSignature ? { customerSignature } : {}),
    ...(status ? { status } : {}),
    ...(atPackingStation ? { atPackingStation: true } : {}),
    ...(status === "delivered" && deliveryPhoto ? { deliveryPhoto } : {}),
    ...(pickedUpBy ? { pickedUpBy } : {}),
    ...(deliveredBy ? { deliveredBy } : {}),
    pickup,
    dropoff,
  }
}

function orderNumber(existing: Order[]) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const bytes = crypto.getRandomValues(new Uint8Array(8))
    const id = `SH-${[...bytes].map((byte) => alphabet[byte % alphabet.length]).join("")}`
    if (!existing.some((order) => order.id === id)) return id
  }
  return `ord_${crypto.randomUUID()}`
}

async function writeOrders(orders: Order[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.orders-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(orders, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

export async function listOrders(): Promise<Order[]> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const order = parseOrder(item)
      return order ? [order] : []
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

let writeQueue: Promise<void> = Promise.resolve()

export function placeOrder(input: {
  customerId: string
  branchId: string
  forwarderId: string
  roomId: string
  contact: OrderContact
  lines: OrderLine[]
  paymentIntentId?: string
  clientIp?: string
  userAgent?: string
  termsAcceptedAt?: string
  termsVersion?: string
  customerSignature?: string
}) {
  const customerId = input.customerId.trim()
  const roomId = input.roomId.trim()
  const paymentIntentId = input.paymentIntentId?.trim() ?? ""
  const clientIp = parseClientIp(input.clientIp)
  const userAgent = parseUserAgent(input.userAgent)
  const termsAcceptedAt = parseIsoDate(input.termsAcceptedAt)
  const termsVersion = input.termsVersion === TERMS_VERSION ? TERMS_VERSION : ""
  const customerSignature = parseCustomerSignature(input.customerSignature)
  const run = writeQueue.then(async () => {
    if (!customerId || customerId.length > 200) return { ok: false as const, error: "customer" as const }
    if (!roomId || roomId.length > 40) return { ok: false as const, error: "room" as const }
    if (input.lines.length === 0) return { ok: false as const, error: "lines" as const }
    const [branches, countries] = await Promise.all([readBranches(), readCountries()])
    const branch = branches.find((item) => item.id === input.branchId)
    if (!branch) return { ok: false as const, error: "branch" as const }
    const forwarder = countries.flatMap((country) => country.forwarders).find((item) => item.id === input.forwarderId)
    if (!forwarder) return { ok: false as const, error: "forwarder" as const }
    const current = await listOrders()
    if (paymentIntentId) {
      const prior = current.find((order) => order.paymentIntentId === paymentIntentId && order.pickup.id === branch.id)
      if (prior) return { ok: true as const, order: prior, fresh: false as const }
    }
    const lines = input.lines.map((line) => ({ ...line }))
    const order: Order = {
      id: orderNumber(current),
      createdAt: new Date().toISOString(),
      customerId,
      roomId,
      contact: { ...input.contact },
      lines,
      total: lines.reduce((sum, line) => sum + line.price * line.qty, 0),
      ...(paymentIntentId ? { paymentIntentId } : {}),
      ...(clientIp ? { clientIp } : {}),
      ...(userAgent ? { userAgent } : {}),
      ...(termsAcceptedAt ? { termsAcceptedAt } : {}),
      ...(termsVersion ? { termsVersion } : {}),
      ...(customerSignature ? { customerSignature } : {}),
      pickup: stop(branch.id, branch.name, branch.address, branch.latitude, branch.longitude, branch.placeId),
      dropoff: stop(forwarder.id, forwarder.name, forwarder.address, forwarder.latitude, forwarder.longitude, forwarder.placeId),
    }
    await writeOrders([order, ...current])
    return { ok: true as const, order, fresh: true as const }
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function updateStoredOrders(mutate: (orders: Order[]) => Order[]) {
  const run = writeQueue.then(async () => {
    const current = await listOrders()
    const next = mutate(current)
    await writeOrders(next)
    return next
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}
