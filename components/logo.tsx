import Link from "next/link"
import { cn } from "cn"

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "font-display text-[1.15rem] leading-none font-semibold tracking-[-0.045em] whitespace-nowrap",
        inverted ? "text-white" : "text-neutral-950",
        className,
      )}
    >
      ONESTORE
      <span className={inverted ? "text-white/55" : "text-neutral-400"}>.COM</span>
    </Link>
  )
}
