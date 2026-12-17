export const bannerTextColors = [
  { id: "white", label: "თეთრი", hex: "#ffffff" },
  { id: "black", label: "შავი", hex: "#111111" },
  { id: "gold", label: "ოქროსფერი", hex: "#d4af37" },
  { id: "red", label: "წითელი", hex: "#dc2626" },
  { id: "green", label: "მწვანე", hex: "#16a34a" },
  { id: "blue", label: "ლურჯი", hex: "#2563eb" },
] as const

export type BannerTextColor = (typeof bannerTextColors)[number]["id"]

const hexById: Record<string, string> = Object.fromEntries(bannerTextColors.map((color) => [color.id, color.hex]))

export function isBannerTextColor(value: unknown): value is BannerTextColor {
  return typeof value === "string" && value in hexById
}

export function bannerTextColor(value: unknown): BannerTextColor {
  return isBannerTextColor(value) ? value : "white"
}

export function bannerTextHex(value: unknown) {
  return hexById[bannerTextColor(value)]
}
