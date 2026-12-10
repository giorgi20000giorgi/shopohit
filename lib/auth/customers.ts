import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "customers.json")

export type SocialProvider = "google" | "facebook" | "apple"

export type Customer = {
  id: string
  provider: SocialProvider
  providerAccountId: string
  email: string
  name: string
  image: string
  createdAt: string
  lastSeenAt: string
}

function isProvider(value: string): value is SocialProvider {
  return value === "google" || value === "facebook" || value === "apple"
}

function clean(value: string, max: number) {
  return value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, max)
}

function cleanEmail(value: string) {
  const email = clean(value, 200)
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : ""
}

function cleanImage(value: string) {
  const image = value.trim()
  return /^https:\/\/[^\s]{1,400}$/.test(image) ? image : ""
}

function cleanAccountId(value: string) {
  const id = value.trim()
  return /^[A-Za-z0-9._-]{1,200}$/.test(id) ? id : ""
}

function parseCustomer(value: unknown): Customer | null {
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>
  if (typeof record.provider !== "string" || !isProvider(record.provider)) return null
  if (typeof record.providerAccountId !== "string") return null
  const providerAccountId = cleanAccountId(record.providerAccountId)
  if (!providerAccountId) return null
  const id = `${record.provider}:${providerAccountId}`
  return {
    id,
    provider: record.provider,
    providerAccountId,
    email: typeof record.email === "string" ? cleanEmail(record.email) : "",
    name: typeof record.name === "string" ? clean(record.name, 120) : "",
    image: typeof record.image === "string" ? cleanImage(record.image) : "",
    createdAt: typeof record.createdAt === "string" ? record.createdAt : new Date(0).toISOString(),
    lastSeenAt: typeof record.lastSeenAt === "string" ? record.lastSeenAt : new Date(0).toISOString(),
  }
}

async function readCustomers() {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const customer = parseCustomer(item)
      return customer ? [customer] : []
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

async function writeCustomers(customers: Customer[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.customers-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(customers, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

let writeQueue: Promise<void> = Promise.resolve()

export function saveCustomer(input: {
  provider: string
  providerAccountId: string
  email: string
  name: string
  image: string
}) {
  if (!isProvider(input.provider)) return Promise.resolve()
  const provider = input.provider
  const providerAccountId = cleanAccountId(input.providerAccountId)
  if (!providerAccountId) return Promise.resolve()
  const id = `${provider}:${providerAccountId}`
  const email = cleanEmail(input.email)
  const name = clean(input.name, 120)
  const image = cleanImage(input.image)
  const run = writeQueue.then(async () => {
    const current = await readCustomers()
    const now = new Date().toISOString()
    const existing = current.find((customer) => customer.id === id)
    const next: Customer = existing
      ? {
          ...existing,
          email: email || existing.email,
          name: name || existing.name,
          image: image || existing.image,
          lastSeenAt: now,
        }
      : {
          id,
          provider,
          providerAccountId,
          email,
          name,
          image,
          createdAt: now,
          lastSeenAt: now,
        }
    await writeCustomers([next, ...current.filter((customer) => customer.id !== id)])
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}
