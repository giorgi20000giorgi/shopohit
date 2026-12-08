import type { Metadata } from "next"
import { CountriesScreen } from "@/components/admin/countries-screen"

export const metadata: Metadata = {
  title: "ქვეყნების მართვა",
}

export default function CountriesPage() {
  return <CountriesScreen />
}
