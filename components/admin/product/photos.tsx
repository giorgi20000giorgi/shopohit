"use client"

import { ImagePlus, Star, X } from "lucide-react"
import { cn } from "cn"

export function PhotoGrid({
  ids,
  mainId,
  urls,
  alt,
  onAdd,
  onRemove,
  onMain,
}: {
  ids: string[]
  mainId: string
  urls: Record<string, string>
  alt: string
  onAdd: (files: File[]) => void
  onRemove: (id: string) => void
  onMain: (id: string) => void
}) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {ids.map((id) => {
        const main = id === mainId
        return (
          <div key={id} className="relative aspect-square overflow-hidden rounded-xl bg-neutral-100">
            {urls[id] ? <img src={urls[id]} alt={alt} className="size-full object-cover" /> : null}
            <button
              type="button"
              onClick={() => onMain(id)}
              aria-pressed={main}
              aria-label="მთავარ ფოტოდ მონიშვნა"
              className={cn(
                "absolute top-1 left-1 flex size-7 items-center justify-center rounded-full bg-white/90",
                main ? "text-neutral-950" : "text-neutral-400",
              )}
            >
              <Star className={cn("size-3.5", main && "fill-current")} />
            </button>
            <button
              type="button"
              onClick={() => onRemove(id)}
              aria-label="ფოტოს წაშლა"
              className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-white/90 text-neutral-700"
            >
              <X className="size-3.5" />
            </button>
            {main ? (
              <span className="absolute bottom-1 left-1 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-medium">
                მთავარი
              </span>
            ) : null}
          </div>
        )
      })}
      {ids.length < 6 ? (
        <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-neutral-300 text-xs text-neutral-500 hover:border-neutral-500">
          <ImagePlus className="size-4" />
          ფოტო
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="sr-only"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              event.target.value = ""
              if (files.length) onAdd(files)
            }}
          />
        </label>
      ) : null}
    </div>
  )
}
