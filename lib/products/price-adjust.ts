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

function roundDollars(value: number) {
  return Math.round(value)
}

function discountOf(price: number, compareAt: number) {
  return Math.round((1 - price / compareAt) * 100)
}

function roundRule(amount: number) {
  return Math.round(amount * 10000) / 10000
}

export function applyPriceRule(
  price: number,
  compareAt: number | null,
  rule: PriceRule | undefined,
): { price: number; compareAt: number | null } {
  if (!rule || rule.amount === 0 || !(price > 0) || !Number.isFinite(price)) return { price, compareAt }
  const raw = rule.mode === "percent" ? price * (1 + rule.amount / 100) : price + rule.amount
  const next = roundDollars(raw)
  if (!(next > 0) || !Number.isFinite(next)) return { price, compareAt }
  if (typeof compareAt !== "number" || !Number.isFinite(compareAt) || compareAt <= 0) {
    return { price: next, compareAt }
  }
  const onSale = compareAt > price
  let scaled = roundDollars(compareAt * (next / price))
  if (!Number.isFinite(scaled) || scaled <= 0) return { price, compareAt }
  if (onSale) {
    if (scaled <= next) scaled = next + 1
    const target = discountOf(price, compareAt)
    for (let step = 0; step < 6 && discountOf(next, scaled) !== target; step += 1) {
      scaled += discountOf(next, scaled) < target ? 1 : -1
      if (scaled <= next) return { price, compareAt }
    }
    if (discountOf(next, scaled) !== target) return { price, compareAt }
  } else if (scaled > next) {
    scaled = next
  }
  return { price: next, compareAt: scaled }
}

export function customerUnitPrice(
  product: {
    categorySlug: string
    subcategorySlug: string
    priceUsd: number
    compareAtUsd: number | null
  },
  rules: PriceRules,
) {
  return applyPriceRule(
    product.priceUsd,
    product.compareAtUsd,
    rules[priceRuleKey(product.categorySlug, product.subcategorySlug)],
  )
}

export function rulesFromDrafts(
  drafts: unknown,
  allowed: ReadonlySet<string>,
): { ok: true; rules: PriceRules } | { ok: false; error: string } {
  if (!Array.isArray(drafts) || drafts.length > allowed.size) return { ok: false, error: "ფასნამატი არასწორია" }
  const rules: PriceRules = {}
  for (const row of drafts) {
    if (!row || typeof row !== "object") return { ok: false, error: "ფასნამატი არასწორია" }
    const categorySlug = (row as { categorySlug?: unknown }).categorySlug
    const subcategorySlug = (row as { subcategorySlug?: unknown }).subcategorySlug
    const mode = (row as { mode?: unknown }).mode
    const amount = (row as { amount?: unknown }).amount
    if (typeof categorySlug !== "string" || typeof subcategorySlug !== "string") {
      return { ok: false, error: "ფასნამატი არასწორია" }
    }
    if (mode !== "usd" && mode !== "percent") return { ok: false, error: "ფასნამატი არასწორია" }
    if (typeof amount !== "number" || !isAllowedAmount(mode, amount)) return { ok: false, error: "ფასნამატი არასწორია" }
    const key = priceRuleKey(categorySlug, subcategorySlug)
    if (!allowed.has(key) || Object.prototype.hasOwnProperty.call(rules, key)) {
      return { ok: false, error: "ფასნამატი არასწორია" }
    }
    rules[key] = { mode, amount: roundRule(amount) }
  }
  return { ok: true, rules }
}
