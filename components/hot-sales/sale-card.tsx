"use client"

import { useRouter } from "next/navigation"
import { money } from "@/lib/hot-sales/pricing"
import { usePublicPrice } from "@/components/price"
import { useCart } from "@/lib/cart"

export type HotSaleCardData = {
  id: string
  name: string
  size: string
  price: number
  photo: string
  sold: boolean
  expiresAt: string | null
}

export function HotSaleCard({
  item,
  now,
  className = "",
}: {
  item: HotSaleCardData
  now: number
  className?: string
}) {
  const router = useRouter()
  const { addItem, items, setOpen } = useCart()
  const { format, local } = usePublicPrice()
  const expired = !item.expiresAt || Date.parse(item.expiresAt) <= now
  const remaining = item.expiresAt ? Math.max(0, Date.parse(item.expiresAt) - now) : 0
  const sold = item.sold
  const closed = sold || expired

  return (
    <article className={`flex flex-col rounded-3xl border border-neutral-200 bg-white p-3 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.photo}
        alt=""
        className={`h-40 w-full rounded-2xl object-cover ${expired ? "opacity-75 grayscale" : ""}`}
      />
      <h3 className="mt-3 line-clamp-2 text-sm font-semibold">{item.name}</h3>
      {item.size ? <p className="mt-1 text-sm text-neutral-500">{item.size}</p> : null}
      <p className="mt-2 text-base font-semibold">{local ? format(item.price) : money(item.price)}</p>
      {expired ? (
        <p className="mt-2 inline-flex w-fit rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">
          ჰოტ სეილები დასრულებულია
        </p>
      ) : (
        <p className="mt-2 font-mono text-sm font-semibold tracking-tight">{clock(remaining)}</p>
      )}
      <p className="mt-2 text-xs font-medium text-neutral-600">{sold ? "გაყიდულია (SOLD)" : "მხოლოდ 1 ცალია"}</p>
      {closed ? (
        <button type="button" disabled className="mt-3 h-10 rounded-xl bg-neutral-950 text-sm font-medium text-white opacity-50">
          {sold ? "გაყიდულია (SOLD)" : "დასრულებულია"}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            const lineId = `hot:${item.id}`
            if (!items.some((entry) => entry.lineId === lineId)) {
              addItem({
                lineId,
                productSlug: item.id,
                variantId: "",
                optionId: "",
                name: item.name,
                brand: "",
                image: item.photo,
                color: "",
                optionLabel: item.size,
                price: item.price,
                hotSaleItemId: item.id,
              })
            }
            setOpen(false)
            router.push("/checkout")
          }}
          className="mt-3 h-10 rounded-xl bg-neutral-950 text-sm font-medium text-white"
        >
          ყიდვა
        </button>
      )}
    </article>
  )
}

function clock(ms: number) {
  const total = Math.floor(ms / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":")
}
