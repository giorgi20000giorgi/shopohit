"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown, ChevronRight, Menu, Search, ShoppingBag } from "lucide-react"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Logo } from "@/components/logo"
import { Container } from "@/components/container"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/components/i18n-provider"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { catalogHref } from "@/lib/catalog"
import { useCart } from "@/lib/cart"
import { cn } from "cn"

function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function HeaderFallback() {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <Container className="flex h-16 items-center">
        <Logo />
      </Container>
    </header>
  )
}

export function Header() {
  const pathname = usePathname()
  const { count, setOpen } = useCart()
  const { t, categories } = useI18n()
  const brands = categories.filter((category) => category.showInBrandMenu)
  const links = [
    { href: "/", label: t.nav.home },
    { href: "/sales", label: t.nav.sales },
    { href: "/about", label: t.nav.about },
    { href: "/blog", label: t.nav.blog },
    { href: "/contact", label: t.nav.contact },
  ]
  const [menu, setMenu] = useState<"categories" | "brands" | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeBrand, setActiveBrand] = useState(brands[0]?.slug ?? "")
  const [mobileSection, setMobileSection] = useState<string | null>(null)

  useEffect(() => {
    setMenu(null)
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const activeCategory = brands.find((category) => category.slug === activeBrand)

  return (
    <header
      className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur"
      onMouseLeave={() => setMenu(null)}
    >
      <Container className="flex h-16 items-center gap-3">
        <Logo />
        <nav className="ml-4 hidden items-center lg:flex">
          <NavLink href="/" pathname={pathname} onMouseEnter={() => setMenu(null)}>
            {t.nav.home}
          </NavLink>
          <MenuButton
            label={t.nav.categories}
            open={menu === "categories"}
            onOpen={() => setMenu("categories")}
          />
          <MenuButton
            label={t.nav.brands}
            open={menu === "brands"}
            onOpen={() => setMenu("brands")}
          />
          {links.slice(1).map((link) => (
            <NavLink
              key={link.href}
              href={link.href}
              pathname={pathname}
              onMouseEnter={() => setMenu(null)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <form action="/catalog" className="ml-auto hidden w-52 lg:block">
          <SearchField />
        </form>
        <LanguageSwitcher className="ml-auto lg:ml-1" />
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={t.nav.cart}
          onClick={() => setOpen(true)}
        >
          <ShoppingBag />
          {count > 0 && (
            <span className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-neutral-950 px-1 text-[10px] leading-4 text-white">
              {count}
            </span>
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={t.nav.menu}
          onClick={() => setMobileOpen(true)}
        >
          <Menu />
        </Button>
      </Container>
      <form action="/catalog" className="border-t border-neutral-100 px-4 py-2 lg:hidden">
        <SearchField />
      </form>

      {menu === "categories" && (
        <div className="absolute inset-x-0 top-full border-t border-neutral-200 bg-white shadow-lg">
          <Container className="grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {categories.map((category) => (
              <div key={category.slug}>
                <Link
                  href={catalogHref({ category: category.slug })}
                  className="text-sm font-semibold text-neutral-950 hover:underline"
                  onClick={() => setMenu(null)}
                >
                  {category.name}
                </Link>
                <ul className="mt-3 space-y-2">
                  {category.subcategories.map((sub) => (
                    <li key={sub.slug}>
                      <Link
                        href={catalogHref({ category: category.slug, sub: sub.slug })}
                        className="text-sm text-neutral-600 hover:text-neutral-950"
                        onClick={() => setMenu(null)}
                      >
                        {sub.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Container>
        </div>
      )}

      {menu === "brands" && (
        <div className="absolute inset-x-0 top-full border-t border-neutral-200 bg-white shadow-lg">
          <Container className="flex min-h-80 py-2">
            <ul className="w-72 shrink-0 border-r border-neutral-200 py-3 pr-2">
              {brands.map((category) => {
                const selected = category.slug === activeBrand
                return (
                  <li key={category.slug}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveBrand(category.slug)}
                      onFocus={() => setActiveBrand(category.slug)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm",
                        selected ? "bg-[#f4f4f5] font-medium text-neutral-950" : "text-neutral-700 hover:bg-[#f7f7f7]",
                      )}
                    >
                      {category.brandMenuLabel ?? category.name}
                      <ChevronRight className="size-4 text-neutral-400" />
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="flex-1 px-8 py-6">
              {activeCategory && (
                <>
                  <p className="text-xs text-neutral-500">{activeCategory.brandMenuLabel ?? activeCategory.name}</p>
                  <ul className="mt-4 grid gap-1 sm:grid-cols-2">
                    {activeCategory.brands.map((brand) => (
                      <li key={brand.slug}>
                        <Link
                          href={catalogHref({ category: activeCategory.slug, brand: brand.slug })}
                          className="block rounded-lg px-3 py-3 text-base font-medium text-neutral-950 hover:bg-[#f4f4f5]"
                          onClick={() => setMenu(null)}
                        >
                          {brand.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </Container>
        </div>
      )}

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[88vw] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{t.nav.menu}</SheetTitle>
          </SheetHeader>
          <nav className="flex flex-col gap-1 px-4 pb-8">
            {links.slice(0, 1).map((link) => (
              <Link key={link.href} href={link.href} className="rounded-lg px-2 py-2.5 text-sm font-medium">
                {link.label}
              </Link>
            ))}
            <Accordion
              label={t.nav.categories}
              open={mobileSection === "categories"}
              onToggle={() => setMobileSection((current) => (current === "categories" ? null : "categories"))}
            >
              {categories.map((category) => (
                <div key={category.slug} className="mb-3">
                  <Link href={catalogHref({ category: category.slug })} className="text-sm font-medium">
                    {category.name}
                  </Link>
                  <ul className="mt-1 space-y-1 pl-3">
                    {category.subcategories.map((sub) => (
                      <li key={sub.slug}>
                        <Link
                          href={catalogHref({ category: category.slug, sub: sub.slug })}
                          className="text-sm text-neutral-600"
                        >
                          {sub.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Accordion>
            <Accordion
              label={t.nav.brands}
              open={mobileSection === "brands"}
              onToggle={() => setMobileSection((current) => (current === "brands" ? null : "brands"))}
            >
              {brands.map((category) => (
                <div key={category.slug} className="mb-3">
                  <p className="text-sm font-medium">{category.brandMenuLabel ?? category.name}</p>
                  <ul className="mt-1 space-y-1 pl-3">
                    {category.brands.map((brand) => (
                      <li key={brand.slug}>
                        <Link
                          href={catalogHref({ category: category.slug, brand: brand.slug })}
                          className="text-sm text-neutral-600"
                        >
                          {brand.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Accordion>
            {links.slice(1).map((link) => (
              <Link key={link.href} href={link.href} className="rounded-lg px-2 py-2.5 text-sm font-medium">
                {link.label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  )
}

function SearchField() {
  const { t } = useI18n()
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-neutral-400" />
      <Input
        name="q"
        type="search"
        placeholder={t.nav.search}
        aria-label={t.nav.search}
        className="h-9 border-transparent bg-[#f4f4f5] pl-8"
      />
    </div>
  )
}

function NavLink({
  href,
  pathname,
  children,
  onMouseEnter,
}: {
  href: string
  pathname: string
  children: ReactNode
  onMouseEnter: () => void
}) {
  return (
    <Link
      href={href}
      onMouseEnter={onMouseEnter}
      className={cn(
        "rounded-lg px-2.5 py-2 text-sm whitespace-nowrap text-neutral-800 hover:bg-[#f4f4f5]",
        isCurrent(pathname, href) && "font-semibold",
      )}
    >
      {children}
    </Link>
  )
}

function MenuButton({ label, open, onOpen }: { label: string; open: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-haspopup="true"
      onMouseEnter={onOpen}
      onFocus={onOpen}
      className={cn(
        "inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm whitespace-nowrap text-neutral-800 hover:bg-[#f4f4f5]",
        open && "bg-[#f4f4f5] font-medium",
      )}
    >
      {label}
      <ChevronDown className={cn("size-3.5 text-neutral-500 transition", open && "rotate-180")} />
    </button>
  )
}

function Accordion({
  label,
  open,
  onToggle,
  children,
}: {
  label: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between rounded-lg px-2 py-2.5 text-sm font-medium"
        aria-expanded={open}
      >
        {label}
        <ChevronDown className={cn("size-4 transition", open && "rotate-180")} />
      </button>
      {open && <div className="px-2 py-1">{children}</div>}
    </div>
  )
}
