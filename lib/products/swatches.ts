export type ColorSwatch = {
  hex: string
  ka: string
  uk: string
  en: string
}

export const COLOR_SWATCHES: ColorSwatch[] = [
  { hex: "#111111", ka: "შავი", uk: "Чорний", en: "Black" },
  { hex: "#FFFFFF", ka: "თეთრი", uk: "Білий", en: "White" },
  { hex: "#808080", ka: "ნაცრისფერი", uk: "Сірий", en: "Gray" },
  { hex: "#D8C3A5", ka: "ბეჟი", uk: "Бежевий", en: "Beige" },
  { hex: "#5C4033", ka: "ყავისფერი", uk: "Коричневий", en: "Brown" },
  { hex: "#1E3A8A", ka: "მუქი ლურჯი", uk: "Темно-синій", en: "Dark blue" },
  { hex: "#38BDF8", ka: "ცისფერი", uk: "Блакитний", en: "Sky blue" },
  { hex: "#DC2626", ka: "წითელი", uk: "Червоний", en: "Red" },
  { hex: "#7F1D1D", ka: "ბორდოსფერი", uk: "Бордовий", en: "Burgundy" },
  { hex: "#F472B6", ka: "ვარდისფერი", uk: "Рожевий", en: "Pink" },
  { hex: "#16A34A", ka: "მწვანე", uk: "Зелений", en: "Green" },
  { hex: "#556B2F", ka: "ზეთისხილისფერი", uk: "Оливковий", en: "Olive" },
  { hex: "#EAB308", ka: "ყვითელი", uk: "Жовтий", en: "Yellow" },
  { hex: "#EA580C", ka: "ნარინჯისფერი", uk: "Помаранчевий", en: "Orange" },
  { hex: "#9333EA", ka: "იასამნისფერი", uk: "Бузковий", en: "Purple" },
  { hex: "#D4AF37", ka: "ოქროსფერი", uk: "Золотий", en: "Gold" },
  { hex: "#C0C0C0", ka: "ვერცხლისფერი", uk: "Срібний", en: "Silver" },
]

export function swatchName(swatch: ColorSwatch, language: string) {
  if (language === "ka") return swatch.ka
  if (language === "uk") return swatch.uk
  return swatch.en
}

export function matchingSwatch(hex: string) {
  const normalized = hex.trim().toLowerCase()
  return COLOR_SWATCHES.find((swatch) => swatch.hex.toLowerCase() === normalized)
}
