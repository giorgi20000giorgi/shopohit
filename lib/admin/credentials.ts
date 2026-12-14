import { copyFile, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

const file = path.join(process.cwd(), ".env.local")

function upsert(raw: string, key: string, value: string) {
  if (!value || /[\r\n]/.test(value)) throw new Error("invalid env value")
  const line = `${key}=${value}`
  const pattern = new RegExp(`^${key}=.*$`, "m")
  if (pattern.test(raw)) return raw.replace(pattern, line)
  const base = raw.length === 0 || raw.endsWith("\n") ? raw : `${raw}\n`
  return `${base}${line}\n`
}

export function currentAdminEmail() {
  return (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase()
}

export async function saveAdminCredentials(email: string, passwordHash: string) {
  let raw = ""
  try {
    raw = await readFile(file, "utf8")
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
  }
  const next = upsert(upsert(raw, "ADMIN_EMAIL", email), "ADMIN_PASSWORD_HASH", passwordHash)
  const temp = `${file}.${process.pid}.tmp`
  await writeFile(temp, next, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
  process.env.ADMIN_EMAIL = email
  process.env.ADMIN_PASSWORD_HASH = passwordHash
}
