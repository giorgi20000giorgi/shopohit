"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Check, Save, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAdminCountry } from "@/components/admin/admin-country"
import { BasicsStep } from "@/components/admin/product/basics-step"
import { CategoryStep } from "@/components/admin/product/category-step"
import { PreviewCard } from "@/components/admin/product/preview-card"
import { VariantStep } from "@/components/admin/product/variant-step"
import {
  BLANK_SIMPLE,
  BLANK_TECH,
  blankColor,
  type ColorState,
  type SimpleState,
  type TechState,
} from "@/components/admin/product/state"
import { seedEditor } from "@/components/admin/product/seed"
import { saveProduct } from "@/lib/products/actions"
import { isSized, resolveKind, sizePreset, type VariantKind } from "@/lib/products/catalog"
import { parsePayload } from "@/lib/products/schema"
import type { CatalogCategory, StoredProduct } from "@/lib/products/types"

const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"])

function makeSlug(name: string, taken: string[], prefix: "c" | "s") {
  const ascii = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
  let base = ascii && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ascii) ? ascii : `${prefix}-${Math.random().toString(36).slice(2, 8)}`
  let slug = base
  let n = 2
  while (taken.includes(slug)) slug = `${base}-${n++}`
  return slug
}

export function ProductEditor({
  catalog,
  brands,
  product,
}: {
  catalog: CatalogCategory[]
  brands: string[]
  product?: StoredProduct
}) {
  const router = useRouter()
  const { country } = useAdminCountry()
  const initial = useRef(product ? seedEditor(product) : null).current
  const [addedCategories, setAddedCategories] = useState<CatalogCategory[]>([])
  const [addedSubs, setAddedSubs] = useState<{ categorySlug: string; slug: string; name: string }[]>([])
  const [categorySlug, setCategorySlug] = useState(initial?.categorySlug ?? "")
  const [subcategorySlug, setSubcategorySlug] = useState(initial?.subcategorySlug ?? "")
  const [name, setName] = useState(initial?.name ?? "")
  const [brand, setBrand] = useState(initial?.brand ?? "")
  const [source, setSource] = useState(initial?.source ?? "")
  const [price, setPrice] = useState(initial?.price ?? "")
  const [compare, setCompare] = useState(initial?.compare ?? "")
  const [weight, setWeight] = useState(initial?.weight ?? "")
  const [delivery, setDelivery] = useState<"" | "48h" | "7d">(initial?.delivery ?? "")
  const [descriptions, setDescriptions] = useState<Record<string, string>>(initial?.descriptions ?? {})
  const [colors, setColors] = useState<ColorState[]>(initial?.colors ?? [])
  const [tech, setTech] = useState<TechState>(initial?.tech ?? { ...BLANK_TECH, photoIds: [] })
  const [simples, setSimples] = useState<SimpleState[]>(initial?.simples ?? [{ ...BLANK_SIMPLE, photoIds: [] }])
  const [photos, setPhotos] = useState<Record<string, string>>(initial?.photos ?? {})
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [savedName, setSavedName] = useState<string | null>(null)
  const files = useRef(new Map<string, File>())
  const kept = useRef(new Map(Object.entries(initial?.kept ?? {})))
  const seq = useRef(initial?.seq ?? 0)
  const prevKind = useRef<VariantKind | null | undefined>(undefined)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const savedRef = useRef<HTMLDivElement>(null)

  const categories = useMemo(() => {
    const list = catalog.map((item) => ({ ...item, subcategories: [...item.subcategories] }))
    for (const extra of addedCategories) {
      if (!list.some((item) => item.slug === extra.slug)) {
        list.push({ ...extra, subcategories: [...extra.subcategories] })
      }
    }
    for (const sub of addedSubs) {
      const category = list.find((item) => item.slug === sub.categorySlug)
      if (category && !category.subcategories.some((item) => item.slug === sub.slug)) {
        category.subcategories.push({ slug: sub.slug, name: sub.name })
      }
    }
    return list
  }, [catalog, addedCategories, addedSubs])

  const category = categories.find((item) => item.slug === categorySlug) ?? null
  const subcategory = category?.subcategories.find((item) => item.slug === subcategorySlug) ?? null
  const kind = category && subcategory ? resolveKind(category.slug, subcategory.slug) : null
  const language = country?.languageCode ?? "en"

  function nid(prefix: "p" | "c" | "s") {
    seq.current += 1
    return `${prefix}-${seq.current}`
  }

  function releaseAll(current: Record<string, string>) {
    for (const url of Object.values(current)) {
      if (url.startsWith("blob:")) URL.revokeObjectURL(url)
    }
    files.current.clear()
    kept.current.clear()
    return {}
  }

  useEffect(() => {
    if (subcategorySlug || !category) return
    const first = category.subcategories[0]
    if (first) setSubcategorySlug(first.slug)
  }, [category, subcategorySlug])

  useEffect(() => {
    if (prevKind.current === kind) return
    const previous = prevKind.current
    prevKind.current = kind
    if (previous === undefined) return
    setColors(kind && isSized(kind) ? [blankColor(nid("c"), sizePreset(kind))] : [])
    setTech({ ...BLANK_TECH, photoIds: [] })
    setSimples([{ ...BLANK_SIMPLE, photoIds: [] }])
    setPhotos(releaseAll)
  }, [kind])

  useEffect(() => {
    if (formError) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [formError])

  useEffect(() => {
    if (savedName) savedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [savedName])

  function addPhotos(list: File[], room: number) {
    if (room <= 0) {
      setFormError("თითო ბლოკზე მაქსიმუმ 6 ფოტოა")
      return []
    }
    const accepted: { id: string; url: string }[] = []
    let message: string | null = null
    for (const file of list) {
      if (accepted.length >= room) break
      if (!ACCEPTED.has(file.type)) {
        message = "ფოტო უნდა იყოს JPG, PNG, WEBP ან GIF"
        continue
      }
      if (file.size > 3 * 1024 * 1024) {
        message = "თითო ფოტო უნდა იყოს 3 მბ-მდე"
        continue
      }
      const id = nid("p")
      accepted.push({ id, url: URL.createObjectURL(file) })
      files.current.set(id, file)
    }
    if (message) setFormError(message)
    else if (accepted.length) setFormError(null)
    if (accepted.length) {
      setPhotos((current) => {
        const next = { ...current }
        for (const photo of accepted) next[photo.id] = photo.url
        return next
      })
    }
    return accepted.map((photo) => photo.id)
  }

  function removePhoto(id: string) {
    files.current.delete(id)
    kept.current.delete(id)
    setPhotos((current) => {
      const url = current[id]
      if (!url) return current
      if (url.startsWith("blob:")) URL.revokeObjectURL(url)
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  function resetForm() {
    prevKind.current = null
    setCategorySlug("")
    setSubcategorySlug("")
    setAddedCategories([])
    setAddedSubs([])
    setName("")
    setBrand("")
    setSource("")
    setPrice("")
    setCompare("")
    setWeight("")
    setDelivery("")
    setDescriptions({})
    setColors([])
    setTech({ ...BLANK_TECH, photoIds: [] })
    setSimples([{ ...BLANK_SIMPLE, photoIds: [] }])
    setPhotos(releaseAll)
    setFormError(null)
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSavedName(null)
    const parsed = parsePayload({
      categorySlug,
      categoryName: category?.name ?? "",
      subcategorySlug,
      subcategoryName: subcategory?.name ?? "",
      name,
      brand,
      source,
      priceUsd: price,
      compareAtUsd: compare,
      weightKg: weight,
      delivery,
      descriptions,
      colors:
        kind && isSized(kind)
          ? colors.map((color) => ({
              id: color.id,
              name: color.name,
              hex: color.hex,
              photoIds: color.photoIds,
              mainPhotoId: color.mainPhotoId,
              sizes: color.sizes.filter((size) => size.selected).map((size) => ({
                label: size.label,
                qty: size.qty,
                ...(size.sku ? { sku: size.sku } : {}),
              })),
            }))
          : [],
      tech: kind === "tech" ? tech : null,
      simples: kind === "simple" ? simples : [],
    })
    if (!parsed.ok) {
      setFormError(parsed.error)
      return
    }

    const ids = [
      ...parsed.payload.colors.flatMap((color) => color.photoIds),
      ...(parsed.payload.tech?.photoIds ?? []),
      ...parsed.payload.simples.flatMap((item) => item.photoIds),
    ]
    let total = 0
    const body = new FormData()
    const keptPayload: Record<string, string> = {}
    body.set("payload", JSON.stringify(parsed.payload))
    if (product) body.set("id", product.id)
    for (const id of ids) {
      const file = files.current.get(id)
      const existing = kept.current.get(id)
      if (file) {
        total += file.size
        body.append(`photo:${id}`, file)
      } else if (existing) {
        keptPayload[id] = existing
      } else {
        setFormError("ფოტო ვერ მოიძებნა. თავიდან ატვირთე.")
        return
      }
    }
    body.set("kept", JSON.stringify(keptPayload))
    if (total > 18 * 1024 * 1024) {
      setFormError("ფოტოები ჯამში 18 მბ-ს აღემატება")
      return
    }

    setPending(true)
    const result = await saveProduct(body)
    setPending(false)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    const saved = parsed.payload.name
    if (!product) resetForm()
    setSavedName(saved)
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="mt-6">
      {savedName ? (
        <div
          ref={savedRef}
          role="status"
          className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
        >
          <p className="flex items-center gap-2">
            <Check className="size-4 shrink-0" />
            პროდუქტი „{savedName}“ შენახულია.
          </p>
          <button type="button" onClick={() => setSavedName(null)} aria-label="დახურვა" className="text-emerald-800">
            <X className="size-4" />
          </button>
        </div>
      ) : null}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-4">
          <CategoryStep
            categories={categories}
            categorySlug={categorySlug}
            subcategorySlug={subcategorySlug}
            onCategory={(slug) => {
              if (slug === categorySlug) return
              setCategorySlug(slug)
              const next = categories.find((item) => item.slug === slug)
              setSubcategorySlug(next?.subcategories[0]?.slug ?? "")
            }}
            onSubcategory={setSubcategorySlug}
            onAddCategory={(value) => {
              const clean = value.trim()
              if (!clean || clean.length > 80) return "შეიყვანე კატეგორიის სახელი"
              if (categories.some((item) => item.name.toLowerCase() === clean.toLowerCase())) {
                return "ასეთი კატეგორია უკვე არის"
              }
              const slug = makeSlug(clean, categories.map((item) => item.slug), "c")
              setAddedCategories((current) => [...current, { slug, name: clean, custom: true, subcategories: [] }])
              setCategorySlug(slug)
              setSubcategorySlug("")
              return null
            }}
            onAddSubcategory={(value) => {
              const clean = value.trim()
              if (!category) return "ჯერ აირჩიე კატეგორია"
              if (!clean || clean.length > 80) return "შეიყვანე ქვეკატეგორიის სახელი"
              if (category.subcategories.some((item) => item.name.toLowerCase() === clean.toLowerCase())) {
                return "ასეთი ქვეკატეგორია უკვე არის"
              }
              const slug = makeSlug(clean, category.subcategories.map((item) => item.slug), "s")
              setAddedSubs((current) => [...current, { categorySlug: category.slug, slug, name: clean }])
              setSubcategorySlug(slug)
              return null
            }}
          />
          <BasicsStep
            country={country}
            brands={brands}
            name={name}
            brand={brand}
            source={source}
            sourceUrl={product?.sourceUrl}
            cost={initial?.cost ?? null}
            price={price}
            compare={compare}
            weight={weight}
            delivery={delivery}
            description={descriptions[language] ?? ""}
            onName={setName}
            onBrand={setBrand}
            onSource={setSource}
            onPrice={setPrice}
            onCompare={setCompare}
            onWeight={setWeight}
            onDelivery={setDelivery}
            onDescription={(value) => setDescriptions((current) => ({ ...current, [language]: value }))}
          />
          <VariantStep
            kind={kind}
            categoryName={category?.name ?? ""}
            subcategoryName={subcategory?.name ?? ""}
            colors={colors}
            tech={tech}
            simples={simples}
            urls={photos}
            onColors={setColors}
            onTech={setTech}
            onSimples={setSimples}
            onAddColor={() => {
              if (!kind || !isSized(kind) || colors.length >= 8) return
              setColors((current) => [...current, blankColor(nid("c"), sizePreset(kind))])
            }}
            onAddSimple={() => {
              if (simples.length >= 8) return
              setSimples((current) => [...current, { ...BLANK_SIMPLE, id: nid("s"), photoIds: [] }])
            }}
            onAddPhotos={addPhotos}
            onRemovePhoto={removePhoto}
          />
        </div>
        <aside className="grid gap-4 lg:sticky lg:top-20">
          <PreviewCard
            country={country}
            kind={kind}
            name={name}
            brand={brand}
            price={price}
            compare={compare}
            delivery={delivery}
            colors={colors}
            tech={tech}
            simples={simples}
            urls={photos}
          />
          {formError ? (
            <p ref={errorRef} role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </p>
          ) : null}
          <Button type="submit" disabled={pending} className="h-11 w-full">
            <Save />
            {pending ? "ინახება..." : product ? "ცვლილების შენახვა" : "პროდუქტის შენახვა"}
          </Button>
        </aside>
      </div>
    </form>
  )
}
