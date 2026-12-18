import { spawn } from "node:child_process"
import path from "node:path"
import { customerUnitPrice, type PriceRules } from "@/lib/products/price-adjust"
import { readStoredProducts, replaceProduct } from "@/lib/products/store"
import { internalStoreName } from "@/lib/products/stores"
import type { StoredProduct } from "@/lib/products/types"

const FRESH_MS = 2 * 60 * 60 * 1000
const LIVE_SOURCE = /^(?:sephora:0644:|macys:74:|bjs:(?:0015|0354|de):|costco:246:)/
const CHECKOUT_LIVE_CHECK = false

type CheckedItem = {
  id: string
  inStock: boolean
  storePrice: number
  source: string
  options: { colorName: string; qty: number }[]
}

type CheckPayload = { ok: boolean; items: CheckedItem[] }

export type StockQuote = { productId: string; price: number }

const inflight = new Map<string, Promise<CheckPayload>>()
let scanQueue: Promise<void> = Promise.resolve()

function fresh(product: StoredProduct) {
  const stamp = Date.parse(product.lastCheckedAt || "")
  return Number.isFinite(stamp) && Date.now() - stamp < FRESH_MS
}

function liveProduct(product: StoredProduct | undefined): product is StoredProduct {
  return Boolean(product && LIVE_SOURCE.test(product.source) && product.sourceUrl)
}

function applyItem(product: StoredProduct, item: CheckedItem, now: string): StoredProduct {
  const previous = product.storePrice
  const nextPrice = item.storePrice > 0 ? item.storePrice : previous
  let next: StoredProduct = {
    ...product,
    source: item.source || product.source,
    store: internalStoreName(item.source) || product.store,
    storePrice: typeof nextPrice === "number" ? nextPrice : product.storePrice,
    costUsd: typeof nextPrice === "number" ? nextPrice : product.costUsd,
    lastCheckedAt: now,
    checkedAt: now,
  }
  if (typeof nextPrice === "number" && (typeof previous !== "number" || product.sellingPrice === previous)) {
    next = { ...next, sellingPrice: nextPrice, priceUsd: nextPrice }
  }
  const named = item.options.filter((entry) => entry.colorName)
  let options = product.options
  if (!item.inStock) options = product.options.map((option) => ({ ...option, qty: 0 }))
  else if (named.length > 0) {
    options = product.options.map((option) => ({
      ...option,
      qty: named.some((entry) => entry.colorName === option.colorName && entry.qty > 0) ? 1 : 0,
    }))
  } else {
    options = product.options.map((option) => ({ ...option, qty: Math.max(1, option.qty) }))
  }
  const stocked = item.inStock && options.some((option) => option.qty > 0)
  return { ...next, inStock: stocked, options: stocked ? options : options.map((option) => ({ ...option, qty: 0 })) }
}

function runCheck(ids: string[]) {
  const key = ids.slice().sort().join(",")
  const existing = inflight.get(key)
  if (existing) return existing
  const run = new Promise<CheckPayload>((resolve) => {
    const child = spawn(process.execPath, [path.join(process.cwd(), "scripts", "checkout-check.mjs")], {
      cwd: process.cwd(),
      env: { ...process.env, CHECKOUT_IDS: JSON.stringify(ids), CHECKOUT_LIVE_CHECK: CHECKOUT_LIVE_CHECK ? "1" : "0" },
      windowsHide: true,
    })
    let out = ""
    const timer = setTimeout(() => {
      child.kill()
      resolve({ ok: false, items: [] })
    }, 70_000)
    child.stdout.on("data", (chunk) => {
      out += String(chunk)
    })
    child.on("exit", () => {
      clearTimeout(timer)
      const line = out
        .trim()
        .split(/\n/)
        .reverse()
        .find((row) => row.includes("\"items\"")) || ""
      try {
        const parsed = JSON.parse(line) as CheckPayload
        resolve(parsed?.ok === true && Array.isArray(parsed.items) ? parsed : { ok: false, items: [] })
      } catch {
        resolve({ ok: false, items: [] })
      }
    })
    child.on("error", () => {
      clearTimeout(timer)
      resolve({ ok: false, items: [] })
    })
  }).finally(() => {
    inflight.delete(key)
  })
  inflight.set(key, run)
  return run
}

function oneAtATime<T>(work: () => Promise<T>) {
  const run = scanQueue.then(work, work)
  scanQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function stockedFor(product: StoredProduct, line: { color: string; optionLabel: string }) {
  if (product.inStock === false) return false
  const option = product.options.find(
    (entry) => entry.colorName === line.color || entry.colorName === line.optionLabel || entry.volume === line.optionLabel,
  )
  if (option) return option.qty > 0
  return product.options.some((entry) => entry.qty > 0)
}

export function verifyCheckoutStock(
  lines: { productId: string; color: string; optionLabel: string; hotSaleItemId?: string }[],
  rules: PriceRules,
) {
  return oneAtATime(async () => {
    const storeLines = lines.filter((line) => !line.hotSaleItemId)
    let products = await readStoredProducts()
    const byId = () => new Map(products.map((product) => [product.id, product]))
    if (storeLines.some((line) => {
      const product = byId().get(line.productId)
      return Boolean(product && LIVE_SOURCE.test(product.source) && !product.sourceUrl)
    })) {
      return { ok: false as const, error: "verify" as const }
    }
    const stale = [
      ...new Set(
        storeLines
          .map((line) => byId().get(line.productId))
          .filter(liveProduct)
          .filter((product) => !fresh(product))
          .map((product) => product.id),
      ),
    ]
    if (CHECKOUT_LIVE_CHECK && stale.length > 0) {
      const checked = await runCheck(stale)
      if (!checked.ok || stale.some((id) => !checked.items.some((item) => item.id === id))) {
        return { ok: false as const, error: "verify" as const }
      }
      const now = new Date().toISOString()
      const written = new Map<string, StoredProduct>()
      for (const item of checked.items) {
        const product = byId().get(item.id)
        if (!product) continue
        const next = applyItem(product, item, now)
        written.set(next.id, next)
        await replaceProduct(next)
      }
      products = products.map((product) => written.get(product.id) ?? product)
    }
    const removedIds: string[] = []
    const prices: StockQuote[] = []
    const latest = new Map(products.map((product) => [product.id, product]))
    for (const line of storeLines) {
      const product = latest.get(line.productId)
      if (!liveProduct(product)) continue
      if (CHECKOUT_LIVE_CHECK && !fresh(product)) return { ok: false as const, error: "verify" as const }
      if (!stockedFor(product, line)) {
        removedIds.push(product.id)
        continue
      }
      prices.push({ productId: product.id, price: customerUnitPrice(product, rules).price })
    }
    return { ok: true as const, removedIds: [...new Set(removedIds)], prices }
  })
}
