"use client"

import { Plus } from "lucide-react"
import { useAdminCountry } from "@/components/admin/admin-country"
import { COLOR_SWATCHES, matchingSwatch, swatchName } from "@/lib/products/swatches"
import { cn } from "cn"

export function ColorSwatches({
  hex,
  onPick,
}: {
  hex: string
  onPick: (hex: string, name: string | null) => void
}) {
  const { country } = useAdminCountry()
  const language = country?.languageCode ?? "en"
  const pickerValue = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#111111"

  return (
    <div className="flex flex-wrap items-center gap-2">
      {COLOR_SWATCHES.map((swatch) => {
        const selected = swatch.hex.toLowerCase() === hex.trim().toLowerCase()
        const name = swatchName(swatch, language)
        return (
          <button
            key={swatch.hex}
            type="button"
            aria-label={name}
            aria-pressed={selected}
            title={name}
            onClick={() => onPick(swatch.hex, name)}
            className={cn(
              "size-8 rounded-full border border-black/10",
              selected && "ring-2 ring-neutral-950 ring-offset-2",
            )}
            style={{ backgroundColor: swatch.hex }}
          />
        )
      })}
      <label
        className="relative grid size-8 cursor-pointer place-items-center rounded-full border border-dashed border-neutral-400 text-neutral-700 hover:border-neutral-950"
        title="სხვა ფერი"
      >
        <Plus className="size-3.5" />
        <input
          type="color"
          value={pickerValue}
          aria-label="სხვა ფერი"
          onChange={(event) => {
            const next = event.target.value
            const match = matchingSwatch(next)
            onPick(match?.hex ?? next, match ? swatchName(match, language) : null)
          }}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </div>
  )
}
