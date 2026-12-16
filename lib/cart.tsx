"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { CartItem } from "@/lib/types"

type NewCartItem = Omit<CartItem, "qty">

type CartContextValue = {
  items: CartItem[]
  count: number
  subtotal: number
  open: boolean
  setOpen: (open: boolean) => void
  addItem: (item: NewCartItem, qty?: number) => void
  updateQty: (lineId: string, qty: number) => void
  removeItem: (lineId: string) => void
  removeProducts: (productSlugs: string[]) => void
  setPrices: (prices: { productSlug: string; price: number }[]) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)
const storageKey = "shopohit-cart"

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, max) : ""
}

function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const items: CartItem[] = []
    for (const row of parsed.slice(0, 30)) {
      if (!row || typeof row !== "object") continue
      const item = row as Partial<CartItem>
      const lineId = text(item.lineId, 160)
      const productSlug = text(item.productSlug, 80)
      const name = text(item.name, 200)
      const image = text(item.image, 500)
      const price = typeof item.price === "number" ? item.price : Number.NaN
      const qty = typeof item.qty === "number" ? Math.round(item.qty) : Number.NaN
      if (!lineId || !productSlug || !name || !Number.isFinite(price) || price < 0 || price > 100000) continue
      if (!Number.isInteger(qty) || qty < 1) continue
      if (image && !image.startsWith("/") && !image.startsWith("https://")) continue
      if (items.some((entry) => entry.lineId === lineId)) continue
      items.push({
        lineId,
        productSlug,
        variantId: text(item.variantId, 80),
        optionId: text(item.optionId, 80),
        name,
        brand: text(item.brand, 80),
        image,
        color: text(item.color, 80),
        optionLabel: text(item.optionLabel, 80),
        price,
        qty: item.hotSaleItemId ? 1 : Math.min(qty, 20),
        hotSaleItemId: text(item.hotSaleItemId, 80) || undefined,
      })
    }
    return items
  } catch {
    return []
  }
}

function writeCart(items: CartItem[]) {
  try {
    if (items.length === 0) localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, JSON.stringify(items))
  } catch {
    // The cart still works for this visit when storage is blocked.
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[] | null>(null)
  const [open, setOpen] = useState(false)
  const list = items ?? []

  useEffect(() => {
    setItems((current) => current ?? readCart())
  }, [])

  useEffect(() => {
    if (items === null) return
    writeCart(items)
  }, [items])

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== storageKey) return
      setItems(readCart())
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const value = useMemo<CartContextValue>(() => {
    const count = list.reduce((sum, item) => sum + item.qty, 0)
    const subtotal = list.reduce((sum, item) => sum + item.price * item.qty, 0)
    return {
      items: list,
      count,
      subtotal,
      open,
      setOpen,
      addItem: (item, qty = 1) => {
        setItems((current) => {
          const base = current ?? readCart()
          const existing = base.find((entry) => entry.lineId === item.lineId)
          if (!existing) return [...base, { ...item, qty: item.hotSaleItemId ? 1 : qty }]
          if (item.hotSaleItemId) return base
          return base.map((entry) =>
            entry.lineId === item.lineId ? { ...entry, qty: Math.min(entry.qty + qty, 20) } : entry,
          )
        })
        setOpen(true)
      },
      updateQty: (lineId, qty) => {
        setItems((current) => {
          const base = current ?? readCart()
          return qty <= 0
            ? base.filter((item) => item.lineId !== lineId)
            : base.map((item) =>
                item.lineId === lineId ? { ...item, qty: item.hotSaleItemId ? 1 : Math.min(qty, 20) } : item,
              )
        })
      },
      removeItem: (lineId) => {
        setItems((current) => (current ?? readCart()).filter((item) => item.lineId !== lineId))
      },
      removeProducts: (productSlugs) => {
        const gone = new Set(productSlugs)
        setItems((current) => (current ?? readCart()).filter((item) => !gone.has(item.productSlug)))
      },
      setPrices: (prices) => {
        const next = new Map(prices.map((item) => [item.productSlug, item.price]))
        setItems((current) =>
          (current ?? readCart()).map((item) => {
            const price = next.get(item.productSlug)
            return typeof price === "number" && price > 0 ? { ...item, price } : item
          }),
        )
      },
      clear: () => setItems([]),
    }
  }, [list, open])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error("useCart must be used within CartProvider")
  return context
}
