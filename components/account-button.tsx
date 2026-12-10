"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { User } from "lucide-react"
import { signOut, useSession } from "next-auth/react"
import { buttonVariants } from "@/components/ui/button"
import { useI18n } from "@/components/i18n-provider"

export function AccountButton() {
  const { data, status } = useSession()
  const { t } = useI18n()
  const signedIn = status === "authenticated" && !data?.blocked ? data?.user : null
  if (!signedIn) {
    return (
      <Link
        href="/account"
        aria-label={t.account.signInTitle}
        className={buttonVariants({ variant: "ghost", size: "icon" })}
      >
        <User />
      </Link>
    )
  }
  return <AccountMenu name={signedIn.name || ""} email={signedIn.email || ""} image={signedIn.image || ""} />
}

function AccountMenu({ name, email, image }: { name: string; email: string; image: string }) {
  const { t } = useI18n()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const title = name && name !== email ? name : name || email
  const subtitle = email && email !== title ? email : ""

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("pointerdown", onPointer)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("pointerdown", onPointer)
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  async function leave() {
    setPending(true)
    try {
      await signOut({ callbackUrl: "/" })
    } catch {
      setPending(false)
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={t.nav.account}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={buttonVariants({ variant: "ghost", size: "icon" })}
      >
        <AccountMark name={title} image={image} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={t.nav.account}
          className="absolute right-0 z-50 mt-1.5 w-64 rounded-2xl border border-neutral-200/80 bg-white p-1.5 shadow-lg"
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium text-neutral-950">{title}</p>
            {subtitle && <p className="truncate text-xs text-neutral-500">{subtitle}</p>}
          </div>
          <Link
            role="menuitem"
            href="/account"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-2.5 py-2 text-sm text-neutral-800 hover:bg-[#f4f4f5]"
          >
            {t.account.profileOrders}
          </Link>
          <div className="my-1 border-t border-neutral-200" />
          <button
            type="button"
            role="menuitem"
            disabled={pending}
            onClick={() => void leave()}
            className="block w-full rounded-xl px-2.5 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            {t.account.signOut}
          </button>
        </div>
      )}
    </div>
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
