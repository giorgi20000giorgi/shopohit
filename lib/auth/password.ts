import { randomBytes, scrypt, timingSafeEqual } from "node:crypto"

const N = 16384
const R = 8
const P = 1

function scryptAsync(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, { N, r: R, p: P }, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const hash = await scryptAsync(password, salt)
  return `scrypt:${N}:${R}:${P}:${salt.toString("hex")}:${hash.toString("hex")}`
}

export async function passwordMatches(password: string, encoded: string) {
  if (password.length < 1 || password.length > 200) return false
  const parts = encoded.split(":")
  if (parts.length !== 6 || parts[0] !== "scrypt") return false
  if (Number(parts[1]) !== N || Number(parts[2]) !== R || Number(parts[3]) !== P) return false
  if (!/^[0-9a-f]{32}$/i.test(parts[4]) || !/^[0-9a-f]{64}$/i.test(parts[5])) return false
  const salt = Buffer.from(parts[4], "hex")
  const expected = Buffer.from(parts[5], "hex")
  const actual = await scryptAsync(password, salt)
  if (actual.length !== expected.length) return false
  return timingSafeEqual(actual, expected)
}
