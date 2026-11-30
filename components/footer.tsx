import type { ReactNode } from "react"
import Link from "next/link"
import { Container } from "@/components/container"
import { Logo } from "@/components/logo"
import { categories } from "@/lib/data"
import { catalogHref } from "@/lib/catalog"

const quickLinks = [
  { href: "/", label: "მთავარი" },
  { href: "/catalog", label: "კატალოგი" },
  { href: "/sales", label: "აქციები" },
  { href: "/about", label: "ჩვენ შესახებ" },
  { href: "/blog", label: "ბლოგი" },
  { href: "/contact", label: "კონტაქტი" },
]

export function Footer() {
  return (
    <footer className="mt-auto border-t border-neutral-200 bg-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-neutral-600">
            ორიგინალი პროდუქცია ამერიკიდან — ფეხსაცმელი, ტანსაცმელი, ტექნიკა და პრემიუმ ბრენდები ერთ სივრცეში.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-neutral-950">სწრაფი ბმულები</h2>
          <ul className="mt-4 space-y-2">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-neutral-600 hover:text-neutral-950">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-neutral-950">კატეგორიები</h2>
          <ul className="mt-4 space-y-2">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={catalogHref({ category: category.slug })}
                  className="text-sm text-neutral-600 hover:text-neutral-950"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-neutral-950">კონტაქტი</h2>
          <ul className="mt-4 space-y-2 text-sm text-neutral-600">
            <li>
              <a href="mailto:hello@onestore.com" className="hover:text-neutral-950">
                hello@onestore.com
              </a>
            </li>
            <li>
              <a href="tel:+995322000000" className="hover:text-neutral-950">
                +995 32 2 00 00 00
              </a>
            </li>
            <li>თბილისი, საქართველო</li>
          </ul>
          <h3 className="mt-6 text-sm font-semibold text-neutral-950">სოციალური ქსელები</h3>
          <div className="mt-3 flex gap-2">
            <SocialLink label="ფეისბუქი" href="https://facebook.com">
              <path d="M14 8h2V5h-2c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.2l.8-3H13V9c0-.6.4-1 1-1Z" />
            </SocialLink>
            <SocialLink label="ინსტაგრამი" href="https://instagram.com">
              <rect x="4" y="4" width="16" height="16" rx="4" />
              <circle cx="12" cy="12" r="3.5" />
              <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
            </SocialLink>
            <SocialLink label="ტიკტოკი" href="https://www.tiktok.com">
              <path d="M14 6c.6 2.2 2 3.6 4 4v2.2c-1.4 0-2.7-.4-4-1.2v5.4a5.4 5.4 0 1 1-5.4-5.4c.3 0 .6 0 .8.1v2.3a3.1 3.1 0 1 0 2.2 3V6H14Z" />
            </SocialLink>
          </div>
        </div>
      </Container>
      <div className="border-t border-neutral-200">
        <Container className="flex flex-col gap-2 py-5 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ONESTORE.COM</p>
          <p>100% ორიგინალი ამერიკიდან</p>
        </Container>
      </div>
    </footer>
  )
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string
  label: string
  children: ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="grid size-9 place-items-center rounded-full bg-[#f4f4f5] text-neutral-800 hover:bg-neutral-200"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7">
        {children}
      </svg>
    </a>
  )
}
