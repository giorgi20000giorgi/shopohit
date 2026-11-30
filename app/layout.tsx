import type { Metadata } from "next"
import { Suspense } from "react"
import { Geist, Geist_Mono, Noto_Sans_Georgian } from "next/font/google"
import { CartDrawer } from "@/components/cart-drawer"
import { Footer } from "@/components/footer"
import { Header, HeaderFallback } from "@/components/header"
import { CartProvider } from "@/lib/cart"
import "./globals.css"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

const notoSans = Noto_Sans_Georgian({
  variable: "--font-noto",
  subsets: ["georgian", "latin"],
  weight: ["400", "500", "600", "700"],
})

export const metadata: Metadata = {
  title: {
    default: "ONESTORE.COM",
    template: "%s · ONESTORE.COM",
  },
  description: "ორიგინალი ბრენდები ამერიკიდან. ფეხსაცმელი, ტანსაცმელი, ტექნიკა და პრემიუმ აქსესუარები.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ka"
      className={`${geistSans.variable} ${geistMono.variable} ${notoSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white text-neutral-950">
        <CartProvider>
          <Suspense fallback={<HeaderFallback />}>
            <Header />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  )
}
