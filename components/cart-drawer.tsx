"use client"

import Image from "next/image"
import Link from "next/link"
import { Minus, Plus, Trash } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useI18n } from "@/components/i18n-provider"
import { formatPrice } from "@/lib/catalog"
import { useCart } from "@/lib/cart"
import { useState } from "react"

export function CartDrawer() {
  const { items, open, setOpen, subtotal, updateQty, removeItem } = useCart()
  const { t, products } = useI18n()
  const [notice, setNotice] = useState(false)
  const count = items.reduce((sum, item) => sum + item.qty, 0)

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setNotice(false)
      }}
    >
      <SheetContent className="w-full gap-0 p-0 data-[side=right]:sm:max-w-[420px]">
        <SheetHeader className="border-b border-neutral-200 pr-12">
          <SheetTitle>{t.cart.title}</SheetTitle>
          <SheetDescription>
            {items.length === 0 ? t.cart.empty : t.cart.count(count)}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {items.length === 0 ? (
            <div className="grid min-h-48 place-items-center text-center">
              <div>
                <p className="text-sm text-neutral-600">{t.cart.emptyHint}</p>
                <Button className="mt-4" onClick={() => setOpen(false)} render={<Link href="/catalog" />}>
                  {t.cart.viewCatalog}
                </Button>
              </div>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => {
                const product = products.find((entry) => entry.slug === item.productSlug)
                const variant = product?.variants.find((entry) => entry.id === item.variantId)
                const option = variant?.options.find((entry) => entry.id === item.optionId)
                const name = product?.name ?? item.name
                const color = item.color && variant ? variant.color : item.color
                const optionLabel = item.optionLabel && option ? option.label : item.optionLabel
                return (
                <li key={item.lineId} className="flex gap-3">
                  <Link
                    href={`/product/${item.productSlug}`}
                    className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-[#f3f4f6]"
                    onClick={() => setOpen(false)}
                  >
                    <Image src={item.image} alt="" fill unoptimized={item.image.startsWith("https://")} sizes="80px" className="object-contain" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-neutral-500">{item.brand}</p>
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="line-clamp-2 text-sm font-medium"
                      onClick={() => setOpen(false)}
                    >
                      {name}
                    </Link>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {color}
                      {optionLabel ? ` · ${optionLabel}` : ""}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-neutral-200">
                        <button
                          type="button"
                          className="grid size-7 place-items-center"
                          aria-label={t.product.decrease}
                          onClick={() => updateQty(item.lineId, item.qty - 1)}
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm">{item.qty}</span>
                        <button
                          type="button"
                          className="grid size-7 place-items-center"
                          aria-label={t.product.increase}
                          onClick={() => updateQty(item.lineId, item.qty + 1)}
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{formatPrice(item.price * item.qty)}</span>
                        <button
                          type="button"
                          aria-label={t.cart.remove}
                          className="text-neutral-400 hover:text-neutral-950"
                          onClick={() => removeItem(item.lineId)}
                        >
                          <Trash className="size-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
                )
              })}
            </ul>
          )}
        </div>
        {items.length > 0 && (
          <SheetFooter className="border-t border-neutral-200">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-neutral-600">{t.cart.total}</span>
              <span className="text-base font-semibold">{formatPrice(subtotal)}</span>
            </div>
            <Button className="h-11 w-full" onClick={() => setNotice(true)}>
              {t.cart.checkout}
            </Button>
            {notice && (
              <p className="text-center text-xs leading-5 text-neutral-500">{t.cart.notice}</p>
            )}
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}
