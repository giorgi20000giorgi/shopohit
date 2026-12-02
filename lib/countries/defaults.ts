import type { Country } from "@/lib/countries/types"

export const FALLBACK_COUNTRY: Country = {
  id: "fallback-us",
  name: "United States",
  code: "US",
  languageName: "English",
  languageCode: "en",
  visible: true,
  currencyCode: "USD",
  currencySymbol: "$",
  usdRate: 1,
}

export function createDefaultCountries(): Country[] {
  return [
    {
      id: "ge",
      name: "საქართველო",
      code: "GE",
      languageName: "ქართული",
      languageCode: "ka",
      visible: true,
      currencyCode: "GEL",
      currencySymbol: "₾",
      usdRate: 2.75,
    },
    {
      id: "ua",
      name: "Україна",
      code: "UA",
      languageName: "Українська",
      languageCode: "uk",
      visible: true,
      currencyCode: "UAH",
      currencySymbol: "₴",
      usdRate: 41.5,
    },
    {
      id: "us",
      name: "United States",
      code: "US",
      languageName: "English",
      languageCode: "en",
      visible: true,
      currencyCode: "USD",
      currencySymbol: "$",
      usdRate: 1,
    },
  ]
}
