import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { hotSaleQuote } from "@/lib/hot-sales/pricing"

export type HotSaleItem = {
  id: string
  name: string
  title: string
  size: string
  description: string
  storeCost: number
  profit: number
  finalPrice: number
  price: number
  rounded: boolean
  photo: string
  image_url: string
  sold: boolean
  createdAt: string
  expires_at: string | null
  last_launched_at: string
  is_archived: boolean
}

type HotSaleFile = {
  endsAt: string | null
  items: HotSaleItem[]
}

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "hot-sales.json")
const uploadDirectory = path.join(process.cwd(), "public", "uploads", "hot-sales")
const publicLimit = 15

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : ""
}

function moneyAmount(value: unknown, max: number) {
  const amount = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(amount) || amount < 0 || amount > max) return null
  return Math.round(amount * 100) / 100
}

function isoDate(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null
}

function parseItem(value: unknown, sessionEndsAt: string | null): { item: HotSaleItem; migrated: boolean } | null {
  if (!value || typeof value !== "object") return null
  const row = value as Record<string, unknown>
  if (typeof row.id !== "string" || !/^hs_[0-9a-f-]{36}$/i.test(row.id)) return null
  const title = clip(row.title ?? row.name, 120)
  const description = clip(row.description ?? row.size, 80)
  const storeCost = moneyAmount(row.storeCost, 100000)
  const profit = moneyAmount(row.profit ?? 0, 100000)
  const price = moneyAmount(row.price ?? row.finalPrice, 100000)
  const photo = typeof row.image_url === "string" ? row.image_url : row.photo
  if (!title || storeCost === null || storeCost <= 0 || profit === null || price === null || price <= 0) return null
  if (typeof photo !== "string" || !/^\/uploads\/hot-sales\/hs_[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(photo)) return null
  const createdAt = isoDate(row.createdAt)
  if (!createdAt) return null
  const expiresAt = isoDate(row.expires_at) ?? sessionEndsAt
  const lastLaunchedAt = isoDate(row.last_launched_at) ?? createdAt
  const migrated =
    row.title !== title ||
    row.name !== title ||
    row.description !== description ||
    row.size !== description ||
    row.price !== price ||
    row.finalPrice !== price ||
    row.image_url !== photo ||
    row.photo !== photo ||
    row.expires_at !== expiresAt ||
    row.last_launched_at !== lastLaunchedAt ||
    row.is_archived !== (row.is_archived === true)
  return {
    migrated,
    item: {
      id: row.id,
      name: title,
      title,
      size: description,
      description,
      storeCost,
      profit,
      finalPrice: price,
      price,
      rounded: row.rounded === true,
      photo,
      image_url: photo,
      sold: row.sold === true,
      createdAt,
      expires_at: expiresAt,
      last_launched_at: lastLaunchedAt,
      is_archived: row.is_archived === true,
    },
  }
}

async function readFileState(): Promise<HotSaleFile> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") return { endsAt: null, items: [] }
    const row = parsed as Partial<HotSaleFile>
    const endsAt = isoDate(row.endsAt)
    let migrated = false
    const items = Array.isArray(row.items)
      ? row.items.flatMap((item) => {
          const parsedItem = parseItem(item, endsAt)
          if (!parsedItem) return []
          if (parsedItem.migrated) migrated = true
          return [parsedItem.item]
        })
      : []
    const state = { endsAt, items }
    if (migrated) await writeFileState(state)
    return state
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { endsAt: null, items: [] }
    throw error
  }
}

