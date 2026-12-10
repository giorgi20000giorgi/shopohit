"use client"

import { createContext, useContext, useMemo, useState, type ReactNode } from "react"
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
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [open, setOpen] = useState(false)

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((sum, item) => sum + item.qty, 0)
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0)
    return {
      items,
      count,
      subtotal,
      open,
      setOpen,
      addItem: (item, qty = 1) => {
        setItems((current) => {
          const existing = current.find((entry) => entry.lineId === item.lineId)
          if (!existing) return [...current, { ...item, qty }]
          return current.map((entry) =>
            entry.lineId === item.lineId ? { ...entry, qty: entry.qty + qty } : entry,
          )
        })
        setOpen(true)
      },
      updateQty: (lineId, qty) => {
        setItems((current) =>
          qty <= 0
            ? current.filter((item) => item.lineId !== lineId)
            : current.map((item) => (item.lineId === lineId ? { ...item, qty } : item)),
        )
      },
      removeItem: (lineId) => {
        setItems((current) => current.filter((item) => item.lineId !== lineId))
      },
      clear: () => setItems([]),
    }
  }, [items, open])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error("useCart must be used within CartProvider")
  return context
}
