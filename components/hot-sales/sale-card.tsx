"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { money } from "@/lib/hot-sales/pricing"
import { buyHotSaleItem } from "@/lib/hot-sales/actions"

export type HotSaleCardData = {
  id: string
  name: string
  size: string
  price: number
  photo: string
  sold: boolean
}

export function HotSaleCard({ item, className = "" }: { item: HotSaleCardData; className?: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const sold = item.sold

  return (
    <article className={`flex flex-col rounded-3xl border border-neutral-200 bg-white p-3 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.photo} alt="" className="h-40 w-full rounded-2xl object-cover" />
      <h3 className="mt-3 line-clamp-2 text-sm font-semibold">{item.name}</h3>
      <p className="mt-1 text-sm text-neutral-500">{item.size}</p>
      <p className="mt-2 text-base font-semibold">{money(item.price)}</p>
      <p className="mt-2 text-xs font-medium text-neutral-600">{sold ? "გაყიდულია (SOLD)" : "მხოლოდ 1 ცალია"}</p>
      <button
        type="button"
        disabled={sold || pending}
        onClick={() => {
          setPending(true)
          void buyHotSaleItem(item.id).then(() => {
            router.refresh()
            setPending(false)
          })
        }}
        className="mt-3 h-10 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50"
      >
        ყიდვა
      </button>
    </article>
  )
}
