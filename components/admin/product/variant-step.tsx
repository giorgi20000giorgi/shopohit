"use client"

import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ColorSwatches } from "@/components/admin/product/color-swatches"
import { PhotoGrid } from "@/components/admin/product/photos"
import { Card, Field, controlClass } from "@/components/admin/product/ui"
import type { ColorState, SimpleState, TechState } from "@/components/admin/product/state"
import { withPhotos } from "@/components/admin/product/state"
import { isSized, sizeHeading, type VariantKind } from "@/lib/products/catalog"
import { cn } from "cn"

export function VariantStep({
  kind,
  categoryName,
  subcategoryName,
  colors,
  tech,
  simples,
  urls,
  onColors,
  onTech,
  onSimples,
  onAddColor,
  onAddSimple,
  onAddPhotos,
  onRemovePhoto,
}: {
  kind: VariantKind | null
  categoryName: string
  subcategoryName: string
  colors: ColorState[]
  tech: TechState
  simples: SimpleState[]
  urls: Record<string, string>
  onColors: (colors: ColorState[]) => void
  onTech: (tech: TechState) => void
  onSimples: (simples: SimpleState[]) => void
  onAddColor: () => void
  onAddSimple: () => void
  onAddPhotos: (files: File[], room: number) => string[]
  onRemovePhoto: (id: string) => void
}) {
  const title = !kind
    ? "დეტალები"
    : kind === "tech"
      ? "ტექნიკური მახასიათებლები"
      : isSized(kind)
        ? "ფერი, ფოტოები და ზომები"
        : "ფერი ან მოცულობა"

  return (
    <Card step={3} title={title}>
      {!kind || !categoryName || !subcategoryName ? (
        <p className="text-sm text-neutral-500">ჯერ აირჩიე კატეგორია და ქვეკატეგორია.</p>
      ) : (
        <div className="grid gap-4">
          <p className="text-xs text-neutral-500">
            {categoryName} · {subcategoryName}
          </p>
          {isSized(kind)
            ? colors.map((color) => (
                <ColorCard
                  key={color.id}
                  kind={kind}
                  color={color}
                  urls={urls}
                  onChange={(next) => onColors(colors.map((item) => (item.id === color.id ? next : item)))}
                  onRemove={() => {
                    color.photoIds.forEach(onRemovePhoto)
                    onColors(colors.filter((item) => item.id !== color.id))
                  }}
                  onAddPhotos={onAddPhotos}
                  onRemovePhoto={onRemovePhoto}
                />
              ))
            : null}
          {kind && isSized(kind) ? (
            <Button type="button" variant="outline" className="h-10 px-3" onClick={onAddColor}>
              <Plus />
              ფერის დამატება
            </Button>
          ) : null}
          {kind === "tech" ? (
            <TechCard
              tech={tech}
              urls={urls}
              onChange={onTech}
              onAddPhotos={onAddPhotos}
              onRemovePhoto={onRemovePhoto}
            />
          ) : null}
          {kind === "simple"
            ? simples.map((item) => (
                <SimpleCard
                  key={item.id}
                  item={item}
                  urls={urls}
                  canRemove={simples.length > 1}
                  onChange={(next) => onSimples(simples.map((entry) => (entry.id === item.id ? next : entry)))}
                  onRemove={() => {
                    item.photoIds.forEach(onRemovePhoto)
                    onSimples(simples.filter((entry) => entry.id !== item.id))
                  }}
                  onAddPhotos={onAddPhotos}
                  onRemovePhoto={onRemovePhoto}
                />
              ))
            : null}
          {kind === "simple" ? (
            <Button type="button" variant="outline" className="h-10 px-3" onClick={onAddSimple}>
              <Plus />
              კიდევ ერთი ვარიანტი
            </Button>
          ) : null}
        </div>
      )}
    </Card>
  )
}

