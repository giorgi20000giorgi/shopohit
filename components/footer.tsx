"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { Container } from "@/components/container"
import { Logo } from "@/components/logo"
import { useI18n } from "@/components/i18n-provider"
import { catalogHref } from "@/lib/catalog"

export function Footer() {
  const { t, categories } = useI18n()
  const quickLinks = [
    { href: "/", label: t.nav.home },
    { href: "/catalog", label: t.catalog.title },
    { href: "/sales", label: t.nav.sales },
    { href: "/about", label: t.nav.about },
    { href: "/blog", label: t.nav.blog },
    { href: "/contact", label: t.nav.contact },
  ]

  return (
    <footer className="mt-auto border-t border-neutral-200 bg-white">
      <Container className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-10 py-14 lg:flex-row lg:items-start">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-neutral-600">{t.footer.blurb}</p>
        </div>
        <div className="flex flex-col items-center text-center">
          <h2 className="text-sm font-semibold text-neutral-950">{t.footer.quick}</h2>
          <ul className="mt-4 flex flex-col items-center space-y-2">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-neutral-600 hover:text-neutral-950">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col items-center text-center">
          <h2 className="text-sm font-semibold text-neutral-950">{t.footer.categories}</h2>
          <ul className="mt-4 flex flex-col items-center space-y-2">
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
        <div className="flex flex-col items-center text-center">
          <h2 className="text-sm font-semibold text-neutral-950">{t.footer.info}</h2>
          <ul className="mt-4 flex flex-col items-center space-y-2">
            <li>
              <Link href="/terms" className="text-sm text-neutral-600 hover:text-neutral-950">
                {t.footer.terms}
              </Link>
            </li>
            <li>
              <Link href="/shipping-returns" className="text-sm text-neutral-600 hover:text-neutral-950">
                {t.footer.shipping}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="text-sm text-neutral-600 hover:text-neutral-950">
                {t.footer.privacy}
              </Link>
            </li>
          </ul>
        </div>
        <div className="flex flex-col items-center text-center">
          <h2 className="text-sm font-semibold text-neutral-950">{t.footer.contact}</h2>
          <a href="mailto:support@shopohit.com" className="mt-4 inline-block text-sm text-neutral-600 hover:text-neutral-950">
            support@shopohit.com
          </a>
          <h3 className="mt-8 text-sm font-semibold text-neutral-950">{t.footer.social}</h3>
          <div className="mt-4 flex items-center justify-center gap-3">
            <SocialLink label={t.footer.facebook} href="https://facebook.com">
              <FacebookLogo />
            </SocialLink>
            <SocialLink label={t.footer.instagram} href="https://instagram.com">
              <InstagramLogo />
            </SocialLink>
            <SocialLink label={t.footer.tiktok} href="https://www.tiktok.com">
              <TikTokLogo />
            </SocialLink>
          </div>
        </div>
      </Container>
      <div className="border-t border-neutral-200">
        <Container className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-neutral-500">
            © 2026 SHOPOHIT.COM. All rights reserved. Delaware, USA (0% Sales Tax).
          </p>
          <PaymentBadges />
        </Container>
      </div>
    </footer>
  )
}

function PaymentBadges() {
  const badges = [
    { label: "Visa", mark: <VisaBadge /> },
    { label: "Mastercard", mark: <MastercardBadge /> },
    { label: "Apple Pay", mark: <ApplePayBadge /> },
    { label: "Google Pay", mark: <GooglePayBadge /> },
    { label: "Stripe 3D Secure", mark: <SecureBadge /> },
  ]
  return (
    <ul className="flex flex-wrap items-center gap-1.5">
      {badges.map((badge) => (
        <li key={badge.label}>
          <span className="block" aria-label={badge.label} title={badge.label}>
            {badge.mark}
          </span>
        </li>
      ))}
    </ul>
  )
}

function VisaBadge() {
  return (
    <svg viewBox="0 0 48 30" className="h-7 w-11" aria-hidden>
      <rect width="48" height="30" rx="4" fill="#1A1F71" />
      <text x="24" y="19.5" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700" fontFamily="Arial, sans-serif">
        VISA
      </text>
    </svg>
  )
}

