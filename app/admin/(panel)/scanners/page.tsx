import type { Metadata } from "next"
import Link from "next/link"
import { headers } from "next/headers"
import { Package, ShoppingBag, Sparkles, Warehouse } from "lucide-react"
import { AdminBack } from "@/components/admin/admin-back"
import { BrightDataCard } from "@/components/admin/bright-data-card"
import { requireAdmin } from "@/lib/admin/guard"
import { readBrightDataStatus } from "@/lib/scanners/bright-data"

export const metadata: Metadata = {
  title: "მაღაზიების სკანერი",
}

const scanners = [
  { href: "/admin/scanners/sephora" as const, title: "sephora.com", icon: Sparkles },
  { href: "/admin/scanners/macys" as const, title: "macys.com", icon: ShoppingBag },
  { href: "/admin/scanners/bjs" as const, title: "bjs.com", icon: Warehouse },
  { href: "/admin/scanners/costco" as const, title: "costco.com", icon: Package },
]

function localHost(value: string) {
  const host = value.split(":")[0]?.toLowerCase() ?? ""
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]"
}

export default async function ScannersPage() {
  await requireAdmin("scanners")
  const status = await readBrightDataStatus()
  const host = (await headers()).get("host") ?? ""
  const canSave = process.env.NODE_ENV !== "production" && localHost(host)
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <AdminBack />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">მაღაზიების სკანერი</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
          ოთხი მაღაზია Delaware-ის პიკაპზე. სკანერი Bright Data-ს ბრაუზერს იყენებს.
        </p>
      </div>
      <BrightDataCard initial={status} canSave={canSave} />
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
