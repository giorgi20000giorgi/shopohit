"use client"

import { Input } from "@/components/ui/input"

export function ScanChoices<T extends string>({
  groups,
  value,
  url,
  disabled,
  onChange,
  onUrl,
}: {
  groups: readonly { id: T; label: string }[]
  value: T
  url: string
  disabled: boolean
  onChange: (value: T) => void
  onUrl: (value: string) => void
}) {
  return (
    <>
      <div className="grid gap-2">
        <p className="text-sm text-neutral-700">კატეგორია</p>
        <div className="flex flex-wrap gap-2">
          {groups.map((group) => {
            const selected = value === group.id
            return (
              <button
                key={group.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                className={
                  selected
                    ? "h-9 rounded-full bg-neutral-950 px-3 text-sm text-white disabled:opacity-50"
                    : "h-9 rounded-full border border-neutral-300 bg-white px-3 text-sm text-neutral-800 disabled:opacity-50"
                }
                onClick={() => onChange(group.id)}
              >
                {group.label}
              </button>
            )
          })}
        </div>
      </div>
      <label className="grid gap-2 text-sm text-neutral-700">
        პროდუქტის ლინკი (არასავალდებულო)
        <Input
          value={url}
          inputMode="url"
          placeholder="https://"
          disabled={disabled}
          maxLength={2000}
          className="h-11"
          onChange={(event) => onUrl(event.target.value.slice(0, 2000))}
        />
      </label>
    </>
  )
}
