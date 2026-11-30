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
import { formatPrice } from "@/lib/catalog"
import { useCart } from "@/lib/cart"
import { useState } from "react"

export function CartDrawer() {
  const { items, open, setOpen, subtotal, updateQty, removeItem } = useCart()
  const [notice, setNotice] = useState(false)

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
          <SheetTitle>კალათა</SheetTitle>
          <SheetDescription>
            {items.length === 0 ? "კალათა ცარიელია" : `${items.reduce((sum, item) => sum + item.qty, 0)} ნივთი`}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {items.length === 0 ? (
            <div className="grid min-h-48 place-items-center text-center">
              <div>
                <p className="text-sm text-neutral-600">ჯერ არაფერი დაგიმატებიათ.</p>
                <Button className="mt-4" onClick={() => setOpen(false)} render={<Link href="/catalog" />}>
                  კატალოგის ნახვა
                </Button>
              </div>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.lineId} className="flex gap-3">
                  <Link
                    href={`/product/${item.productSlug}`}
                    className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-[#f3f4f6]"
                    onClick={() => setOpen(false)}
                  >
                    <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-neutral-500">{item.brand}</p>
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="line-clamp-2 text-sm font-medium"
                      onClick={() => setOpen(false)}
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {item.color}
                      {item.optionLabel ? ` · ${item.optionLabel}` : ""}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-neutral-200">
                        <button
                          type="button"
                          className="grid size-7 place-items-center"
                          aria-label="შემცირება"
                          onClick={() => updateQty(item.lineId, item.qty - 1)}
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm">{item.qty}</span>
                        <button
                          type="button"
                          className="grid size-7 place-items-center"
                          aria-label="გაზრდა"
                          onClick={() => updateQty(item.lineId, item.qty + 1)}
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{formatPrice(item.price * item.qty)}</span>
                        <button
                          type="button"
                          aria-label="წაშლა"
                          className="text-neutral-400 hover:text-neutral-950"
                          onClick={() => removeItem(item.lineId)}
                        >
                          <Trash className="size-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {items.length > 0 && (
          <SheetFooter className="border-t border-neutral-200">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-neutral-600">ჯამი</span>
              <span className="text-base font-semibold">{formatPrice(subtotal)}</span>
            </div>
            <Button className="h-11 w-full" onClick={() => setNotice(true)}>
              შეკვეთის გაფორმება
            </Button>
            {notice && (
              <p className="text-center text-xs leading-5 text-neutral-500">
                ონლაინ გადახდა ამ ჩონჩხში ჯერ არ ირთვება. კალათა შენახულია.
              </p>
            )}
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}
