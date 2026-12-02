import type { Metadata } from "next"
import { Geist, Geist_Mono, Noto_Sans, Noto_Sans_Georgian } from "next/font/google"
import { LocaleShell } from "@/components/locale-shell"
import { PUBLIC_LANG_COOKIE } from "@/lib/countries/types"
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

const notoCyrillic = Noto_Sans({
  variable: "--font-cyrillic",
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
})

export const metadata: Metadata = {
  metadataBase: new URL("https://shopohit.com"),
  title: {
    default: "SHOPOHIT.COM",
    template: "%s · SHOPOHIT.COM",
  },
  description: "ორიგინალი ბრენდები ამერიკიდან. ფეხსაცმელი, ტანსაცმელი, ტექნიკა და პრემიუმ აქსესუარები.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${notoSans.variable} ${notoCyrillic.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-white text-neutral-950">
        <script
          dangerouslySetInnerHTML={{
            __html:
              `try{var m=document.cookie.match(/(?:^|; )${PUBLIC_LANG_COOKIE}=([a-z]{2,8})/);if(m)document.documentElement.lang=m[1]}catch(e){}`,
          }}
        />
        <CartProvider>
          <LocaleShell>{children}</LocaleShell>
        </CartProvider>
      </body>
    </html>
  )
}
