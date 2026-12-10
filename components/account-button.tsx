"use client"

import Link from "next/link"
import { User } from "lucide-react"
import { useSession } from "next-auth/react"
import { buttonVariants } from "@/components/ui/button"
import { useI18n } from "@/components/i18n-provider"

export function AccountButton() {
  const { data, status } = useSession()
  const { t } = useI18n()
  const signedIn = status === "authenticated" && !data?.blocked ? data?.user : null
  const name = signedIn?.name || signedIn?.email || ""
  const image = signedIn?.image || ""
  return (
    <Link
      href="/account"
      aria-label={signedIn ? t.nav.account : t.account.signInTitle}
      className={buttonVariants({ variant: "ghost", size: "icon" })}
    >
      {signedIn ? <AccountMark name={name} image={image} /> : <User />}
    </Link>
  )
}

function AccountMark({ name, image }: { name: string; image: string }) {
  if (image.startsWith("https://")) {
    return (
      // OAuth avatar hosts are not on the image optimizer allowlist.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" referrerPolicy="no-referrer" className="size-6 rounded-full object-cover" />
    )
  }
  const letter = name.trim().charAt(0).toUpperCase()
  if (!letter) return <User />
  return (
    <span className="grid size-6 place-items-center rounded-full bg-neutral-950 text-[11px] font-semibold text-white">
      {letter}
    </span>
  )
}
