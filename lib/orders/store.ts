import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { readBranches } from "@/lib/logistics/branches"
import { parseGeo, parsePostalAddress, type PostalAddress } from "@/lib/logistics/place"
import { readCountries } from "@/lib/countries/store"
import type { Order, RouteStop } from "@/lib/orders/types"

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

function parseOrder(value: unknown): Order | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<Order>
  if (typeof row.id !== "string" || typeof row.createdAt !== "string" || typeof row.customerId !== "string") return null
  if (typeof row.roomId !== "string") return null
  const pickup = parseStop(row.pickup)
  const dropoff = parseStop(row.dropoff)
  if (!pickup || !dropoff) return null
  return { id: row.id, createdAt: row.createdAt, customerId: row.customerId, roomId: row.roomId.trim(), pickup, dropoff }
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

export function placeOrder(input: { customerId: string; branchId: string; forwarderId: string; roomId: string }) {
  const customerId = input.customerId.trim()
  const roomId = input.roomId.trim()
  const run = writeQueue.then(async () => {
    if (!customerId || customerId.length > 200) return { ok: false as const, error: "customer" as const }
    if (!roomId || roomId.length > 40) return { ok: false as const, error: "room" as const }
    const [branches, countries] = await Promise.all([readBranches(), readCountries()])
    const branch = branches.find((item) => item.id === input.branchId)
    if (!branch) return { ok: false as const, error: "branch" as const }
    const forwarder = countries.flatMap((country) => country.forwarders).find((item) => item.id === input.forwarderId)
    if (!forwarder) return { ok: false as const, error: "forwarder" as const }
    const order: Order = {
      id: `ord_${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
      customerId,
      roomId,
      pickup: stop(branch.id, branch.name, branch.address, branch.latitude, branch.longitude, branch.placeId),
      dropoff: stop(forwarder.id, forwarder.name, forwarder.address, forwarder.latitude, forwarder.longitude, forwarder.placeId),
    }
    const current = await listOrders()
    await writeOrders([order, ...current])
    return { ok: true as const, order }
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}
