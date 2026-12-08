export type VariantKind = "shoes" | "kids-shoes" | "apparel" | "kids-apparel" | "sunglasses" | "tech" | "simple"

const US_SHOE_SIZES = ["6", "6.5", "7", "7.5", "8", "8.5", "9", "9.5", "10", "10.5", "11", "11.5", "12"]
const KIDS_SHOE_SIZES = ["4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "1Y", "2Y", "3Y", "4Y", "5Y", "6Y"]
const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL"]
const KIDS_APPAREL_SIZES = [
  "0–3 თვე",
  "3–6 თვე",
  "6–12 თვე",
  "1–2 წელი",
  "3–4 წელი",
  "5–6 წელი",
  "7–8 წელი",
  "9–10 წელი",
  "11–12 წელი",
  "13–14 წელი",
]

export function resolveKind(categorySlug: string, subcategorySlug: string): VariantKind {
  if (categorySlug === "shoes") return subcategorySlug === "kids" ? "kids-shoes" : "shoes"
  if (categorySlug === "kids" && subcategorySlug === "shoes") return "kids-shoes"
  if (categorySlug === "clothing") return "apparel"
  if (categorySlug === "kids" && subcategorySlug === "clothing") return "kids-apparel"
  if (subcategorySlug === "sunglasses") return "sunglasses"
  if (categorySlug === "tech") return "tech"
  return "simple"
}

export function isSized(kind: VariantKind) {
  return kind === "shoes" || kind === "kids-shoes" || kind === "apparel" || kind === "kids-apparel" || kind === "sunglasses"
}

export function sizePreset(kind: VariantKind) {
  if (kind === "shoes") return US_SHOE_SIZES
  if (kind === "kids-shoes") return KIDS_SHOE_SIZES
  if (kind === "apparel") return APPAREL_SIZES
  if (kind === "kids-apparel") return KIDS_APPAREL_SIZES
  return []
}

export function sizeHeading(kind: VariantKind) {
  if (kind === "shoes") return "US ზომა"
  if (kind === "kids-shoes") return "საბავშვო ზომა"
  if (kind === "apparel") return "ზომა"
  if (kind === "kids-apparel") return "ასაკი / ზომა"
  return "ზომა"
}
