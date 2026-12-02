"use client"

import { AdminBack } from "@/components/admin/admin-back"
import { useAdminCountry } from "@/components/admin/admin-country"
import { CountriesManager } from "@/components/admin/countries-manager"

export function CountriesScreen() {
  const { countries } = useAdminCountry()

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">ქვეყნების მართვა</h1>
      </div>
      <CountriesManager countries={countries} />
    </div>
  )
}
