import Link from "next/link"
import { DollarSign, Flame, Globe, Images, Map, MapPin, Package, Receipt, Route, ScanLine, Users } from "lucide-react"
import { adminCards, type AdminCardId } from "@/lib/admin/cards"
import { hasAdminCard, requireAdmin } from "@/lib/admin/guard"

const icons: Record<Exclude<AdminCardId, "product-new">, typeof Package> = {
  products: Package,
  countries: Globe,
  branches: MapPin,
  orders: Route,
  "hot-sales": Flame,
  scanners: ScanLine,
  banners: Images,
  users: Users,
  prices: DollarSign,
  map: Map,
  finance: Receipt,
}

export default async function AdminPage() {
  const actor = await requireAdmin()
  const visible = adminCards.filter((card) => card.id !== "product-new" && hasAdminCard(actor, card.id))
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="sr-only">ადმინი</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {visible.map((card) => {
          const Icon = icons[card.id as Exclude<AdminCardId, "product-new">]
          return (
            <Link
              key={card.href}
              href={card.href}
              className="flex min-h-36 flex-col justify-between rounded-3xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-950 focus-visible:border-neutral-950 focus-visible:outline-none sm:min-h-40 sm:p-5"
            >
              <span className="grid size-10 place-items-center rounded-2xl bg-neutral-100 text-neutral-950">
                <Icon className="size-5" />
              </span>
              <span className="mt-6 text-base font-semibold tracking-tight sm:text-lg">{card.title}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
