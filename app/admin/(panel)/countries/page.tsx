import type { Metadata } from "next"
import { CountriesScreen } from "@/components/admin/countries-screen"
import { requireAdmin } from "@/lib/admin/guard"

export const metadata: Metadata = {
  title: "ქვეყნების მართვა",
}

export default async function CountriesPage() {
  await requireAdmin("countries")
  return <CountriesScreen />
}
