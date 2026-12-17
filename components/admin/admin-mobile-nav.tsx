"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { House, Menu, ScanLine } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { adminCards, type AdminCardId } from "@/lib/admin/cards"
import { cn } from "cn"

export type AdminNavLink = {
  id: AdminCardId
  href: (typeof adminCards)[number]["href"]
  title: string
}

function isCurrent(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin"
  return pathname === href || pathname.startsWith(`${href}/`)
}

function mobileTitle(link: AdminNavLink) {
  return link.id === "scanners" ? "სკანერები" : link.title
}

export function AdminMobileNav({ links = [] }: { links?: AdminNavLink[] }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const scanners = links.find((link) => link.id === "scanners")
  const drawerLinks = [
    ...(scanners ? [scanners] : []),
    ...links.filter((link) => link.id !== "scanners"),
  ]

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <>
      <nav
        aria-label="ადმინის მენიუ"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className={cn("mx-auto grid h-14 max-w-6xl", scanners ? "grid-cols-3" : "grid-cols-2")}>
          <BarLink href="/admin" label="მთავარი" active={isCurrent(pathname, "/admin")}>
            <House />
          </BarLink>
          {scanners && (
            <BarLink href={scanners.href} label="სკანერები" active={isCurrent(pathname, scanners.href)}>
              <ScanLine />
            </BarLink>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-neutral-500"
          >
            <Menu />
            მენიუ
          </button>
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[88vw] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>მენიუ</SheetTitle>
          </SheetHeader>
          <nav aria-label="ადმინის სექციები" className="flex flex-col gap-1 px-4 pb-8">
            <DrawerLink href="/admin" pathname={pathname} onNavigate={() => setOpen(false)}>
              მთავარი
            </DrawerLink>
            {drawerLinks.map((link) => (
              <DrawerLink
                key={link.href}
                href={link.href}
                pathname={pathname}
                onNavigate={() => setOpen(false)}
              >
                {mobileTitle(link)}
              </DrawerLink>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  )
}

function BarLink({
  href,
  label,
  active,
  children,
}: {
  href: "/admin" | AdminNavLink["href"]
  label: string
  active: boolean
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-1 text-[11px] font-medium",
        active ? "text-neutral-950" : "text-neutral-500",
      )}
    >
      {children}
      {label}
    </Link>
  )
}

function DrawerLink({
  href,
  pathname,
  onNavigate,
  children,
}: {
  href: "/admin" | AdminNavLink["href"]
  pathname: string
  onNavigate: () => void
  children: ReactNode
}) {
  const active = isCurrent(pathname, href)
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "rounded-lg px-2 py-2.5 text-sm font-medium",
        active ? "bg-neutral-100 text-neutral-950" : "text-neutral-800",
      )}
    >
      {children}
    </Link>
  )
}
