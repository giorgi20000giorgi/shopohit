export const TERMS_VERSION = "v1.0-ff"

export function freightTermsText(carrierName: string, roomNumber: string) {
  const carrier = carrierName.trim() || "the selected freight forwarder"
  const room = roomNumber.trim() || "—"
  return `I confirm that my order will be delivered to my selected freight forwarder (${carrier}, Room #${room}). I acknowledge that the seller's responsibility ends upon confirmed delivery to this US warehouse address.`
}

export function parseTermsAcceptance(input: {
  termsAccepted?: unknown
  termsAcceptedAt?: unknown
  termsVersion?: unknown
}): { ok: true; termsAcceptedAt: string; termsVersion: typeof TERMS_VERSION } | { ok: false } {
  if (input.termsAccepted !== true) return { ok: false }
  if (input.termsVersion !== TERMS_VERSION) return { ok: false }
  if (typeof input.termsAcceptedAt !== "string") return { ok: false }
  const at = Date.parse(input.termsAcceptedAt)
  if (!Number.isFinite(at)) return { ok: false }
  const now = Date.now()
  if (at > now + 5 * 60 * 1000) return { ok: false }
  if (at < now - 24 * 60 * 60 * 1000) return { ok: false }
  return { ok: true, termsAcceptedAt: new Date(at).toISOString(), termsVersion: TERMS_VERSION }
}
