import { timingSafeEqual } from "node:crypto"

export function authorizeUpload(header: string | null) {
  const secret = process.env.SCANNER_UPLOAD_TOKEN?.trim() ?? ""
  const provided = header?.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : ""
  if (!secret || !provided) return false
  const left = Buffer.from(provided)
  const right = Buffer.from(secret)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}
