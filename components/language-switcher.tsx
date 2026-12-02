"use client"

import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { useI18n } from "@/components/i18n-provider"
import { cn } from "cn"

export function LanguageSwitcher({ className }: { className?: string }) {
  const { countries, countryCode, setCountry, t } = useI18n()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const current = countries.find((country) => country.code === countryCode) ?? countries[0]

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

  if (!current) return null

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={`${t.language}: ${current.languageName}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-9 items-center gap-1 rounded-full pr-1.5 pl-1.5 text-neutral-800 hover:bg-[#f4f4f5] focus-visible:ring-2 focus-visible:ring-neutral-950/15 focus-visible:outline-none"
      >
        <LocaleFlag code={current.code} />
        <ChevronDown className={cn("size-3.5 text-neutral-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t.language}
          className="absolute right-0 z-50 mt-1.5 w-48 rounded-2xl border border-neutral-200/80 bg-white p-1.5 shadow-lg"
        >
          {countries.map((country) => {
            const selected = country.code === current.code
            return (
              <li key={country.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setCountry(country.code)
                    setOpen(false)
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm",
                    selected ? "bg-[#f4f4f5] font-medium text-neutral-950" : "text-neutral-700 hover:bg-[#f7f7f7]",
                  )}
                >
                  <LocaleFlag code={country.code} />
                  <span className="flex-1">{country.languageName}</span>
                  {selected && <Check className="size-4 text-neutral-950" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function LocaleFlag({ code }: { code: string }) {
  return (
    <span className="block h-[18px] w-[27px] overflow-hidden rounded-[4px] ring-1 ring-black/10 ring-inset">
      {code === "US" ? <FlagUS /> : code === "GE" ? <FlagGE /> : code === "UA" ? <FlagUA /> : <CodeMark code={code} />}
    </span>
  )
}

function CodeMark({ code }: { code: string }) {
  return (
    <span className="grid h-full w-full place-items-center bg-neutral-950 text-[8px] font-semibold text-white">
      {code}
    </span>
  )
}

function FlagUS() {
  const stripe = 18 / 13
  const cantonH = stripe * 7
  const stars = []
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 4; col++) {
      stars.push({ x: 1.35 + col * 2.15, y: 1.15 + row * 1.72 })
    }
  }
  return (
    <svg viewBox="0 0 27 18" className="h-full w-full" aria-hidden>
      {Array.from({ length: 13 }, (_, index) => (
        <rect
          key={index}
          y={index * stripe}
          width="27"
          height={stripe + 0.08}
          fill={index % 2 === 0 ? "#B22234" : "#fff"}
        />
      ))}
      <rect width="10.6" height={cantonH} fill="#3C3B6E" />
      {stars.map((star) => (
        <circle key={`${star.x}-${star.y}`} cx={star.x} cy={star.y} r="0.48" fill="#fff" />
      ))}
    </svg>
  )
}

function FlagGE() {
  return (
    <svg viewBox="0 0 30 20" className="h-full w-full" aria-hidden>
      <rect width="30" height="20" fill="#fff" />
      <rect x="13" width="4" height="20" fill="#FF0000" />
      <rect y="8" width="30" height="4" fill="#FF0000" />
      <Bolnur cx={6.5} cy={4} />
      <Bolnur cx={23.5} cy={4} />
      <Bolnur cx={6.5} cy={16} />
      <Bolnur cx={23.5} cy={16} />
    </svg>
  )
}

function Bolnur({ cx, cy }: { cx: number; cy: number }) {
  const t = 1.15
  const h = 2.15
  const ht = t / 2
  return (
    <path
      fill="#FF0000"
      d={`M${cx - ht} ${cy - h}h${t}v${h - ht}h${h - ht}v${t}h-${h - ht}v${h - ht}h-${t}v-${h - ht}h-${h - ht}v-${t}h${h - ht}z`}
    />
  )
}

function FlagUA() {
  return (
    <svg viewBox="0 0 3 2" className="h-full w-full" aria-hidden>
      <rect width="3" height="1" fill="#005BBB" />
      <rect y="1" width="3" height="1" fill="#FFD500" />
    </svg>
  )
}