function MastercardBadge() {
  return (
    <svg viewBox="0 0 48 30" className="h-7 w-11" aria-hidden>
      <rect width="48" height="30" rx="4" fill="#fff" stroke="#e5e5e5" />
      <circle cx="20" cy="15" r="7" fill="#EB001B" />
      <circle cx="28" cy="15" r="7" fill="#F79E1B" />
      <path d="M24 9.4a7 7 0 0 1 0 11.2 7 7 0 0 1 0-11.2z" fill="#FF5F00" />
    </svg>
  )
}

function ApplePayBadge() {
  return (
    <svg viewBox="0 0 58 30" className="h-7 w-[3.4rem]" aria-hidden>
      <rect width="58" height="30" rx="4" fill="#111" />
      <path
        fill="#fff"
        d="M16.2 10.2c.4-.5.7-1.2.6-1.9-.6 0-1.3.4-1.7.9-.4.4-.7 1.1-.6 1.8.7.1 1.3-.3 1.7-.8zm.6 1c-.9-.1-1.7.5-2.2.5s-1.1-.5-1.9-.5c-1 0-1.8.6-2.3 1.4-1 1.7-.3 4.2.7 5.6.5.7 1.1 1.4 1.8 1.4.7 0 1-.5 1.9-.5s1.1.5 1.9.5 1.3-.7 1.8-1.4c.6-.8.8-1.5.8-1.6-.1 0-1.6-.6-1.6-2.4 0-1.5 1.2-2.2 1.3-2.3-.7-1-1.8-1.2-2.2-1.2z"
      />
      <text x="24" y="19" fill="#fff" fontSize="9" fontWeight="600" fontFamily="Arial, sans-serif">
        Pay
      </text>
    </svg>
  )
}

function GooglePayBadge() {
  return (
    <svg viewBox="0 0 58 30" className="h-7 w-[3.4rem]" aria-hidden>
      <rect width="58" height="30" rx="4" fill="#fff" stroke="#e5e5e5" />
      <text x="16" y="19" fontSize="12" fontWeight="700" fontFamily="Arial, sans-serif">
        <tspan fill="#4285F4">G</tspan>
      </text>
      <text x="26" y="19" fill="#3c4043" fontSize="9" fontWeight="600" fontFamily="Arial, sans-serif">
        Pay
      </text>
    </svg>
  )
}

function SecureBadge() {
  return (
    <svg viewBox="0 0 78 30" className="h-7 w-[4.6rem]" aria-hidden>
      <rect width="78" height="30" rx="4" fill="#635BFF" />
      <text x="39" y="18.5" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="700" fontFamily="Arial, sans-serif">
        3D SECURE
      </text>
    </svg>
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
      rel="noopener noreferrer"
      aria-label={label}
      className="block rounded-lg transition duration-200 hover:scale-105"
    >
      {children}
    </a>
  )
}

function FacebookLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-8" aria-hidden>
      <path
        fill="#0866FF"
        d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 2.147 2.147 0 0 0-1.874.754c-.396.468-.595.98-.595 1.942v1.275h3.797l-.52 3.667h-3.277v8.016C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
      />
    </svg>
  )
}

function InstagramLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-8" aria-hidden>
      <defs>
        <radialGradient id="shopohit-instagram" cx="30%" cy="115%" r="150%">
          <stop offset="0%" stopColor="#FFD600" />
          <stop offset="18%" stopColor="#FF7A00" />
          <stop offset="42%" stopColor="#FF0069" />
          <stop offset="70%" stopColor="#D300C5" />
          <stop offset="100%" stopColor="#7638FA" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill="url(#shopohit-instagram)" />
      <rect x="5.7" y="5.7" width="12.6" height="12.6" rx="3.5" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="16.65" cy="7.4" r="0.95" fill="#fff" />
    </svg>
  )
}

const tiktokNote =
  "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"

function TikTokLogo() {
  return (
    <svg viewBox="-1 -0.6 26.2 25.2" className="size-8" aria-hidden>
      <path d={tiktokNote} fill="#25F4EE" transform="translate(-0.85 0.6)" />
      <path d={tiktokNote} fill="#FE2C55" transform="translate(0.85 -0.5)" />
      <path d={tiktokNote} fill="#111" />
    </svg>
  )
}
