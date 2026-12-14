import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { readRequestAudit } from "@/lib/orders/audit"
import { findCustomerByEmail, setEmailPassword } from "@/lib/auth/customers"
import { sendMail } from "@/lib/mail/send"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "password-resets.json")
const HOUR = 60 * 60 * 1000
const WINDOW = 15 * 60 * 1000

type ResetRow = {
  email: string
  tokenHash: string
  expiresAt: number
}

const attempts = new Map<string, number[]>()

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

function siteUrl() {
  return (process.env.AUTH_URL?.trim() || "https://shopohit.com").replace(/\/$/, "")
}

async function readRows(): Promise<ResetRow[]> {
  try {
    const parsed: unknown = JSON.parse(await readFile(file, "utf8"))
    if (!Array.isArray(parsed)) return []
    const now = Date.now()
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return []
      const row = item as { email?: unknown; tokenHash?: unknown; expiresAt?: unknown }
      if (typeof row.email !== "string" || typeof row.tokenHash !== "string" || typeof row.expiresAt !== "number") return []
      if (row.expiresAt <= now) return []
      return [{ email: row.email, tokenHash: row.tokenHash, expiresAt: row.expiresAt }]
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

async function writeRows(rows: ResetRow[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.password-resets-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(rows, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

function allow(key: string, limit: number) {
  const now = Date.now()
  const recent = (attempts.get(key) ?? []).filter((stamp) => now - stamp < WINDOW)
  if (recent.length >= limit) {
    attempts.set(key, recent)
    return false
  }
  recent.push(now)
  attempts.set(key, recent)
  return true
}

export async function requestPasswordReset(emailRaw: string) {
  const { clientIp } = await readRequestAudit()
  const email = emailRaw.trim().toLowerCase()
  if (!allow(`ip:${clientIp || "unknown"}`, 5) || !allow(`email:${email}`, 5)) return "limited" as const
  const customer = await findCustomerByEmail(email)
  if (!customer || customer.provider !== "email" || customer.blocked) return "ok" as const
  const token = randomBytes(32).toString("hex")
  const rows = (await readRows()).filter((row) => row.email !== customer.email)
  rows.push({ email: customer.email, tokenHash: hashToken(token), expiresAt: Date.now() + HOUR })
  await writeRows(rows)
  const link = `${siteUrl()}/account/reset?token=${token}`
  const text = `პაროლის აღსადგენად გახსენი ეს ბმული. ის 1 საათის განმავლობაში მოქმედებს:\n${link}`
  await sendMail({
    to: customer.email,
    subject: "პაროლის აღდგენა",
    text,
    html: `<p>პაროლის აღსადგენად გახსენი ეს ბმული. ის 1 საათის განმავლობაში მოქმედებს.</p><p><a href="${link}">${link}</a></p>`,
  })
  return "ok" as const
}

export async function resetPasswordWithToken(tokenRaw: string, password: string) {
  const token = tokenRaw.trim()
  if (!/^[0-9a-f]{64}$/i.test(token)) return "expired" as const
  if (password.length < 8 || password.length > 200) return "weak" as const
  const tokenHash = hashToken(token)
  const rows = await readRows()
  const row = rows.find((item) => {
    const left = Buffer.from(item.tokenHash)
    const right = Buffer.from(tokenHash)
    return left.length === right.length && timingSafeEqual(left, right)
  })
  if (!row || row.expiresAt <= Date.now()) return "expired" as const
  const saved = await setEmailPassword(row.email, password)
  if (!saved) return "expired" as const
  await writeRows(rows.filter((item) => item.tokenHash !== row.tokenHash))
  return "ok" as const
}
