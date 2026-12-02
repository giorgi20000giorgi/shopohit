"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { Country } from "@/lib/countries/types"

type AdminCountryValue = {
  countries: Country[]
  country: Country | null
}

const AdminCountryContext = createContext<AdminCountryValue | null>(null)

export function AdminCountryProvider({
  countries,
  country,
  children,
}: AdminCountryValue & { children: ReactNode }) {
  return <AdminCountryContext.Provider value={{ countries, country }}>{children}</AdminCountryContext.Provider>
}

export function useAdminCountry() {
  const value = useContext(AdminCountryContext)
  if (!value) throw new Error("useAdminCountry must be used within AdminCountryProvider")
  return value
}
