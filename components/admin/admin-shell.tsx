import type { ReactNode } from "react"
import { AdminCountryProvider } from "@/components/admin/admin-country"
import { AdminHeader } from "@/components/admin/admin-header"
import { getAdminContext } from "@/lib/countries/context"

export async function AdminShell({ children }: { children: ReactNode }) {
  const { countries, country } = await getAdminContext()

  return (
    <AdminCountryProvider countries={countries} country={country}>
      <AdminHeader countries={countries} activeCode={country?.code ?? null} />
      <main className="flex flex-1 flex-col">{children}</main>
    </AdminCountryProvider>
  )
}
