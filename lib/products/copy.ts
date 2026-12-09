const COPY = {
  ka: { h48: "მიწოდება 48 საათში", d7: "მიწოდება 7 სამუშაო დღემდე" },
  uk: { h48: "Доставка за 48 годин", d7: "Доставка до 7 робочих днів" },
  en: { h48: "Delivery in 48 hours", d7: "Delivery within 7 business days" },
  uz: { h48: "48 soat ichida yetkazish", d7: "7 ish kunigacha yetkazish" },
  hy: { h48: "Առաքում 48 ժամում", d7: "Առաքում մինչև 7 աշխատանքային օր" },
  az: { h48: "48 saat ərzində çatdırılma", d7: "7 iş gününə qədər çatdırılma" },
} as const

export function deliveryText(language: string, delivery: "48h" | "7d" | "") {
  if (!delivery) return ""
  const pack = language in COPY ? COPY[language as keyof typeof COPY] : COPY.en
  return delivery === "48h" ? pack.h48 : pack.d7
}
