"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { savePriceRules } from "@/lib/products/price-rule-actions"
import { priceRuleKey, type PriceMode, type PriceRules } from "@/lib/products/price-adjust"
import { cn } from "cn"

type CategoryView = {
  slug: string
  name: string
  subcategories: { slug: string; name: string }[]
}

type Draft = {
  mode: PriceMode
  amount: string
}

const emptyDraft: Draft = { mode: "usd", amount: "" }

function sanitizeAmount(value: string) {
  let out = ""
  let dot = false
  for (const char of value.replace(",", ".")) {
    if (char === "-" && out === "") {
      out = "-"
      continue
    }
    if (char === "." && !dot) {
      dot = true
      out += out === "" || out === "-" ? "0." : "."
      continue
    }
    if (char >= "0" && char <= "9") out += char
    if (out.length >= 12) break
  }
  return out
}

function draftFromRule(rules: PriceRules, key: string): Draft {
  const rule = rules[key]
  return rule ? { mode: rule.mode, amount: String(rule.amount) } : emptyDraft
}

function sameDraft(left: Draft, right: Draft) {
  return left.mode === right.mode && left.amount === right.amount
}

function uniformDraft(drafts: Draft[]) {
  const first = drafts[0]
  if (!first || first.amount === "") return null
  return drafts.every((draft) => sameDraft(draft, first)) ? first : null
}

function initialState(categories: CategoryView[], rules: PriceRules) {
  const groups: Record<string, Draft> = {}
  const tiles: Record<string, Draft> = {}
  for (const category of categories) {
    const drafts = category.subcategories.map((sub) => {
      const draft = draftFromRule(rules, priceRuleKey(category.slug, sub.slug))
      tiles[priceRuleKey(category.slug, sub.slug)] = draft
      return draft
    })
    const shared = uniformDraft(drafts)
    groups[category.slug] = shared ? { ...shared } : emptyDraft
  }
  return { groups, tiles }
}

export function PriceRulesManager({ categories, rules }: { categories: CategoryView[]; rules: PriceRules }) {
  const router = useRouter()
  const [state, setState] = useState(() => initialState(categories, rules))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  function updateGroup(slug: string, patch: Partial<Draft>) {
    setSaved(false)
    setState((current) => {
      const category = categories.find((item) => item.slug === slug)
      if (!category) return current
      const draft = { ...(current.groups[slug] ?? emptyDraft), ...patch }
      const tiles = { ...current.tiles }
      if ("amount" in patch || draft.amount !== "") {
        for (const sub of category.subcategories) tiles[priceRuleKey(slug, sub.slug)] = { ...draft }
      }
      return { groups: { ...current.groups, [slug]: draft }, tiles }
    })
  }

  function updateTile(category: CategoryView, subSlug: string, patch: Partial<Draft>) {
    setSaved(false)
    setState((current) => {
      const key = priceRuleKey(category.slug, subSlug)
      const tiles = { ...current.tiles, [key]: { ...current.tiles[key], ...patch } }
      const drafts = category.subcategories.map((sub) => tiles[priceRuleKey(category.slug, sub.slug)])
      const shared = uniformDraft(drafts)
      return {
        tiles,
        groups: {
          ...current.groups,
          [category.slug]: shared ? { ...shared } : { mode: current.groups[category.slug]?.mode ?? "usd", amount: "" },
        },
      }
    })
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const drafts = []
    for (const category of categories) {
      for (const sub of category.subcategories) {
        const draft = state.tiles[priceRuleKey(category.slug, sub.slug)] ?? emptyDraft
        if (draft.amount.trim() === "") continue
        const amount = Number(draft.amount)
        if (!Number.isFinite(amount)) {
          setError("ფასნამატი არასწორია")
          setSaved(false)
          return
        }
        drafts.push({
          categorySlug: category.slug,
          subcategorySlug: sub.slug,
          mode: draft.mode,
          amount,
        })
      }
    }
    setPending(true)
    setError(null)
    const result = await savePriceRules(drafts)
    setPending(false)
    if (!result.ok) {
      setError(result.error)
      setSaved(false)
      return
    }
    setSaved(true)
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {categories.map((category) => (
        <section key={category.slug} className="rounded-3xl border border-neutral-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold tracking-tight">{category.name}</h2>
            <RuleControl
              label={category.name}
              mode={state.groups[category.slug]?.mode ?? "usd"}
              amount={state.groups[category.slug]?.amount ?? ""}
              disabled={pending}
              onMode={(mode) => updateGroup(category.slug, { mode })}
              onAmount={(amount) => updateGroup(category.slug, { amount })}
            />
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {category.subcategories.map((sub) => {
              const draft = state.tiles[priceRuleKey(category.slug, sub.slug)] ?? emptyDraft
              return (
                <li key={sub.slug} className="rounded-2xl border border-neutral-200 bg-white p-3">
                  <p className="text-sm font-medium">{sub.name}</p>
                  <div className="mt-3">
                    <RuleControl
                      label={sub.name}
                      mode={draft.mode}
                      amount={draft.amount}
                      disabled={pending}
                      onMode={(mode) => updateTile(category, sub.slug, { mode })}
                      onAmount={(amount) => updateTile(category, sub.slug, { amount })}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button type="submit" disabled={pending} className="h-10 px-4">
          {pending ? "ინახება..." : "ცვლილებების შენახვა"}
        </Button>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {saved ? <p className="text-sm text-neutral-500">შენახულია</p> : null}
      </div>
    </form>
  )
}

function RuleControl({
  label,
  mode,
  amount,
  disabled,
  onMode,
  onAmount,
}: {
  label: string
  mode: PriceMode
  amount: string
  disabled: boolean
  onMode: (mode: PriceMode) => void
  onAmount: (amount: string) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex shrink-0 rounded-lg border border-neutral-200 p-0.5">
        <ModeButton active={mode === "usd"} disabled={disabled} onClick={() => onMode("usd")}>
          $
        </ModeButton>
        <ModeButton active={mode === "percent"} disabled={disabled} onClick={() => onMode("percent")}>
          %
        </ModeButton>
      </div>
      <Input
        value={amount}
        disabled={disabled}
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        className="h-8 w-24 bg-white"
        onChange={(event) => onAmount(sanitizeAmount(event.target.value))}
      />
    </div>
  )
}

function ModeButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean
  disabled: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (!active) onClick()
      }}
      className={cn(
        "h-7 min-w-7 rounded-md px-2 text-sm font-medium",
        active ? "bg-neutral-950 text-white" : "text-neutral-500",
      )}
    >
      {children}
    </button>
  )
}
