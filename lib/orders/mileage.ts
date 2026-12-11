import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

export type MileageRecord = {
  id: string
  at: string
  from: string
  to: string
  purpose: string
  orderIds: string[]
  miles: number
  amount: number
  actorId?: string
  actorName?: string
}

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "mileage.json")

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : ""
}

function money(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100000) return null
  return Math.round(value * 100) / 100
}

function parseRecord(value: unknown): MileageRecord | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<MileageRecord>
  if (typeof row.id !== "string" || !/^mil_[A-Za-z0-9-]{8,80}$/.test(row.id)) return null
  if (typeof row.at !== "string" || Number.isNaN(Date.parse(row.at))) return null
  const from = clip(row.from, 120)
  const to = clip(row.to, 120)
  const purpose = clip(row.purpose, 160)
  if (!from || !to || !purpose) return null
  if (!Array.isArray(row.orderIds) || row.orderIds.length === 0 || row.orderIds.length > 40) return null
  const orderIds = row.orderIds.filter((id): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{4,40}$/.test(id))
  if (orderIds.length !== row.orderIds.length) return null
  const miles = money(row.miles)
  const amount = money(row.amount)
  if (miles === null || amount === null) return null
  const actorId = clip(row.actorId, 220)
  const actorName = clip(row.actorName, 120)
  const actor = /^[A-Za-z0-9:@._%+-]{1,220}$/.test(actorId) && actorName ? { actorId, actorName } : {}
  return { id: row.id, at: new Date(row.at).toISOString(), from, to, purpose, orderIds, miles, amount, ...actor }
}

async function writeMileage(records: MileageRecord[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.mileage-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(records, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

export async function listMileage(): Promise<MileageRecord[]> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const record = parseRecord(item)
      return record ? [record] : []
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

let writeQueue: Promise<void> = Promise.resolve()

export function appendMileage(records: MileageRecord[]) {
  const valid = records.flatMap((record) => {
    const parsed = parseRecord(record)
    return parsed ? [parsed] : []
  })
  if (valid.length === 0) return Promise.resolve()
  const run = writeQueue.then(async () => {
    const current = await listMileage()
    const seen = new Set(current.map((record) => record.id))
    const next = valid.filter((record) => !seen.has(record.id))
    if (next.length === 0) return
    await writeMileage([...next, ...current])
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}
