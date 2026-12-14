import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { hotSaleQuote } from "@/lib/hot-sales/pricing"

export type HotSaleItem = {
  id: string
  name: string
  size: string
  storeCost: number
  profit: number
  finalPrice: number
  rounded: boolean
  photo: string
  sold: boolean
  createdAt: string
}

type HotSaleFile = {
  endsAt: string | null
  items: HotSaleItem[]
}

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "hot-sales.json")
const uploadDirectory = path.join(process.cwd(), "public", "uploads", "hot-sales")

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : ""
}

function moneyAmount(value: unknown, max: number) {
  const amount = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(amount) || amount < 0 || amount > max) return null
  return Math.round(amount * 100) / 100
}

function parseItem(value: unknown): HotSaleItem | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<HotSaleItem>
  if (typeof row.id !== "string" || !/^hs_[0-9a-f-]{36}$/i.test(row.id)) return null
  const name = clip(row.name, 120)
  const size = clip(row.size, 40)
  const storeCost = moneyAmount(row.storeCost, 100000)
  const profit = moneyAmount(row.profit, 100000)
  const finalPrice = moneyAmount(row.finalPrice, 100000)
  if (!name || !size || storeCost === null || storeCost <= 0 || profit === null || finalPrice === null || finalPrice <= 0) return null
  if (typeof row.photo !== "string" || !/^\/uploads\/hot-sales\/hs_[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(row.photo)) return null
  if (typeof row.createdAt !== "string" || !Number.isFinite(Date.parse(row.createdAt))) return null
  return {
    id: row.id,
    name,
    size,
    storeCost,
    profit,
    finalPrice,
    rounded: row.rounded === true,
    photo: row.photo,
    sold: row.sold === true,
    createdAt: new Date(row.createdAt).toISOString(),
  }
}

async function readFileState(): Promise<HotSaleFile> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") return { endsAt: null, items: [] }
    const row = parsed as Partial<HotSaleFile>
    const endsAt = typeof row.endsAt === "string" && Number.isFinite(Date.parse(row.endsAt)) ? new Date(row.endsAt).toISOString() : null
    const items = Array.isArray(row.items) ? row.items.flatMap((item) => {
      const parsedItem = parseItem(item)
      return parsedItem ? [parsedItem] : []
    }) : []
    return { endsAt, items }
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

export function hotSaleActive(endsAt: string | null, now = Date.now()) {
  return Boolean(endsAt && Date.parse(endsAt) > now)
}

export function readHotSales() {
  return enqueue(readFileState)
}

export function startHotSale(hours: number) {
  return enqueue(async () => {
    if (!Number.isFinite(hours) || hours < 0.5 || hours > 72) return { ok: false as const }
    const state = await readFileState()
    state.endsAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
    await writeFileState(state)
    return { ok: true as const, endsAt: state.endsAt }
  })
}

export function stopHotSale() {
  return enqueue(async () => {
    const state = await readFileState()
    state.endsAt = null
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

export function addHotSale(input: { name: string; size: string; storeCost: number; profit: number; roundUp: boolean; photo: Buffer; photoType: string }) {
  return enqueue(async () => {
    const name = clip(input.name, 120)
    const size = clip(input.size, 40)
    const storeCost = moneyAmount(input.storeCost, 100000)
    const profit = moneyAmount(input.profit, 100000)
    if (!name || !size || storeCost === null || storeCost <= 0 || profit === null) return { ok: false as const, error: "fields" as const }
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
      name,
      size,
      storeCost,
      profit,
      finalPrice: quote.finalPrice,
      rounded: input.roundUp,
      photo,
      sold: false,
      createdAt: new Date().toISOString(),
    }
    const state = await readFileState()
    state.items = [item, ...state.items]
    await writeFileState(state)
    return { ok: true as const, item }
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
