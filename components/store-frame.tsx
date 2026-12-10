"use client"

import { usePathname } from "next/navigation"
import { SessionProvider } from "next-auth/react"
import type { ReactNode } from "react"
import { CartDrawer } from "@/components/cart-drawer"
import { Footer } from "@/components/footer"
import { Header, HeaderFallback } from "@/components/header"
import { DetectCountry } from "@/components/public/detect-country"
import { PersistCountry } from "@/components/public/persist-country"

export function StoreFrame({
  children,
  needsDetect,
  persistCode,
}: {
  children: ReactNode
  needsDetect: boolean
  persistCode: string | null
}) {
  const pathname = usePathname()
  if (pathname.startsWith("/admin")) return children

  if (needsDetect) {
    return (
      <>
        <HeaderFallback />
        <main className="flex-1">
          <DetectCountry />
        </main>
      </>
    )
  }

  return (
    <SessionProvider refetchOnWindowFocus={false}>
      {persistCode ? <PersistCountry code={persistCode} /> : null}
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
    </SessionProvider>
  )
}
