import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { adminCards, isAdminCard, type AdminCardId } from "@/lib/admin/cards"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "admin-access.json")

export type AdminGrant = {
  customerId: string
  cards: AdminCardId[]
}

function knownCustomer(value: string) {
  return /^(google|facebook|apple|email):[A-Za-z0-9._%+@-]{1,200}$/.test(value)
}

function parseGrant(value: unknown): AdminGrant | null {
  if (!value || typeof value !== "object") return null
  const row = value as { customerId?: unknown; cards?: unknown }
  if (typeof row.customerId !== "string" || !knownCustomer(row.customerId)) return null
  const listed = row.cards
  if (!Array.isArray(listed)) return null
  const cards = adminCards.map((card) => card.id).filter((id) => listed.includes(id))
  if (cards.length === 0) return null
  return { customerId: row.customerId, cards }
}

async function readGrants(): Promise<AdminGrant[]> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const grant = parseGrant(item)
      return grant ? [grant] : []
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

async function writeGrants(grants: AdminGrant[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.admin-access-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(grants, null, 2)}\n`, "utf8")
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

export function listAdminAccess() {
  return enqueue(readGrants)
}

export function cardsForCustomer(customerId: string) {
  return enqueue(async () => {
    const grant = (await readGrants()).find((item) => item.customerId === customerId)
    return grant?.cards ?? []
  })
}

export function saveCustomerAccess(customerId: string, cards: string[]) {
  if (!knownCustomer(customerId)) return Promise.resolve(false)
  const next = adminCards.map((card) => card.id).filter((id) => cards.includes(id) && isAdminCard(id))
  return enqueue(async () => {
    const current = await readGrants()
    const rest = current.filter((item) => item.customerId !== customerId)
    await writeGrants(next.length === 0 ? rest : [...rest, { customerId, cards: next }])
    return true
  })
}

export function clearCustomerAccess(customerId: string) {
  if (!knownCustomer(customerId)) return Promise.resolve()
  return enqueue(async () => {
    const current = await readGrants()
    if (!current.some((item) => item.customerId === customerId)) return
    await writeGrants(current.filter((item) => item.customerId !== customerId))
  })
}
