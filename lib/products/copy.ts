const COPY = {
  ka: { h48: "მიწოდება 48 საათში", d7: "მიწოდება 7 სამუშაო დღემდე" },
  uk: { h48: "Доставка за 48 годин", d7: "Доставка до 7 робочих днів" },
  en: { h48: "Delivery in 48 hours", d7: "Delivery within 7 business days" },
} as const

export function deliveryText(language: string, delivery: "48h" | "7d" | "") {
  if (!delivery) return ""
  const pack = language === "ka" || language === "uk" ? COPY[language] : COPY.en
  return delivery === "48h" ? pack.h48 : pack.d7
}
