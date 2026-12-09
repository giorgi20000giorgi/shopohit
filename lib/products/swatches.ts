export type ColorSwatch = {
  hex: string
  ka: string
  uk: string
  en: string
  uz: string
  hy: string
  az: string
}

export const COLOR_SWATCHES: ColorSwatch[] = [
  { hex: "#111111", ka: "შავი", uk: "Чорний", en: "Black", uz: "Qora", hy: "Սև", az: "Qara" },
  { hex: "#FFFFFF", ka: "თეთრი", uk: "Білий", en: "White", uz: "Oq", hy: "Սպիտակ", az: "Ağ" },
  { hex: "#808080", ka: "ნაცრისფერი", uk: "Сірий", en: "Gray", uz: "Kulrang", hy: "Մոխրագույն", az: "Boz" },
  { hex: "#D8C3A5", ka: "ბეჟი", uk: "Бежевий", en: "Beige", uz: "Och jigarrang", hy: "Բեժ", az: "Bej" },
  { hex: "#5C4033", ka: "ყავისფერი", uk: "Коричневий", en: "Brown", uz: "Jigarrang", hy: "Շագանակագույն", az: "Qəhvəyi" },
  { hex: "#1E3A8A", ka: "მუქი ლურჯი", uk: "Темно-синій", en: "Dark blue", uz: "To'q ko'k", hy: "Մուգ կապույտ", az: "Tünd göy" },
  { hex: "#38BDF8", ka: "ცისფერი", uk: "Блакитний", en: "Sky blue", uz: "Havorang", hy: "Երկնագույն", az: "Açıq mavi" },
  { hex: "#DC2626", ka: "წითელი", uk: "Червоний", en: "Red", uz: "Qizil", hy: "Կարմիր", az: "Qırmızı" },
  { hex: "#7F1D1D", ka: "ბორდოსფერი", uk: "Бордовий", en: "Burgundy", uz: "Bordo", hy: "Բորդո", az: "Bordo" },
  { hex: "#F472B6", ka: "ვარდისფერი", uk: "Рожевий", en: "Pink", uz: "Pushti", hy: "Վարդագույն", az: "Çəhrayı" },
  { hex: "#16A34A", ka: "მწვანე", uk: "Зелений", en: "Green", uz: "Yashil", hy: "Կանաչ", az: "Yaşıl" },
  { hex: "#556B2F", ka: "ზეთისხილისფერი", uk: "Оливковий", en: "Olive", uz: "Zaytunrang", hy: "Ձիթապտղի", az: "Zeytun" },
  { hex: "#EAB308", ka: "ყვითელი", uk: "Жовтий", en: "Yellow", uz: "Sariq", hy: "Դեղին", az: "Sarı" },
  { hex: "#EA580C", ka: "ნარინჯისფერი", uk: "Помаранчевий", en: "Orange", uz: "To'q sariq", hy: "Նարնջագույն", az: "Narıncı" },
  { hex: "#9333EA", ka: "იასამნისფერი", uk: "Бузковий", en: "Purple", uz: "Binafsha", hy: "Մանուշակագույն", az: "Bənövşəyi" },
  { hex: "#D4AF37", ka: "ოქროსფერი", uk: "Золотий", en: "Gold", uz: "Oltinrang", hy: "Ոսկեգույն", az: "Qızılı" },
  { hex: "#C0C0C0", ka: "ვერცხლისფერი", uk: "Срібний", en: "Silver", uz: "Kumushrang", hy: "Արծաթագույն", az: "Gümüşü" },
]

export function swatchName(swatch: ColorSwatch, language: string) {
  if (language === "ka") return swatch.ka
  if (language === "uk") return swatch.uk
  if (language === "uz") return swatch.uz
  if (language === "hy") return swatch.hy
  if (language === "az") return swatch.az
  return swatch.en
}

export function matchingSwatch(hex: string) {
  const normalized = hex.trim().toLowerCase()
  return COLOR_SWATCHES.find((swatch) => swatch.hex.toLowerCase() === normalized)
}
