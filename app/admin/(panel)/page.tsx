import Link from "next/link"
import { DollarSign, Globe, Map, MapPin, Package, Plus, Route, ScanLine, Users } from "lucide-react"

const cards = [
  { href: "/admin/products" as const, title: "პროდუქტები", icon: Package },
  { href: "/admin/products/new" as const, title: "პროდუქტის დამატება", icon: Plus },
  { href: "/admin/countries" as const, title: "ქვეყნების მართვა", icon: Globe },
  { href: "/admin/branches" as const, title: "ფილიალები", icon: MapPin },
  { href: "/admin/orders" as const, title: "შეკვეთები", icon: Route },
  { href: "/admin/scanners" as const, title: "მაღაზიების სკანერი", icon: ScanLine },
  { href: "/admin/users" as const, title: "მომხმარებლები", icon: Users },
  { href: "/admin/prices" as const, title: "ფასების მართვა", icon: DollarSign },
  { href: "/admin/map" as const, title: "რუკა", icon: Map },
]

export default function AdminPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="sr-only">ადმინი</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.icon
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
