import type { ComponentProps } from "react"
import Link from "next/link"
import { cn } from "cn"

export function Logo({
  className,
  inverted = false,
  href = "/",
}: {
  className?: string
  inverted?: boolean
  href?: ComponentProps<typeof Link>["href"]
}) {
  return (
    <Link
      href={href}
      className={cn(
        "font-display text-[1.15rem] leading-none font-semibold tracking-[-0.045em] whitespace-nowrap",
        inverted ? "text-white" : "text-neutral-950",
        className,
      )}
    >
      SHOPOHIT
      <span className={inverted ? "text-white/55" : "text-neutral-400"}>.COM</span>
    </Link>
  )
}
