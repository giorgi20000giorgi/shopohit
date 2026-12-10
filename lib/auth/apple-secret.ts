import { createSign } from "node:crypto"

const SIX_MONTHS = 15_777_000

function base64url(value: string) {
  return Buffer.from(value).toString("base64url")
}

function ecdsaP1363(der: Buffer) {
  let index = 0
  if (der[index++] !== 0x30) throw new Error("apple signature")
  const lengthByte = der[index++]
  if (lengthByte & 0x80) index += lengthByte & 0x7f
  const read = () => {
    if (der[index++] !== 0x02) throw new Error("apple signature")
    const length = der[index++]
    let value = der.subarray(index, index + length)
    index += length
    if (value[0] === 0x00) value = value.subarray(1)
    if (value.length > 32) throw new Error("apple signature")
    const padded = Buffer.alloc(32)
    value.copy(padded, 32 - value.length)
    return padded
  }
  return Buffer.concat([read(), read()])
}

export function signAppleClientSecret(input: {
  clientId: string
  teamId: string
  keyId: string
  privateKey: string
  now?: number
}) {
  const now = input.now ?? Math.floor(Date.now() / 1000)
  const header = base64url(JSON.stringify({ alg: "ES256", kid: input.keyId }))
  const payload = base64url(
    JSON.stringify({
      iss: input.teamId,
      iat: now,
      exp: now + SIX_MONTHS,
      aud: "https://appleid.apple.com",
      sub: input.clientId,
    }),
  )
  const signingInput = `${header}.${payload}`
  const signer = createSign("SHA256")
  signer.update(signingInput)
  signer.end()
  return `${signingInput}.${ecdsaP1363(signer.sign(input.privateKey)).toString("base64url")}`
}

function privateKey() {
  let raw = process.env.AUTH_APPLE_PRIVATE_KEY?.trim() ?? ""
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1)
  }
  return raw.replace(/\\n/g, "\n").trim()
}

function appleMaterial() {
  return {
    clientId: process.env.AUTH_APPLE_ID?.trim() ?? "",
    teamId: process.env.AUTH_APPLE_TEAM_ID?.trim() ?? "",
    keyId: process.env.AUTH_APPLE_KEY_ID?.trim() ?? "",
    key: privateKey(),
  }
}

export function appleReady() {
  const { clientId, teamId, keyId, key } = appleMaterial()
  return Boolean(clientId && teamId && keyId && key.includes("PRIVATE KEY"))
}

let cached: { value: string; until: number } | null = null

export function appleClientSecret() {
  const { clientId, teamId, keyId, key } = appleMaterial()
  if (!clientId || !teamId || !keyId || !key.includes("PRIVATE KEY")) return null
  const now = Math.floor(Date.now() / 1000)
  if (cached && cached.until > now + 60 * 60 * 24) return cached.value
  try {
    const value = signAppleClientSecret({ clientId, teamId, keyId, privateKey: key, now })
    cached = { value, until: now + SIX_MONTHS }
    return value
  } catch {
    console.error("apple client secret could not be signed")
    return null
  }
}
