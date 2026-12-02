"use client"

import { useState } from "react"
import {
  Baby,
  Footprints,
  Laptop,
  Plus,
  Shirt,
  ShoppingBag,
  Sparkles,
  Tag,
  Watch,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, controlClass } from "@/components/admin/product/ui"
import type { CatalogCategory } from "@/lib/products/types"
import { cn } from "cn"

const ICONS: Record<string, LucideIcon> = {
  shoes: Footprints,
  clothing: Shirt,
  tech: Laptop,
  bags: ShoppingBag,
  watches: Watch,
  beauty: Sparkles,
  kids: Baby,
}

export function CategoryStep({
  categories,
  categorySlug,
  subcategorySlug,
  onCategory,
  onSubcategory,
  onAddCategory,
  onAddSubcategory,
}: {
  categories: CatalogCategory[]
  categorySlug: string
  subcategorySlug: string
  onCategory: (slug: string) => void
  onSubcategory: (slug: string) => void
  onAddCategory: (name: string) => string | null
  onAddSubcategory: (name: string) => string | null
}) {
  const category = categories.find((item) => item.slug === categorySlug)
  const [addingCategory, setAddingCategory] = useState(false)
  const [addingSub, setAddingSub] = useState(false)
  const [categoryName, setCategoryName] = useState("")
  const [subName, setSubName] = useState("")
  const [error, setError] = useState<string | null>(null)

  function commitCategory() {
    const message = onAddCategory(categoryName)
    if (message) {
      setError(message)
      return
    }
    setCategoryName("")
    setAddingCategory(false)
    setError(null)
  }

  function commitSub() {
    const message = onAddSubcategory(subName)
    if (message) {
      setError(message)
      return
    }
    setSubName("")
    setAddingSub(false)
    setError(null)
  }

  return (
    <Card step={1} title="კატეგორია">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {categories.map((item) => {
          const Icon = ICONS[item.slug] ?? Tag
          const selected = item.slug === categorySlug
          return (
            <button
              key={item.slug}
              type="button"
              aria-pressed={selected}
              onClick={() => onCategory(item.slug)}
              className={cn(
                "flex min-h-20 flex-col items-start justify-between rounded-2xl border p-3 text-left text-sm font-medium",
                selected
                  ? "border-neutral-950 bg-neutral-950 text-white"
                  : "border-neutral-200 bg-white hover:border-neutral-400",
              )}
            >
              <Icon className="size-4" />
              <span>{item.name}</span>
            </button>
          )
        })}
        {addingCategory ? (
          <div className="col-span-2 flex flex-col justify-between gap-2 rounded-2xl border border-dashed border-neutral-300 p-3 sm:col-span-2">
            <Input
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  commitCategory()
                }
              }}
              placeholder="კატეგორიის სახელი"
              className={controlClass}
              autoFocus
            />
            <div className="flex gap-2">
              <Button type="button" className="h-9 px-3" onClick={commitCategory}>
                დამატება
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 px-3"
                onClick={() => {
                  setAddingCategory(false)
                  setError(null)
                }}
              >
                გაუქმება
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAddingCategory(true)
              setError(null)
            }}
            className="flex min-h-20 flex-col items-start justify-between rounded-2xl border border-dashed border-neutral-300 p-3 text-left text-sm font-medium text-neutral-600 hover:border-neutral-500"
          >
            <Plus className="size-4" />
            <span>ახალი კატეგორია</span>
          </button>
        )}
      </div>

      {category ? (
        <div className="mt-4 border-t border-neutral-100 pt-4">
          <p className="text-sm font-medium">ქვეკატეგორია</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {category.subcategories.map((item) => {
              const selected = item.slug === subcategorySlug
              return (
                <button
                  key={item.slug}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSubcategory(item.slug)}
                  className={cn(
                    "min-h-10 rounded-full border px-3 text-sm",
                    selected
                      ? "border-neutral-950 bg-neutral-950 text-white"
                      : "border-neutral-200 hover:border-neutral-400",
                  )}
                >
                  {item.name}
                </button>
              )
            })}
            {addingSub ? (
              <div className="flex w-full gap-2 sm:w-auto">
                <Input
                  value={subName}
                  onChange={(event) => setSubName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      commitSub()
                    }
                  }}
                  placeholder="ქვეკატეგორიის სახელი"
                  className={cn(controlClass, "sm:w-52")}
                  autoFocus
                />
                <Button type="button" className="h-10 px-3" onClick={commitSub}>
                  დამატება
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAddingSub(true)
                  setError(null)
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-dashed border-neutral-300 px-3 text-sm text-neutral-600 hover:border-neutral-500"
              >
                <Plus className="size-3.5" />
                ქვეკატეგორია
              </button>
            )}
          </div>
        </div>
      ) : null}
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
    </Card>
  )
}