function ColorCard({
  kind,
  color,
  urls,
  onChange,
  onRemove,
  onAddPhotos,
  onRemovePhoto,
}: {
  kind: VariantKind
  color: ColorState
  urls: Record<string, string>
  onChange: (color: ColorState) => void
  onRemove: () => void
  onAddPhotos: (files: File[], room: number) => string[]
  onRemovePhoto: (id: string) => void
}) {
  const selected = color.sizes.filter((size) => size.selected)

  function addCustom() {
    const label = color.customSize.trim()
    if (!label) return
    const existing = color.sizes.find((size) => size.label.toLowerCase() === label.toLowerCase())
    onChange({
      ...color,
      customSize: "",
      sizes: existing
        ? color.sizes.map((size) => (size.label === existing.label ? { ...size, selected: true } : size))
        : [...color.sizes, { label, qty: 1, selected: true }],
    })
  }

  return (
    <article className="grid gap-4 rounded-2xl border border-neutral-200 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">ფერი</p>
          <div className="mt-2">
            <ColorSwatches
              hex={color.hex}
              onPick={(hex, name) => onChange({ ...color, hex, name: name ?? color.name })}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label="ფერის წაშლა"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:text-neutral-950"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <Field label="ფერის სახელი">
        <Input
          value={color.name}
          onChange={(event) => onChange({ ...color, name: event.target.value })}
          placeholder="შავი"
          className={controlClass}
        />
      </Field>
      <PhotoGrid
        ids={color.photoIds}
        mainId={color.mainPhotoId}
        urls={urls}
        alt={color.name || "ფერი"}
        onAdd={(files) => {
          const incoming = onAddPhotos(files, 6 - color.photoIds.length)
          if (!incoming.length) return
          onChange({ ...color, ...withPhotos(color.photoIds, incoming, color.mainPhotoId) })
        }}
        onRemove={(id) => {
          const photoIds = color.photoIds.filter((photoId) => photoId !== id)
          onRemovePhoto(id)
          onChange({
            ...color,
            photoIds,
            mainPhotoId: color.mainPhotoId === id ? (photoIds[0] ?? "") : color.mainPhotoId,
          })
        }}
        onMain={(id) => onChange({ ...color, mainPhotoId: id })}
      />
      <div>
        <p className="text-sm font-medium">{sizeHeading(kind)}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {color.sizes.map((size) => (
            <button
              key={size.label}
              type="button"
              aria-pressed={size.selected}
              onClick={() =>
                onChange({
                  ...color,
                  sizes: color.sizes.map((item) =>
                    item.label === size.label ? { ...item, selected: !item.selected } : item,
                  ),
                })
              }
              className={cn(
                "min-h-9 rounded-full border px-3 text-sm",
                size.selected ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200",
              )}
            >
              {size.label}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Input
            value={color.customSize}
            onChange={(event) => onChange({ ...color, customSize: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                addCustom()
              }
            }}
            placeholder="სხვა ზომა"
            className={cn(controlClass, "max-w-40")}
          />
          <Button type="button" variant="outline" className="h-10 px-3" onClick={addCustom}>
            დამატება
          </Button>
        </div>
        {selected.length > 0 ? (
          <ul className="mt-3 grid gap-2">
            {selected.map((size) => (
              <li key={size.label} className="flex items-center justify-between gap-3 text-sm">
                <span>{size.label}</span>
                <label className="flex items-center gap-2 text-neutral-500">
                  მარაგი
                  <Input
                    type="number"
                    min={0}
                    max={999}
                    value={size.qty}
                    onChange={(event) =>
                      onChange({
                        ...color,
                        sizes: color.sizes.map((item) =>
                          item.label === size.label ? { ...item, qty: Number(event.target.value) } : item,
                        ),
                      })
                    }
                    className="h-9 w-20 px-2"
                  />
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-neutral-500">მონიშნე ზომა. მარაგი სტანდარტულად 1-ია.</p>
        )}
      </div>
    </article>
  )
}

function TechCard({
  tech,
  urls,
  onChange,
  onAddPhotos,
  onRemovePhoto,
}: {
  tech: TechState
  urls: Record<string, string>
  onChange: (tech: TechState) => void
  onAddPhotos: (files: File[], room: number) => string[]
  onRemovePhoto: (id: string) => void
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="პროცესორი / მოდელი">
          <Input
            value={tech.model}
            onChange={(event) => onChange({ ...tech, model: event.target.value })}
            placeholder="Apple M3"
            className={controlClass}
          />
        </Field>
        <Field label="მდგომარეობა">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["new", "ახალი"],
                ["open-box", "Open Box"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={tech.condition === value}
                onClick={() => onChange({ ...tech, condition: value })}
                className={cn(
                  "h-10 rounded-lg border text-sm",
                  tech.condition === value
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="RAM" hint="არასავალდებულო">
          <Input
            value={tech.ram}
            onChange={(event) => onChange({ ...tech, ram: event.target.value })}
            placeholder="16 GB"
            className={controlClass}
          />
        </Field>
        <Field label="მეხსიერება" hint="არასავალდებულო">
          <Input
            value={tech.storage}
            onChange={(event) => onChange({ ...tech, storage: event.target.value })}
            placeholder="512 GB"
            className={controlClass}
          />
        </Field>
      </div>
      <div>
        <p className="text-sm font-medium">ფერი</p>
        <div className="mt-2">
          <ColorSwatches
            hex={tech.colorHex}
            onPick={(hex, name) => onChange({ ...tech, colorHex: hex, colorName: name ?? tech.colorName })}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
        <Field label="ფერის სახელი">
          <Input
            value={tech.colorName}
            onChange={(event) => onChange({ ...tech, colorName: event.target.value })}
            placeholder="ვერცხლისფერი"
            className={controlClass}
          />
        </Field>
        <Field label="მარაგი">
          <Input
            type="number"
            min={1}
            max={999}
            value={tech.qty}
            onChange={(event) => onChange({ ...tech, qty: Number(event.target.value) })}
            className={controlClass}
          />
        </Field>
      </div>
      <PhotoGrid
        ids={tech.photoIds}
        mainId={tech.mainPhotoId}
        urls={urls}
        alt={tech.colorName || "ტექნიკა"}
        onAdd={(files) => {
          const incoming = onAddPhotos(files, 6 - tech.photoIds.length)
          if (!incoming.length) return
          onChange({ ...tech, ...withPhotos(tech.photoIds, incoming, tech.mainPhotoId) })
        }}
        onRemove={(id) => {
          const photoIds = tech.photoIds.filter((photoId) => photoId !== id)
          onRemovePhoto(id)
          onChange({
            ...tech,
            photoIds,
            mainPhotoId: tech.mainPhotoId === id ? (photoIds[0] ?? "") : tech.mainPhotoId,
          })
        }}
        onMain={(id) => onChange({ ...tech, mainPhotoId: id })}
      />
    </div>
  )
}

function SimpleCard({
  item,
  urls,
  canRemove,
  onChange,
  onRemove,
  onAddPhotos,
  onRemovePhoto,
}: {
  item: SimpleState
  urls: Record<string, string>
  canRemove: boolean
  onChange: (item: SimpleState) => void
  onRemove: () => void
  onAddPhotos: (files: File[], room: number) => string[]
  onRemovePhoto: (id: string) => void
}) {
  return (
    <article className="grid gap-4 rounded-2xl border border-neutral-200 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">ფერი</p>
          <div className="mt-2">
            <ColorSwatches
              hex={item.colorHex}
              onPick={(hex, name) => onChange({ ...item, colorHex: hex, colorName: name ?? item.colorName })}
            />
          </div>
        </div>
        {canRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label="ვარიანტის წაშლა"
            className="flex size-10 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500"
          >
            <Trash2 className="size-4" />
          </button>
        ) : null}
      </div>
      <Field label="ფერის სახელი">
        <Input
          value={item.colorName}
          onChange={(event) => onChange({ ...item, colorName: event.target.value })}
          placeholder="შავი"
          className={controlClass}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="მოცულობა ან ზომა" hint="მაგ. 100 მლ ან 44mm. ფერი ან ეს ველი სავალდებულოა.">
          <Input
            value={item.volume}
            onChange={(event) => onChange({ ...item, volume: event.target.value })}
            placeholder="100 მლ"
            className={controlClass}
          />
        </Field>
        <Field label="მარაგი">
          <Input
            type="number"
            min={1}
            max={999}
            value={item.qty}
            onChange={(event) => onChange({ ...item, qty: Number(event.target.value) })}
            className={controlClass}
          />
        </Field>
      </div>
      <PhotoGrid
        ids={item.photoIds}
        mainId={item.mainPhotoId}
        urls={urls}
        alt={item.colorName || item.volume || "ვარიანტი"}
        onAdd={(files) => {
          const incoming = onAddPhotos(files, 6 - item.photoIds.length)
          if (!incoming.length) return
          onChange({ ...item, ...withPhotos(item.photoIds, incoming, item.mainPhotoId) })
        }}
        onRemove={(id) => {
          const photoIds = item.photoIds.filter((photoId) => photoId !== id)
          onRemovePhoto(id)
          onChange({
            ...item,
            photoIds,
            mainPhotoId: item.mainPhotoId === id ? (photoIds[0] ?? "") : item.mainPhotoId,
          })
        }}
        onMain={(id) => onChange({ ...item, mainPhotoId: id })}
      />
    </article>
  )
}
