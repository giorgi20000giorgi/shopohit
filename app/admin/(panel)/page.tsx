import Link from "next/link"
import { DollarSign, Globe, Map, MapPin, Package, Plus, Receipt, Route, ScanLine, Users } from "lucide-react"
import { adminCards, type AdminCardId } from "@/lib/admin/cards"
import { hasAdminCard, requireAdmin } from "@/lib/admin/guard"

const icons: Record<AdminCardId, typeof Package> = {
  products: Package,
  "product-new": Plus,
  countries: Globe,
  branches: MapPin,
  orders: Route,
  scanners: ScanLine,
  users: Users,
  prices: DollarSign,
  map: Map,
  finance: Receipt,
}

export default async function AdminPage() {
  const actor = await requireAdmin()
  const visible = adminCards.filter((card) => hasAdminCard(actor, card.id))
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="sr-only">ადმინი</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {visible.map((card) => {
          const Icon = icons[card.id]
          return (
            <Link
              key={card.href}
              href={card.href}
              className="flex min-h-48 flex-col justify-between rounded-3xl border border-neutral-200 bg-white p-6 transition hover:border-neutral-950 focus-visible:border-neutral-950 focus-visible:outline-none"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-neutral-100 text-neutral-950">
                <Icon className="size-6" />
              </span>
              <span className="mt-10 text-xl font-semibold tracking-tight">{card.title}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
