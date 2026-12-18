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
  phone: string
  forwarderId: string
  roomId: string
  passwordHash: string
  blocked: boolean
  createdAt: string
  lastSeenAt: string
}

export type CustomerRecord = {
  id: string
  provider: AccountProvider
  email: string
  name: string
  image: string
  blocked: boolean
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

function cleanPhone(value: string) {
  const phone = value.replace(/[^\d+\-() ]/g, "").trim().slice(0, 20)
  const digits = phone.replace(/\D/g, "")
  if (!phone || digits.length < 6 || digits.length > 15) return ""
  return phone
}

function cleanImage(value: string) {
  const image = value.trim()
  return /^https:\/\/[^\s]{1,2000}$/.test(image) ? image : ""
}

function cleanForwarderId(value: unknown) {
  if (typeof value !== "string") return ""
  const id = value.trim()
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : ""
}

function cleanRoomId(value: unknown) {
  if (typeof value !== "string") return ""
  const room = value.trim()
  return /^[A-Za-z0-9-]{2,40}$/.test(room) ? room : ""
}

function knownId(value: string) {
  return /^(google|facebook|apple|email):[A-Za-z0-9._%+@-]{1,200}$/.test(value)
}

function cleanAccountId(value: string) {
  const id = value.trim()
  return /^[A-Za-z0-9._%+@-]{1,200}$/.test(id) ? id : ""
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
    phone: typeof record.phone === "string" ? cleanPhone(record.phone) : "",
    forwarderId: cleanForwarderId(record.forwarderId),
    roomId: cleanRoomId(record.roomId),
    passwordHash: cleanHash(record.passwordHash),
    blocked: record.blocked === true,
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

function enqueue<T>(task: () => Promise<T>) {
  const run = writeQueue.then(task, task)
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function socialCustomerId(provider: string, providerAccountId: string) {
  if (!isSocial(provider)) return ""
  const accountId = cleanAccountId(providerAccountId)
  return accountId ? `${provider}:${accountId}` : ""
}

function toRecord(customer: Customer): CustomerRecord {
  return {
    id: customer.id,
    provider: customer.provider,
    email: customer.email,
    name: customer.name,
    image: customer.image,
    blocked: customer.blocked,
    createdAt: customer.createdAt,
    lastSeenAt: customer.lastSeenAt,
  }
}

export function listCustomers() {
  return enqueue(async () => {
    const customers = await readCustomers()
    return customers
      .map(toRecord)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
  })
}

export function accessBlocked(input: { id?: string; email?: string }) {
  const id = input.id && knownId(input.id) ? input.id : ""
  const email = input.email ? cleanEmail(input.email.toLowerCase()) : ""
  const target = id || (email ? `email:${email}` : "")
  if (!target) return Promise.resolve(false)
  return enqueue(async () => {
    const customers = await readCustomers()
    return customers.some((customer) => customer.blocked && customer.id === target)
  })
}

export function setCustomerBlocked(id: string, blocked: boolean) {
  if (!knownId(id)) return Promise.resolve(false)
  return enqueue(async () => {
    const customers = await readCustomers()
    if (!customers.some((customer) => customer.id === id)) return false
    await writeCustomers(customers.map((customer) => (customer.id === id ? { ...customer, blocked } : customer)))
    return true
  })
}

export function deleteCustomer(id: string) {
  if (!knownId(id)) return Promise.resolve(false)
  return enqueue(async () => {
    const customers = await readCustomers()
    if (!customers.some((customer) => customer.id === id)) return false
    await writeCustomers(customers.filter((customer) => customer.id !== id))
    return true
  })
}

export function saveCustomer(input: {
  provider: string
  providerAccountId: string
  email: string
  name: string
  image: string
}) {
  if (!isSocial(input.provider)) return Promise.resolve()
  const provider = input.provider
  const id = socialCustomerId(provider, input.providerAccountId)
  if (!id) return Promise.resolve()
  const providerAccountId = id.slice(provider.length + 1)
  const email = cleanEmail(input.email)
  const name = clean(input.name, 120)
  const image = cleanImage(input.image)
  return enqueue(async () => {
    const current = await readCustomers()
    const now = new Date().toISOString()
    const existing = current.find((customer) => customer.id === id)
    const next: Customer = existing
      ? {
          ...existing,
          email: email || existing.email,
          name: name || existing.name,
          image: image || existing.image,
          phone: existing.phone,
          forwarderId: existing.forwarderId,
          roomId: existing.roomId,
          lastSeenAt: now,
        }
      : {
          id,
          provider,
          providerAccountId,
          email,
          name,
          image,
          phone: "",
          forwarderId: "",
          roomId: "",
          passwordHash: "",
          blocked: false,
          createdAt: now,
          lastSeenAt: now,
        }
    await writeCustomers([next, ...current.filter((customer) => customer.id !== id)])
  })
}

export function findCustomerByEmail(emailRaw: string) {
  const email = cleanEmail(emailRaw.toLowerCase())
  if (!email) return Promise.resolve(null)
  return enqueue(async () => {
    const matches = (await readCustomers()).filter((customer) => customer.email.toLowerCase() === email)
    const customer = matches.find((item) => item.provider === "email") ?? matches[0]
    return customer ? toRecord(customer) : null
  })
}

export function registerEmailCustomer(input: { name: string; email: string; password: string }) {
  const email = cleanEmail(input.email.toLowerCase())
  const name = clean(input.name, 80)
  if (!email || name.length < 2) return Promise.resolve("invalid" as const)
  if (input.password.length < 8 || input.password.length > 200) return Promise.resolve("weak" as const)
  return enqueue(async () => {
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
      phone: "",
      forwarderId: "",
      roomId: "",
      passwordHash: await hashPassword(input.password),
      blocked: false,
      createdAt: now,
      lastSeenAt: now,
    }
    await writeCustomers([customer, ...current])
    return "ok" as const
  })
}

export function getCustomerContact(id: string) {
  if (!knownId(id)) return Promise.resolve(null)
  return enqueue(async () => {
    const customer = (await readCustomers()).find((item) => item.id === id)
    if (!customer) return null
    return { name: customer.name, email: customer.email, phone: customer.phone }
  })
}

export function getAccountProfile(id: string) {
  if (!knownId(id)) return Promise.resolve(null)
  return enqueue(async () => {
    const customer = (await readCustomers()).find((item) => item.id === id)
    if (!customer) return null
    return { phone: customer.phone, forwarderId: customer.forwarderId, roomId: customer.roomId }
  })
}

export function setCustomerPhone(id: string, phone: string) {
  if (!knownId(id)) return Promise.resolve(false)
  const next = cleanPhone(phone)
  if (!next) return Promise.resolve(false)
  return enqueue(async () => {
    const customers = await readCustomers()
    if (!customers.some((customer) => customer.id === id)) return false
    await writeCustomers(customers.map((customer) => (customer.id === id ? { ...customer, phone: next } : customer)))
    return true
  })
}

export function setAccountForwarder(id: string, forwarderId: string, roomId: string) {
  if (!knownId(id)) return Promise.resolve(false)
  const nextForwarder = cleanForwarderId(forwarderId)
  const nextRoom = cleanRoomId(roomId)
  if (!nextForwarder || !nextRoom) return Promise.resolve(false)
  return enqueue(async () => {
    const customers = await readCustomers()
    if (!customers.some((customer) => customer.id === id)) return false
    await writeCustomers(
      customers.map((customer) =>
        customer.id === id ? { ...customer, forwarderId: nextForwarder, roomId: nextRoom } : customer,
      ),
    )
    return true
  })
}

export function setEmailPassword(emailRaw: string, password: string) {
  const email = cleanEmail(emailRaw.toLowerCase())
  if (!email || password.length < 8 || password.length > 200) return Promise.resolve(false)
  return enqueue(async () => {
    const customers = await readCustomers()
    const index = customers.findIndex(
      (customer) => customer.provider === "email" && customer.email.toLowerCase() === email && !customer.blocked,
    )
    if (index < 0) return false
    const passwordHash = await hashPassword(password)
    await writeCustomers(customers.map((customer, item) => (item === index ? { ...customer, passwordHash } : customer)))
    return true
  })
}

export function verifyEmailPassword(emailRaw: string, password: string) {
  const email = cleanEmail(emailRaw.toLowerCase())
  if (!email || password.length < 1 || password.length > 200) return Promise.resolve(null)
  return enqueue(async () => {
    const current = await readCustomers()
    const customer = current.find((item) => item.provider === "email" && item.email.toLowerCase() === email)
    if (!customer?.passwordHash) return null
    if (!(await passwordMatches(password, customer.passwordHash))) return null
    if (customer.blocked) return "blocked" as const
    const now = new Date().toISOString()
    await writeCustomers(current.map((item) => (item.id === customer.id ? { ...item, lastSeenAt: now } : item)))
    return { id: customer.id, email: customer.email, name: customer.name }
  })
}
