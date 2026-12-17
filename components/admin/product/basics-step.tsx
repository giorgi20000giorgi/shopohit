"use client"

import { useState } from "react"
import { Truck } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card, Field, controlClass } from "@/components/admin/product/ui"
import { formatLocal, parseAmount, rateForCountry, usdToLocal } from "@/lib/products/money"
import { formatUsd, netProfit } from "@/lib/products/markup"
import { internalStoreName } from "@/lib/products/stores"
import type { Country } from "@/lib/countries/types"
import { cn } from "cn"

export function BasicsStep({
  country,
  brands,
  name,
  brand,
  source,
  sourceUrl,
  cost,
  price,
  compare,
  weight,
  delivery,
  description,
  onName,
  onBrand,
  onSource,
  onPrice,
  onCompare,
  onWeight,
  onDelivery,
  onDescription,
}: {
  country: Country | null
  brands: string[]
  name: string
  brand: string
  source: string
  sourceUrl?: string
  cost: number | null
  price: string
  compare: string
  weight: string
  delivery: "" | "48h" | "7d"
  description: string
  onName: (value: string) => void
  onBrand: (value: string) => void
  onSource: (value: string) => void
  onPrice: (value: string) => void
  onCompare: (value: string) => void
  onWeight: (value: string) => void
  onDelivery: (value: "48h" | "7d") => void
  onDescription: (value: string) => void
}) {
  const usd = parseAmount(price)
  const compareUsd = parseAmount(compare)
  const languageName = country?.languageName ?? "English"
  const store = internalStoreName(source)
  const rate = rateForCountry(country)
  const local = country && usd !== null && usd > 0 ? usdToLocal(usd, rate) : null
  const old = country && compareUsd !== null && compareUsd > 0 ? usdToLocal(compareUsd, rate) : null

  return (
    <Card step={2} title="ძირითადი ინფორმაცია">
      <div className="grid gap-4">
        <Field label="პროდუქტის დასახელება">
          <Input
            value={name}
            onChange={(event) => onName(event.target.value)}
            placeholder="Air Max 90"
            className={controlClass}
            autoComplete="off"
          />
        </Field>
        <BrandField value={brand} brands={brands} onChange={onBrand} />
        {store ? (
          <Field label="მაღაზია" hint="მხოლოდ ადმინში ჩანს.">
            <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm">{store}</p>
            {sourceUrl ? (
              <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-sm font-medium underline">
                ორიგინალი
              </a>
            ) : null}
          </Field>
        ) : (
          <Field label="შესყიდვის კომენტარი" hint="საიდან ყიდულობ. ჩანს ადმინის პროდუქტის ბარათზე.">
            <textarea
              value={source}
              onChange={(event) => onSource(event.target.value)}
              rows={3}
              maxLength={400}
              placeholder="მაგ. Costco, შავი, ზომა 10"
              className="w-full resize-y rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </Field>
        )}
        {cost !== null ? (
          <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
            მაღაზიაში {formatUsd(cost, true)}
            {usd !== null && usd > 0 ? ` · საიტზე ${formatUsd(usd, false)} · სუფთა მოგება ${formatUsd(netProfit(usd, cost), true)}` : ""}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="საიტის ფასი ($)">
            <Input
              value={price}
              onChange={(event) => onPrice(event.target.value)}
              inputMode="decimal"
              placeholder="115"
              className={controlClass}
            />
          </Field>
          <Field label="ძველი ფასი ($)" hint="სურვილისამებრ, ფასდაკლებისთვის">
            <Input
              value={compare}
              onChange={(event) => onCompare(event.target.value)}
              inputMode="decimal"
              placeholder="140"
              className={controlClass}
            />
          </Field>
        </div>
        {country && local !== null ? (
          <p className="text-sm text-neutral-700">
            ფასი {country.name}სთვის:{" "}
            <span className="font-semibold">{formatLocal(local, country.currencySymbol)}</span>
            {old !== null && old > local ? (
              <span className="ml-2 text-neutral-400 line-through">{formatLocal(old, country.currencySymbol)}</span>
            ) : null}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="სავარაუდო წონა (კგ)">
            <Input
              value={weight}
              onChange={(event) => onWeight(event.target.value)}
              inputMode="decimal"
              placeholder="0.8"
              className={controlClass}
            />
          </Field>
          <div className="grid gap-1.5 text-sm">
            <span className="font-medium">მიწოდების ვადა</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["48h", "48 საათში"],
                  ["7d", "7 სამუშაო დღემდე"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={delivery === value}
                  onClick={() => onDelivery(value)}
                  className={cn(
                    "flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-2 text-sm",
                    delivery === value
                      ? "border-neutral-950 bg-neutral-950 text-white"
                      : "border-neutral-200 hover:border-neutral-400",
                  )}
                >
                  <Truck className="size-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <Field
          label={`მოკლე აღწერა · ${languageName}`}
          hint="ენის შეცვლისას ამ ენის ტექსტი ცალკე ინახება."
        >
          <textarea
            value={description}
            onChange={(event) => onDescription(event.target.value)}
            rows={8}
            maxLength={4000}
            className="w-full resize-y rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </Field>
      </div>
    </Card>
  )
}

function BrandField({ value, brands, onChange }: { value: string; brands: string[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const query = value.trim().toLowerCase()
  const matches = brands.filter((item) => item.toLowerCase().includes(query)).slice(0, 8)

  return (
    <Field label="ბრენდი" hint="უკვე გამოყენებული ბრენდიდან ან ახალი">
      <div className="relative">
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          placeholder="Nike"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-autocomplete="list"
          autoComplete="off"
          className={controlClass}
        />
        {open && matches.length > 0 ? (
          <ul
            role="listbox"
            className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-neutral-200 bg-white p-1 shadow-lg"
          >
            {matches.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  role="option"
                  aria-selected={item === value}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onChange(item)
                    setOpen(false)
                  }}
                  className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-sm hover:bg-neutral-100"
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Field>
  )
}
