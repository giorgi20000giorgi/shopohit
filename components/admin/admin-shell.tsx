import type { ReactNode } from "react"
import { AdminCountryProvider } from "@/components/admin/admin-country"
import { AdminHeader } from "@/components/admin/admin-header"
import { adminCards } from "@/lib/admin/cards"
import { hasAdminCard, readAdminActor } from "@/lib/admin/guard"
import { getAdminContext } from "@/lib/countries/context"

export async function AdminShell({ children }: { children: ReactNode }) {
  const [{ countries, country }, actor] = await Promise.all([getAdminContext(), readAdminActor()])
  const links = actor
    ? adminCards.filter((card) => card.id !== "product-new" && hasAdminCard(actor, card.id))
    : []

  return (
    <AdminCountryProvider countries={countries} country={country}>
      <AdminHeader countries={countries} activeCode={country?.code ?? null} links={links} />
      <main className="flex flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
    </AdminCountryProvider>
  )
}
