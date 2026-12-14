import { headers } from "next/headers"

function clip(value: string, max: number) {
  return value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, max)
}

function validIp(value: string) {
  if (!value || value.length > 64) return ""
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(value)) {
    return value.split(".").every((part) => {
      const n = Number(part)
      return Number.isInteger(n) && n >= 0 && n <= 255
    })
      ? value
      : ""
  }
  if (/^[0-9a-fA-F:]+$/.test(value) && value.includes(":")) return value
  return ""
}

export async function readRequestAudit(clientUserAgent?: string) {
  const store = await headers()
  const forwarded = store.get("x-forwarded-for") ?? ""
  const candidates = [
    forwarded.split(",")[0] ?? "",
    store.get("x-real-ip") ?? "",
    store.get("cf-connecting-ip") ?? "",
    store.get("x-client-ip") ?? "",
  ]
  let clientIp = ""
  for (const raw of candidates) {
    clientIp = validIp(raw.trim())
    if (clientIp) break
  }
  const headerUa = clip(store.get("user-agent") ?? "", 400)
  const sentUa = clip(typeof clientUserAgent === "string" ? clientUserAgent : "", 400)
  return {
    clientIp,
    userAgent: headerUa || sentUa,
  }
}

export function shortUserAgent(value: string | undefined) {
  const ua = value?.trim() ?? ""
  if (!ua) return "—"
  const edge = /Edg\/([\d.]+)/.exec(ua)
  const chrome = /Chrome\/([\d.]+)/.exec(ua)
  const firefox = /Firefox\/([\d.]+)/.exec(ua)
  const safari = /Version\/([\d.]+).*Safari/.exec(ua)
  const browser = edge
    ? `Edge ${edge[1].split(".")[0]}`
    : chrome && !edge
      ? `Chrome ${chrome[1].split(".")[0]}`
      : firefox
        ? `Firefox ${firefox[1].split(".")[0]}`
        : safari
          ? `Safari ${safari[1].split(".")[0]}`
          : /Safari\//.test(ua)
            ? "Safari"
            : ua.slice(0, 48)
  const android = /Android ([\d.]+)/.exec(ua)
  const ios = /iPhone OS ([\d_]+)/.exec(ua)
  const os = /Windows NT/.test(ua)
    ? "Windows"
    : android
      ? `Android ${android[1]}`
      : ios
        ? `iOS ${ios[1].replace(/_/g, ".")}`
        : /iPad/.test(ua)
          ? "iPadOS"
          : /Mac OS X/.test(ua)
            ? "macOS"
            : /Linux/.test(ua)
              ? "Linux"
              : ""
  return os ? `${browser} · ${os}` : browser
}

export function parseClientIp(value: unknown) {
  return typeof value === "string" ? validIp(value.trim()) : ""
}

export function parseUserAgent(value: unknown) {
  return typeof value === "string" ? clip(value, 400) : ""
}

export function parseIsoDate(value: unknown) {
  if (typeof value !== "string") return ""
  const at = Date.parse(value)
  return Number.isFinite(at) ? new Date(at).toISOString() : ""
}

const signaturePattern = /^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/

export function parseCustomerSignature(value: unknown) {
  if (typeof value !== "string") return ""
  const signature = value.trim()
  if (signature.length < 32 || signature.length > 180000 || !signaturePattern.test(signature)) return ""
  return signature
}