async function writeFileState(state: HotSaleFile) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.hot-sales-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(state, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

let queue: Promise<void> = Promise.resolve()

function enqueue<T>(work: () => Promise<T>) {
  const run = queue.then(work, work)
  queue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function launchWindow(hours: number) {
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 72) return null
  const now = Date.now()
  return {
    last_launched_at: new Date(now).toISOString(),
    expires_at: new Date(now + hours * 60 * 60 * 1000).toISOString(),
  }
}

export function hotSaleExpired(expiresAt: string | null, now = Date.now()) {
  return !expiresAt || Date.parse(expiresAt) <= now
}

export function hotSaleActive(endsAt: string | null, now = Date.now()) {
  return Boolean(endsAt && Date.parse(endsAt) > now)
}

export function publicHotSaleItems(items: HotSaleItem[]) {
  return items
    .filter((item) => !item.is_archived)
    .sort((left, right) => {
      const launched = Date.parse(right.last_launched_at) - Date.parse(left.last_launched_at)
      if (launched !== 0) return launched
      return Date.parse(right.createdAt) - Date.parse(left.createdAt)
    })
    .slice(0, publicLimit)
}

export function readHotSales() {
  return enqueue(readFileState)
}

export function readPublicHotSales() {
  return enqueue(async () => {
    const state = await readFileState()
    return { items: publicHotSaleItems(state.items) }
  })
}

export function startHotSale(hours: number) {
  return enqueue(async () => {
    const window = launchWindow(hours)
    if (!window) return { ok: false as const }
    const state = await readFileState()
    state.endsAt = window.expires_at
    for (const item of state.items) {
      if (item.is_archived) continue
      item.expires_at = window.expires_at
      item.last_launched_at = window.last_launched_at
    }
    await writeFileState(state)
    return { ok: true as const, endsAt: state.endsAt }
  })
}

export function stopHotSale() {
  return enqueue(async () => {
    const now = new Date().toISOString()
    const state = await readFileState()
    state.endsAt = now
    for (const item of state.items) {
      if (!hotSaleExpired(item.expires_at)) item.expires_at = now
    }
    await writeFileState(state)
    return { ok: true as const }
  })
}

function photoExtension(bytes: Buffer, type: string) {
  if ((type === "image/jpeg" || type === "image/jpg") && bytes[0] === 0xff && bytes[1] === 0xd8) return "jpg"
  if (type === "image/png" && bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png"
  if (type === "image/webp" && bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return "webp"
  return ""
}

export function addHotSale(input: {
  name: string
  size: string
  storeCost: number
  profit: number
  roundUp: boolean
  hours: number
  photo: Buffer
  photoType: string
}) {
  return enqueue(async () => {
    const title = clip(input.name, 120)
    const description = clip(input.size, 80)
    const storeCost = moneyAmount(input.storeCost, 100000)
    const profit = moneyAmount(input.profit, 100000)
    const window = launchWindow(input.hours)
    if (!title || storeCost === null || storeCost <= 0 || profit === null || !window) return { ok: false as const, error: "fields" as const }
    if (input.photo.length < 32 || input.photo.length > 8_000_000) return { ok: false as const, error: "photo" as const }
    const extension = photoExtension(input.photo, input.photoType)
    if (!extension) return { ok: false as const, error: "photo" as const }
    const quote = hotSaleQuote(storeCost, profit, input.roundUp)
    const id = `hs_${crypto.randomUUID()}`
    const photo = `/uploads/hot-sales/${id}.${extension}`
    await mkdir(uploadDirectory, { recursive: true })
    await writeFile(path.join(uploadDirectory, `${id}.${extension}`), input.photo)
    const item: HotSaleItem = {
      id,
      name: title,
      title,
      size: description,
      description,
      storeCost,
      profit,
      finalPrice: quote.finalPrice,
      price: quote.finalPrice,
      rounded: input.roundUp,
      photo,
      image_url: photo,
      sold: false,
      createdAt: window.last_launched_at,
      expires_at: window.expires_at,
      last_launched_at: window.last_launched_at,
      is_archived: false,
    }
    const state = await readFileState()
    state.items = [item, ...state.items]
    await writeFileState(state)
    return { ok: true as const, item }
  })
}

export function relaunchHotSale(input: { id: string; title: string; description: string; price: number; hours: number }) {
  return enqueue(async () => {
    if (!/^hs_[0-9a-f-]{36}$/i.test(input.id)) return { ok: false as const, error: "missing" as const }
    const title = clip(input.title, 120)
    const description = clip(input.description, 80)
    const price = moneyAmount(input.price, 100000)
    const window = launchWindow(input.hours)
    if (!title || price === null || price <= 0 || !window) return { ok: false as const, error: "fields" as const }
    const state = await readFileState()
    const item = state.items.find((entry) => entry.id === input.id)
    if (!item) return { ok: false as const, error: "missing" as const }
    item.title = title
    item.name = title
    item.description = description
    item.size = description
    item.price = price
    item.finalPrice = price
    item.expires_at = window.expires_at
    item.last_launched_at = window.last_launched_at
    item.is_archived = false
    item.sold = false
    await writeFileState(state)
    return { ok: true as const, item }
  })
}

export function finishHotSale(id: string) {
  return enqueue(async () => {
    if (!/^hs_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const }
    const state = await readFileState()
    const item = state.items.find((entry) => entry.id === id)
    if (!item) return { ok: false as const }
    item.expires_at = new Date().toISOString()
    await writeFileState(state)
    return { ok: true as const }
  })
}

export function archiveHotSale(id: string, archived: boolean) {
  return enqueue(async () => {
    if (!/^hs_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const }
    const state = await readFileState()
    const item = state.items.find((entry) => entry.id === id)
    if (!item) return { ok: false as const }
    item.is_archived = archived
    await writeFileState(state)
    return { ok: true as const }
  })
}

export function deleteHotSale(id: string) {
  return enqueue(async () => {
    if (!/^hs_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const }
    const state = await readFileState()
    const item = state.items.find((entry) => entry.id === id)
    state.items = state.items.filter((entry) => entry.id !== id)
    await writeFileState(state)
    if (item) {
      const filename = path.basename(item.photo)
      await rm(path.join(uploadDirectory, filename), { force: true })
    }
    return { ok: true as const }
  })
}

export const hotSalePickupBranchId = "famousfootwear-03591"

export function claimHotSale(id: string) {
  return enqueue(async () => {
    if (!/^hs_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const, error: "missing" as const }
    const state = await readFileState()
    const item = state.items.find((entry) => entry.id === id)
    if (!item) return { ok: false as const, error: "missing" as const }
    if (item.sold) return { ok: false as const, error: "sold" as const }
    item.sold = true
    await writeFileState(state)
    return { ok: true as const }
  })
}

export function releaseHotSale(id: string) {
  return enqueue(async () => {
    if (!/^hs_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const }
    const state = await readFileState()
    const item = state.items.find((entry) => entry.id === id)
    if (!item?.sold) return { ok: false as const }
    item.sold = false
    await writeFileState(state)
    return { ok: true as const }
  })
}
