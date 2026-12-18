import { activeShelf } from "@/lib/products/sale-window"

export type PriceMode = "usd" | "percent"

export type PriceRule = {
  mode: PriceMode
  amount: number
}

export type PriceRules = Record<string, PriceRule>

export type PriceRuleDraft = {
  categorySlug: string
  subcategorySlug: string
  mode: PriceMode
  amount: number
}

export function priceRuleKey(categorySlug: string, subcategorySlug: string) {
  return `${categorySlug}/${subcategorySlug}`
}

export function isAllowedAmount(mode: PriceMode, amount: number) {
  if (!Number.isFinite(amount)) return false
  if (mode === "percent") return amount > -100 && amount <= 100_000
  return Math.abs(amount) <= 1_000_000
}

const STRIPE_RATE = 0.045
const STRIPE_FIXED = 0.3

function roundRule(amount: number) {
  return Math.round(amount * 10000) / 10000
}

function roundCents(value: number) {
  return Math.round(value * 100) / 100
}

function positive(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null
}

export function priceFromProfit(cost: number, profit: number) {
  if (!(cost > 0) || !Number.isFinite(cost) || !Number.isFinite(profit)) return null
  const exact = (cost + profit + STRIPE_FIXED) / (1 - STRIPE_RATE)
  const price = Math.ceil(exact - 1e-6)
  return price > 0 && Number.isFinite(price) ? price : null
}

export function stripeCharge(amount: number) {
  if (!(amount > 0) || !Number.isFinite(amount)) return 0
  return roundCents(amount * STRIPE_RATE + STRIPE_FIXED)
}

function profitOf(cost: number, rule: PriceRule) {
  return rule.mode === "percent" ? cost * (rule.amount / 100) : rule.amount
}

function ruleFor(rules: PriceRules, category: string, subcategory: string) {
  return rules[priceRuleKey(category, subcategory)] ?? rules[category]
}

type ShelfProduct = {
  categorySlug: string
  subcategorySlug: string
  priceUsd: number
  compareAtUsd: number | null
  storePrice?: number
  costUsd?: number
  saleEndsAt?: string
}

function storeBasis(product: ShelfProduct, now: number) {
  const store = positive(product.storePrice)
  const shelf = product.priceUsd
  const compare = positive(product.compareAtUsd)
  const end = product.saleEndsAt ? Date.parse(product.saleEndsAt) : Number.NaN
  const above = compare !== null && compare > (store ?? shelf)
  const saleLive = above && Number.isFinite(end) && now < end
  const saleEnded = above && Number.isFinite(end) && now >= end
  if (store !== null) {
    const savedAsStore = Math.abs(shelf - store) < 0.02
    if (saleLive && savedAsStore) return { cost: store, compare }
    if (saleEnded && savedAsStore && compare !== null && compare > store) return { cost: compare, compare: null }
    if (!Number.isFinite(end) && compare !== null && compare > store) return { cost: store, compare }
    return { cost: store, compare: null }
  }
  if (saleEnded && compare !== null && compare > shelf) return { cost: compare, compare: null }
  if (saleLive && compare !== null && compare > shelf) return { cost: shelf, compare }
  return { cost: shelf, compare: compare !== null && compare > shelf ? compare : null }
}

export function customerUnitPrice(product: ShelfProduct, rules: PriceRules, now = Date.now()) {
  const shelf = activeShelf(product, now)
  const rule = ruleFor(rules, product.categorySlug, product.subcategorySlug)
  if (!rule || positive(product.storePrice) === null) return { price: shelf.priceUsd, compareAt: shelf.compareAtUsd }
  const basis = storeBasis(product, now)
  const price = priceFromProfit(basis.cost, profitOf(basis.cost, rule))
  if (price === null) return { price: shelf.priceUsd, compareAt: shelf.compareAtUsd }
  let compareAt: number | null = null
  if (basis.compare !== null && basis.compare > basis.cost) {
    const next = priceFromProfit(basis.compare, profitOf(basis.compare, rule))
    if (next !== null && next > price) compareAt = next
  }
  return { price, compareAt }
}

export function unitStoreCost(product: ShelfProduct, now = Date.now()) {
  const store = positive(product.storePrice)
  const cost = positive(product.costUsd)
  if (store === null && cost === null) return null
  if (store !== null) {
    const basis = storeBasis(product, now)
    return basis.cost > 0 ? roundCents(basis.cost) : roundCents(store)
  }
  return cost === null ? null : roundCents(cost)
}

export function rulesFromDrafts(
  drafts: unknown,
  allowed: ReadonlySet<string>,
): { ok: true; rules: PriceRules } | { ok: false; error: string } {
  if (!Array.isArray(drafts) || drafts.length > allowed.size) return { ok: false, error: "მოგება არასწორია" }
  const rules: PriceRules = {}
  for (const row of drafts) {
    if (!row || typeof row !== "object") return { ok: false, error: "მოგება არასწორია" }
    const categorySlug = (row as { categorySlug?: unknown }).categorySlug
    const subcategorySlug = (row as { subcategorySlug?: unknown }).subcategorySlug
    const mode = (row as { mode?: unknown }).mode
    const amount = (row as { amount?: unknown }).amount
    if (typeof categorySlug !== "string" || !/^[a-z0-9-]+$/.test(categorySlug)) {
      return { ok: false, error: "მოგება არასწორია" }
    }
    if (typeof subcategorySlug !== "string" || (subcategorySlug !== "" && !/^[a-z0-9-]+$/.test(subcategorySlug))) {
      return { ok: false, error: "მოგება არასწორია" }
    }
    if (mode !== "usd" && mode !== "percent") return { ok: false, error: "მოგება არასწორია" }
    if (typeof amount !== "number" || !isAllowedAmount(mode, amount)) return { ok: false, error: "მოგება არასწორია" }
    const key = subcategorySlug ? priceRuleKey(categorySlug, subcategorySlug) : categorySlug
    if (!allowed.has(key) || Object.prototype.hasOwnProperty.call(rules, key)) {
      return { ok: false, error: "მოგება არასწორია" }
    }
    rules[key] = { mode, amount: roundRule(amount) }
  }
  return { ok: true, rules }
}
