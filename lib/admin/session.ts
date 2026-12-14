import { createHmac, scrypt, timingSafeEqual } from "node:crypto"
import { readRequestAudit } from "@/lib/orders/audit"

export const ADMIN_COOKIE = "shopohit_admin"
const MAX_AGE = 60 * 60 * 24 * 14
const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET?.trim() ?? ""
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  }
}

export function createSession() {
  const secret = sessionSecret()
  if (secret.length < 32) throw new Error("admin session is not configured")
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE
  const payload = `v1.${exp}`
  const sig = createHmac("sha256", secret).update(payload).digest("base64url")
  return `${payload}.${sig}`
}

export function validSession(token: string | undefined) {
  const secret = sessionSecret()
  if (!token || secret.length < 32) return false
  const parts = token.split(".")
  if (parts.length !== 3) return false
  const [version, exp, sig] = parts
  if (version !== "v1" || !/^\d+$/.test(exp)) return false
  if (Number(exp) < Math.floor(Date.now() / 1000)) return false
  const expected = createHmac("sha256", secret).update(`${version}.${exp}`).digest("base64url")
  const left = Buffer.from(sig)
  const right = Buffer.from(expected)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function safeAdminPath(value: string | undefined) {
  if (!value || value === "/admin/login" || value.startsWith("/admin/login/")) return "/admin"
  if (value !== "/admin" && !value.startsWith("/admin/")) return "/admin"
  if (value.includes("..") || value.includes("\\") || value.includes("?") || value.includes("#")) return "/admin"
  return value
}

const loginAttempts = new Map<string, number[]>()

export async function allowAdminLoginAttempt() {
  const { clientIp } = await readRequestAudit()
  const key = clientIp || "unknown"
  const now = Date.now()
  const windowMs = 15 * 60 * 1000
  const recent = (loginAttempts.get(key) ?? []).filter((stamp) => now - stamp < windowMs)
  if (recent.length >= 5) {
    loginAttempts.set(key, recent)
    return false
  }
  recent.push(now)
  loginAttempts.set(key, recent)
  return true
}

export function adminEmailMatches(email: string) {
  const expected = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase()
  const given = email.trim().toLowerCase()
  if (!expected || !given || given.length > 200) return false
  const left = Buffer.from(given)
  const right = Buffer.from(expected)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export async function passwordMatches(password: string) {
  if (password.length === 0 || password.length > 200) return false
  const encoded = process.env.ADMIN_PASSWORD_HASH?.trim() ?? ""
  const parts = encoded.split(":")
  if (parts.length !== 6 || parts[0] !== "scrypt") return false
  const N = Number(parts[1])
  const r = Number(parts[2])
  const p = Number(parts[3])
  if (N !== SCRYPT_N || r !== SCRYPT_R || p !== SCRYPT_P) return false
  if (!/^[0-9a-f]+$/i.test(parts[4]) || !/^[0-9a-f]+$/i.test(parts[5])) return false
  const salt = Buffer.from(parts[4], "hex")
  const expected = Buffer.from(parts[5], "hex")
  if (salt.length < 16 || expected.length !== 32) return false
  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, { N, r, p }, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
  if (actual.length !== expected.length) return false
  return timingSafeEqual(actual, expected)
}
