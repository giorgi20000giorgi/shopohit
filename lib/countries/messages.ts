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
  uz: {
    welcome: "Xush kelibsiz",
    intro: "SHOPOHIT.COM — Amerikadan original brendlar.",
    currency: "Valyuta",
    language: "Til",
    notFoundTitle: "Sahifa topilmadi",
    notFoundBody: "Bu manzil mavjud emas.",
    backHome: "Bosh sahifaga",
  },
  hy: {
    welcome: "Բարի գալուստ",
    intro: "SHOPOHIT.COM — օրիգինալ բրենդներ Ամերիկայից։",
    currency: "Արժույթ",
    language: "Լեզու",
    notFoundTitle: "Էջը չի գտնվել",
    notFoundBody: "Այս հասցեն գոյություն չունի։",
    backHome: "Գլխավոր էջ",
  },
  az: {
    welcome: "Xoş gəlmisiniz",
    intro: "SHOPOHIT.COM — Amerikadan orijinal brendlər.",
    currency: "Valyuta",
    language: "Dil",
    notFoundTitle: "Səhifə tapılmadı",
    notFoundBody: "Bu ünvan mövcud deyil.",
    backHome: "Ana səhifəyə",
  },
}

export function getPublicMessages(languageCode: string) {
  return messages[languageCode] ?? en
}
