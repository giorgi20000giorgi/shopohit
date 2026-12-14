"use server"

import { copyFile, mkdir, readdir, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { revalidatePath } from "next/cache"
import { adminStamp, requireAdmin } from "@/lib/admin/guard"
import { drivingMiles, mileageAmount } from "@/lib/logistics/osm"
import { readPackingStation } from "@/lib/logistics/packing-station"
import { appendMileage, type MileageRecord } from "@/lib/orders/mileage"
import { sendDropoffNotice } from "@/lib/mail/orders"
import { listOrders, updateStoredOrders } from "@/lib/orders/store"

export type MapActionResult = { ok: true; milesRecorded: boolean } | { ok: false; error: string }

const photoLimit = 8 * 1024 * 1024

function revalidateOrderViews() {
  revalidatePath("/admin/map")
  revalidatePath("/admin/orders")
  revalidatePath("/account")
}

function cleanIds(value: string[]) {
  const ids = [...new Set(value.map((id) => id.trim()).filter((id) => /^[A-Za-z0-9_-]{4,40}$/.test(id)))]
  if (ids.length === 0 || ids.length > 40) return null
  return ids
}

function imageExtension(bytes: Buffer) {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg"
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png"
  if (bytes.length > 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp"
  return null
}

async function milesBetween(
  from: { latitude: number; longitude: number; label: string },
  to: { latitude: number; longitude: number; label: string },
  purpose: string,
  orderIds: string[],
  actor: { id: string; name: string },
): Promise<MileageRecord | null> {
  const miles = await drivingMiles(from, to)
  if (miles === null) return null
  return {
    id: `mil_${crypto.randomUUID()}`,
    at: new Date().toISOString(),
    from: from.label,
    to: to.label,
    purpose,
    orderIds,
    miles,
    amount: mileageAmount(miles),
    actorId: actor.id,
    actorName: actor.name,
  }
}

export async function departForPickup(orderIds: string[]): Promise<MapActionResult> {
  await requireAdmin("map")
  const ids = cleanIds(orderIds)
  if (!ids) return { ok: false, error: "შეკვეთა ვერ მოიძებნა." }
  const wanted = new Set(ids)
  const current = await listOrders()
  const matched = current.filter((order) => wanted.has(order.id) && !order.status)
  if (matched.length === 0) return { ok: false, error: "ეს შეკვეთები უკვე მუშავდება." }
  if (new Set(matched.map((order) => order.pickup.id)).size !== 1) {
    return { ok: false, error: "ერთი მაღაზიის შეკვეთები ერთად აიღე." }
  }
  const matchedIds = new Set(matched.map((order) => order.id))
  await updateStoredOrders((orders) =>
    orders.map((order) => (matchedIds.has(order.id) && !order.status ? { ...order, status: "processing" } : order)),
  )
  revalidateOrderViews()
  return { ok: true, milesRecorded: true }
}

export async function markPickedUp(orderIds: string[]): Promise<MapActionResult> {
  const actor = await requireAdmin("map")
  const ids = cleanIds(orderIds)
  if (!ids) return { ok: false, error: "შეკვეთა ვერ მოიძებნა." }
  const wanted = new Set(ids)
  const current = await listOrders()
  const matched = current.filter((order) => wanted.has(order.id) && order.status === "processing")
  if (matched.length === 0) return { ok: false, error: "ჯერ „მივდივარ ასაღებად“ დააჭირე." }
  if (new Set(matched.map((order) => order.pickup.id)).size !== 1) {
    return { ok: false, error: "ერთი მაღაზიის შეკვეთები ერთად აიღე." }
  }
  const matchedIds = new Set(matched.map((order) => order.id))
  await updateStoredOrders((orders) =>
    orders.map((order) =>
      matchedIds.has(order.id) && order.status === "processing"
        ? { ...order, status: "in_transit", pickedUpBy: adminStamp(actor) }
        : order,
    ),
  )
  revalidateOrderViews()
  return { ok: true, milesRecorded: true }
}

export async function markAtPackingStation(orderIds: string[]): Promise<MapActionResult> {
  const actor = await requireAdmin("map")
  const by = adminStamp(actor)
  const ids = cleanIds(orderIds)
  if (!ids) return { ok: false, error: "შეკვეთა ვერ მოიძებნა." }
  const station = await readPackingStation()
  if (station.latitude === null || station.longitude === null) {
    return { ok: false, error: "Packing Station-ის კოორდინატი არ არის." }
  }
  const wanted = new Set(ids)
  const current = await listOrders()
  const matched = current.filter(
    (order) => wanted.has(order.id) && order.status === "in_transit" && order.atPackingStation !== true,
  )
  if (matched.length === 0) return { ok: false, error: "ეს შეკვეთები უკვე Packing Station-შია." }
  const groups = new Map<string, { latitude: number; longitude: number; label: string; orderIds: string[] }>()
  for (const order of matched) {
    const latitude = order.pickup.latitude
    const longitude = order.pickup.longitude
    if (latitude === null || longitude === null) {
      return { ok: false, error: "მაღაზიის კოორდინატი არ არის, მილები ვერ დაითვალა." }
    }
    const bucket = groups.get(order.pickup.id)
    if (bucket) bucket.orderIds.push(order.id)
    else groups.set(order.pickup.id, { latitude, longitude, label: order.pickup.name, orderIds: [order.id] })
  }
  const records: MileageRecord[] = []
  for (const group of groups.values()) {
    const record = await milesBetween(
      group,
      { latitude: station.latitude, longitude: station.longitude, label: station.name },
      "მაღაზიიდან Packing Station-ში",
      group.orderIds,
      by,
    )
    if (!record) return { ok: false, error: "მანძილი ვერ დაითვალა. Packing Station-ში მიტანა არ ჩაიწერა." }
    records.push(record)
  }
  const matchedIds = new Set(matched.map((order) => order.id))
  const saved = await updateStoredOrders((orders) =>
    orders.map((order) =>
      matchedIds.has(order.id) && order.status === "in_transit" && order.atPackingStation !== true
        ? { ...order, atPackingStation: true }
        : order,
    ),
  )
  const updated = new Set(saved.filter((order) => matchedIds.has(order.id) && order.atPackingStation === true).map((order) => order.id))
  const kept = records
    .map((record) => ({ ...record, orderIds: record.orderIds.filter((id) => updated.has(id)) }))
    .filter((record) => record.orderIds.length > 0)
  if (kept.length === 0) return { ok: false, error: "ეს შეკვეთები უკვე შეცვლილია." }
  await appendMileage(kept)
  revalidateOrderViews()
  return { ok: true, milesRecorded: true }
}

export async function deliverOrders(_state: MapActionResult, formData: FormData): Promise<MapActionResult> {
  const actor = await requireAdmin("map")
  const by = adminStamp(actor)
  const ids = cleanIds(formData.getAll("orderId").filter((value): value is string => typeof value === "string"))
  if (!ids) return { ok: false, error: "შეკვეთა ვერ მოიძებნა." }
  const photo = formData.get("photo")
  if (!(photo instanceof File) || photo.size === 0) return { ok: false, error: "ჩაბარების ფოტო აირჩიე." }
  if (photo.size > photoLimit) return { ok: false, error: "ფოტო 8 მბ-ზე დიდია." }
  const bytes = Buffer.from(await photo.arrayBuffer())
  const extension = imageExtension(bytes)
  if (!extension) return { ok: false, error: "ფოტო JPEG, PNG ან WEBP უნდა იყოს." }

  const wanted = new Set(ids)
  const current = await listOrders()
  const matched = current.filter((order) => wanted.has(order.id) && order.status === "in_transit")
  if (matched.length === 0) return { ok: false, error: "ჯერ „ავიღე“ დააჭირე, მერე ჩააბარე." }
  if (new Set(matched.map((order) => order.dropoff.id)).size !== 1) {
    return { ok: false, error: "ერთი გადამზიდის შეკვეთები ერთად ჩააბარე." }
  }

  const folderId = [...matched.map((order) => order.id)].sort()[0]
  const folder = path.join(process.cwd(), "public", "uploads", "orders", folderId)
  const filename = `delivery.${extension}`
  const target = path.join(folder, filename)
  const temp = path.join(folder, `.${filename}.${process.pid}.tmp`)
  await mkdir(folder, { recursive: true })
  await writeFile(temp, bytes)
  await copyFile(temp, target)
  await rm(temp, { force: true })
  const existing = await readdir(folder)
  await Promise.all(
    existing
      .filter((name) => name.startsWith("delivery.") && name !== filename)
      .map((name) => rm(path.join(folder, name), { force: true })),
  )
  const photoPath = `/uploads/orders/${folderId}/delivery.${extension}`

  const station = await readPackingStation()
  const dropoff = matched[0].dropoff
  const groups = new Map<string, { from: { latitude: number; longitude: number; label: string }; purpose: string; orderIds: string[] }>()
  let milesReady = dropoff.latitude !== null && dropoff.longitude !== null
  for (const order of matched) {
    const fromStation = order.atPackingStation === true
    const origin = fromStation
      ? station.latitude !== null && station.longitude !== null
        ? { latitude: station.latitude, longitude: station.longitude, label: station.name }
        : null
      : order.pickup.latitude !== null && order.pickup.longitude !== null
        ? { latitude: order.pickup.latitude, longitude: order.pickup.longitude, label: order.pickup.name }
        : null
    if (!origin) {
      milesReady = false
      continue
    }
    const key = `${fromStation ? "station" : order.pickup.id}`
    const bucket = groups.get(key)
    if (bucket) bucket.orderIds.push(order.id)
    else {
      groups.set(key, {
        from: origin,
        purpose: fromStation ? "Packing Station-იდან გადამზიდამდე" : "მაღაზიიდან გადამზიდამდე",
        orderIds: [order.id],
      })
    }
  }

  const matchedIds = new Set(matched.map((order) => order.id))
  try {
    await updateStoredOrders((orders) =>
      orders.map((order) =>
        matchedIds.has(order.id) && order.status === "in_transit"
          ? { ...order, status: "delivered", deliveryPhoto: photoPath, deliveredBy: by }
          : order,
      ),
    )
  } catch (error) {
    await rm(target, { force: true })
    throw error
  }

  const records: MileageRecord[] = []
  if (milesReady && dropoff.latitude !== null && dropoff.longitude !== null) {
    for (const group of groups.values()) {
      const record = await milesBetween(
        group.from,
        { latitude: dropoff.latitude, longitude: dropoff.longitude, label: dropoff.name },
        group.purpose,
        group.orderIds,
        by,
      )
      if (record) records.push(record)
      else milesReady = false
    }
  }
  if (records.length > 0) await appendMileage(records)
  for (const order of matched) {
    try {
      await sendDropoffNotice(order, { filename, content: bytes })
    } catch {
      // Delivery is already saved. A mail failure must not undo it.
    }
  }
  revalidateOrderViews()
  return { ok: true, milesRecorded: milesReady && records.length === groups.size && groups.size > 0 }
}
