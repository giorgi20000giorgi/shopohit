import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { hashPassword, passwordMatches } from "./password"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "customers.json")

export type SocialProvider = "google" | "facebook" | "apple"
export type AccountProvider = SocialProvider | "email"

export type Customer = {
  id: string
  provider: AccountProvider
  providerAccountId: string
  email: string
  name: string
  image: string
  passwordHash: string
  createdAt: string
  lastSeenAt: string
}

function isSocial(value: string): value is SocialProvider {
  return value === "google" || value === "facebook" || value === "apple"
}

function isAccount(value: string): value is AccountProvider {
  return isSocial(value) || value === "email"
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
  return /^[A-Za-z0-9._@+-]{1,200}$/.test(id) ? id : ""
}

function cleanHash(value: unknown) {
  if (typeof value !== "string") return ""
  return /^scrypt:16384:8:1:[0-9a-f]{32}:[0-9a-f]{64}$/i.test(value) ? value : ""
}

function parseCustomer(value: unknown): Customer | null {
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>
  if (typeof record.provider !== "string" || !isAccount(record.provider)) return null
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
    passwordHash: cleanHash(record.passwordHash),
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
  if (!isSocial(input.provider)) return Promise.resolve()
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
          passwordHash: "",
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

export function registerEmailCustomer(input: { name: string; email: string; password: string }) {
  const email = cleanEmail(input.email.toLowerCase())
  const name = clean(input.name, 80)
  if (!email || name.length < 2) return Promise.resolve("invalid" as const)
  if (input.password.length < 8 || input.password.length > 200) return Promise.resolve("weak" as const)
  const run = writeQueue.then(async () => {
    const current = await readCustomers()
    if (current.some((customer) => customer.email.toLowerCase() === email)) return "exists" as const
    const now = new Date().toISOString()
    const customer: Customer = {
      id: `email:${email}`,
      provider: "email",
      providerAccountId: email,
      email,
      name,
      image: "",
      passwordHash: await hashPassword(input.password),
      createdAt: now,
      lastSeenAt: now,
    }
    await writeCustomers([customer, ...current])
    return "ok" as const
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export async function verifyEmailPassword(emailRaw: string, password: string) {
  const email = cleanEmail(emailRaw.toLowerCase())
  if (!email || password.length < 1 || password.length > 200) return null
  const current = await readCustomers()
  const customer = current.find((item) => item.provider === "email" && item.email.toLowerCase() === email)
  if (!customer?.passwordHash) return null
  if (!(await passwordMatches(password, customer.passwordHash))) return null
  const now = new Date().toISOString()
  const run = writeQueue.then(async () => {
    const latest = await readCustomers()
    await writeCustomers(
      latest.map((item) => (item.id === customer.id ? { ...item, lastSeenAt: now } : item)),
    )
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  await run
  return { id: customer.id, email: customer.email, name: customer.name }
}
