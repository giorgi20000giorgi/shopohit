import type { Metadata } from "next"
import Link from "next/link"
import { Glasses, Shirt, ShoppingBag, Sparkles, Store } from "lucide-react"
import { AdminBack } from "@/components/admin/admin-back"
import { requireAdmin } from "@/lib/admin/guard"

export const metadata: Metadata = {
  title: "მაღაზიების სკანერი",
}

const scanners = [
  { href: "/admin/scanners/famousfootwear" as const, title: "famousfootwear.com", icon: Store },
  { href: "/admin/scanners/sunglasshut" as const, title: "sunglasshut.com", icon: Glasses },
  { href: "/admin/scanners/uniqlo" as const, title: "uniqlo.com", icon: Shirt },
  { href: "/admin/scanners/macys" as const, title: "macys.com", icon: ShoppingBag },
  { href: "/admin/scanners/sephora" as const, title: "sephora.com", icon: Sparkles },
]

export default async function ScannersPage() {
  await requireAdmin("scanners")
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">მაღაზიების სკანერი</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">თითო ბარათი ერთი მაღაზიის სკანერია.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {scanners.map((scanner) => {
          const Icon = scanner.icon
          return (
            <Link
              key={scanner.href}
              href={scanner.href}
              className="flex min-h-48 flex-col justify-between rounded-3xl border border-neutral-200 bg-white p-6 transition hover:border-neutral-950 focus-visible:border-neutral-950 focus-visible:outline-none"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-neutral-100 text-neutral-950">
                <Icon className="size-6" />
              </span>
              <span className="mt-10 text-xl font-semibold tracking-tight">{scanner.title}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
