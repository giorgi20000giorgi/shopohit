export function bannerSize(value: unknown, fallback: number) {
  const amount = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN
  if (!Number.isFinite(amount)) return fallback
  return Math.min(80, Math.max(12, Math.round(amount)))
}

export function bannerFontSize(value: unknown, fallback: number) {
  const px = bannerSize(value, fallback)
  return `calc(${px}px * (0.62 + 0.38 * min(100cqi, 1600px) / 1600px))`
}
