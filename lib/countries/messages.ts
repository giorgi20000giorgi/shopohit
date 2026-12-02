export type PublicMessages = {
  welcome: string
  intro: string
  currency: string
  language: string
  notFoundTitle: string
  notFoundBody: string
  backHome: string
}

const en: PublicMessages = {
  welcome: "Welcome",
  intro: "SHOPOHIT.COM — original brands from the US.",
  currency: "Currency",
  language: "Language",
  notFoundTitle: "Page not found",
  notFoundBody: "This address does not exist.",
  backHome: "Back to home",
}

const messages: Record<string, PublicMessages> = {
  en,
  ka: {
    welcome: "კეთილი იყოს თქვენი მობრძანება",
    intro: "SHOPOHIT.COM — ორიგინალი ბრენდები ამერიკიდან.",
    currency: "ვალუტა",
    language: "ენა",
    notFoundTitle: "გვერდი ვერ მოიძებნა",
    notFoundBody: "ეს მისამართი არ არსებობს.",
    backHome: "მთავარზე დაბრუნება",
  },
  uk: {
    welcome: "Ласкаво просимо",
    intro: "SHOPOHIT.COM — оригінальні бренди з Америки.",
    currency: "Валюта",
    language: "Мова",
    notFoundTitle: "Сторінку не знайдено",
    notFoundBody: "Цієї адреси не існує.",
    backHome: "На головну",
  },
}

export function getPublicMessages(languageCode: string) {
  return messages[languageCode] ?? en
}
