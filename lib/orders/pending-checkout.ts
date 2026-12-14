import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

export type PendingCheckout = {
  paymentIntentId: string
  customerId: string
  firstName: string
  lastName: string
  email: string
  phone: string
  forwarderId: string
  roomId: string
  lines: { productId: string; qty: number; color: string; optionLabel: string; hotSaleItemId?: string }[]
  termsAccepted: boolean
  termsAcceptedAt: string
  termsVersion: string
  userAgent: string
  customerSignature: string
  clientIp: string
  savedAt: string
}

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "pending-checkouts.json")

async function readAll(): Promise<PendingCheckout[]> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return []
      const row = item as Partial<PendingCheckout>
      if (typeof row.paymentIntentId !== "string" || !/^pi_[A-Za-z0-9_]+$/.test(row.paymentIntentId)) return []
      if (typeof row.customerId !== "string" || !Array.isArray(row.lines)) return []
      return [row as PendingCheckout]
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

async function writeAll(rows: PendingCheckout[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.pending-checkouts-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(rows, null, 2)}\n`, "utf8")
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

export function savePendingCheckout(entry: PendingCheckout) {
  return enqueue(async () => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000
    const current = (await readAll()).filter((row) => row.paymentIntentId !== entry.paymentIntentId && Date.parse(row.savedAt) > cutoff)
    current.push(entry)
    await writeAll(current.slice(-100))
  })
}

export function readPendingCheckout(paymentIntentId: string) {
  return enqueue(async () => {
    const current = await readAll()
    return current.find((row) => row.paymentIntentId === paymentIntentId) ?? null
  })
}

export function deletePendingCheckout(paymentIntentId: string) {
  return enqueue(async () => {
    const current = await readAll()
    await writeAll(current.filter((row) => row.paymentIntentId !== paymentIntentId))
  })
}
