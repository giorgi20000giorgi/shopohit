"use client"

import { useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AdminMobileNav, type AdminNavLink } from "@/components/admin/admin-mobile-nav"
import { CountrySwitcher } from "@/components/country-switcher"
import { Logo } from "@/components/logo"
import { buttonVariants } from "@/components/ui/button"
import { logoutAdmin } from "@/lib/admin/actions"
import { selectAdminCountry } from "@/lib/countries/actions"
import type { Country } from "@/lib/countries/types"

export function AdminHeader({
  countries,
  activeCode,
  links,
}: {
  countries: Country[]
  activeCode: string | null
  links: AdminNavLink[]
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const scanners = links.find((link) => link.id === "scanners")

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo href="/admin" />
          <div className="flex items-center gap-2">
            {scanners && (
              <Link
                href={scanners.href}
                className={buttonVariants({ variant: "outline", className: "hidden h-10 px-3 md:inline-flex" })}
              >
                სკანერები
              </Link>
            )}
            {activeCode && (
              <CountrySwitcher
                countries={countries}
                activeCode={activeCode}
                ariaLabel="სამუშაო ქვეყანა"
                getLabel={(country) => country.name}
                getHint={(country) =>
                  country.visible
                    ? `${country.currencySymbol} ${country.currencyCode}`
                    : `${country.currencySymbol} ${country.currencyCode} · დამალული`
                }
                onSelect={(code) => {
                  startTransition(async () => {
                    await selectAdminCountry(code)
                    router.refresh()
                  })
                }}
              />
            )}
            <form action={logoutAdmin}>
              <button type="submit" className={buttonVariants({ variant: "outline", className: "h-10 px-3" })}>
                გასვლა
              </button>
            </form>
          </div>
        </div>
      </header>
      <AdminMobileNav links={links} />
    </>
  )
}
