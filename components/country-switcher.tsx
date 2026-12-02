"use client"

import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "cn"
import type { Country } from "@/lib/countries/types"

export function CountrySwitcher({
  countries,
  activeCode,
  ariaLabel,
  onSelect,
  getLabel,
  getHint,
}: {
  countries: Country[]
  activeCode: string
  ariaLabel: string
  onSelect: (code: string) => void
  getLabel: (country: Country) => string
  getHint?: (country: Country) => string | null
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const active = countries.find((country) => country.code === activeCode) ?? countries[0]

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

  if (!active) return null

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={`${ariaLabel}: ${getLabel(active)}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 max-w-[70vw] items-center gap-2 rounded-full border border-neutral-200 bg-white pr-2.5 pl-1.5 text-sm font-medium text-neutral-950 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-neutral-950/15 focus-visible:outline-none"
      >
        <CodeBadge code={active.code} />
        <span className="truncate">{getLabel(active)}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-neutral-400 transition", open && "rotate-180")} />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute right-0 z-50 mt-2 max-h-80 w-[min(18rem,calc(100vw-2rem))] overflow-auto rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-lg"
        >
          {countries.map((country) => {
            const selected = country.code === active.code
            const hint = getHint?.(country)
            return (
              <li key={country.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setOpen(false)
                    if (!selected) onSelect(country.code)
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left",
                    selected ? "bg-neutral-100" : "hover:bg-neutral-50",
                  )}
                >
                  <CodeBadge code={country.code} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-neutral-950">{getLabel(country)}</span>
                    {hint && <span className="block truncate text-xs text-neutral-500">{hint}</span>}
                  </span>
                  {selected && <Check className="size-4 shrink-0 text-neutral-950" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function CodeBadge({ code }: { code: string }) {
  return (
    <span className="grid h-7 min-w-9 place-items-center rounded-lg bg-neutral-950 px-1.5 text-[11px] font-semibold tracking-wide text-white">
      {code}
    </span>
  )
}
