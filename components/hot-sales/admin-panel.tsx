"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { hotSaleQuote, money } from "@/lib/hot-sales/pricing"
import { createHotSaleItem, removeHotSaleItem, startHotSaleSession, stopHotSaleSession } from "@/lib/hot-sales/actions"
import type { HotSaleItem } from "@/lib/hot-sales/store"

const presets = [2, 3, 5, 8]
const profits = [10, 15, 20, 30]

export function HotSalesAdmin({ endsAt, items }: { endsAt: string | null; items: HotSaleItem[] }) {
  const router = useRouter()
  const [hoursChoice, setHoursChoice] = useState<number | "custom">(5)
  const [customHours, setCustomHours] = useState("")
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState("")
  const [size, setSize] = useState("")
  const [storeCost, setStoreCost] = useState("")
  const [profitChoice, setProfitChoice] = useState<number | "custom">(15)
  const [customProfit, setCustomProfit] = useState("")
  const [roundUp, setRoundUp] = useState(true)
  const [photoName, setPhotoName] = useState("")
  const [error, setError] = useState("")
  const [now, setNow] = useState(() => Date.now())

  const hours = hoursChoice === "custom" ? Number(customHours) : hoursChoice
  const profit = profitChoice === "custom" ? Number(customProfit) : profitChoice
  const cost = Number(storeCost)
  const quote = useMemo(() => {
    if (!Number.isFinite(cost) || cost <= 0 || !Number.isFinite(profit) || profit < 0) return null
    return hotSaleQuote(cost, profit, roundUp)
  }, [cost, profit, roundUp])

  const remaining = endsAt ? Math.max(0, Date.parse(endsAt) - now) : 0
  const active = remaining > 0

  useEffect(() => {
    if (!endsAt) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [endsAt])

  return (
    <div className="mx-auto grid w-full max-w-lg gap-6">
      <section className="rounded-3xl border border-neutral-200 bg-white p-4">
        <h2 className="text-base font-semibold">სესიის ტაიმერი</h2>
        <p className="mt-2 font-mono text-3xl tracking-tight">{active ? clock(remaining) : "00:00:00"}</p>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {presets.map((value) => (
            <button key={value} type="button" onClick={() => setHoursChoice(value)} className={choiceClass(hoursChoice === value)}>
              {value} სთ
            </button>
          ))}
        </div>
        <label className="mt-3 grid gap-1.5 text-sm">
          <span className="font-medium">საათები ხელით</span>
          <input
            inputMode="decimal"
            value={customHours}
            onChange={(event) => {
              setCustomHours(event.target.value)
              setHoursChoice("custom")
            }}
            placeholder="მაგ. 6"
            className="h-11 rounded-xl border border-neutral-200 px-3"
          />
        </label>
        <div className="mt-4 grid gap-2">
          <button
            type="button"
            disabled={busy || !Number.isFinite(hours) || hours < 0.5 || hours > 72}
            onClick={() =>
              void run(async () => {
                const result = await startHotSaleSession(hours)
                if (!result.ok) setError("აირჩიე 0.5-დან 72 საათამდე.")
              })
            }
            className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50"
          >
            ათვლის დაწყება
          </button>
          <button
            type="button"
            disabled={busy || !endsAt}
            onClick={() => void run(() => stopHotSaleSession())}
            className="h-12 rounded-xl border border-neutral-300 text-sm font-medium disabled:opacity-50"
          >
            გაჩერება / გასუფთავება
          </button>
        </div>
        <p className="mt-3 text-sm leading-6 text-neutral-500">
          ჯერ დაამატე ნივთები, მერე დაიწყე ათვლა. სანამ დრო იწურება, ახალი ნივთიც ამ სესიის დარჩენილ დროს იღებს.
        </p>
      </section>

      <form
        className="grid gap-3 rounded-3xl border border-neutral-200 bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const data = new FormData(form)
          data.set("profit", String(profit))
          data.set("roundUp", roundUp ? "true" : "false")
          void run(async () => {
            const result = await createHotSaleItem(data)
            if (!result.ok) {
              setError(result.error === "photo" ? "ფოტო JPG, PNG ან WEBP უნდა იყოს." : "შეავსე სახელი, ზომა და მაღაზიის ფასი.")
              return
            }
            setName("")
            setSize("")
            setStoreCost("")
            setPhotoName("")
            form.reset()
          })
        }}
      >
        <h2 className="text-base font-semibold">სწრაფი დამატება</h2>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">ფოტო</span>
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            required
            onChange={(event) => setPhotoName(event.target.files?.[0]?.name ?? "")}
            className="text-sm"
          />
          {photoName ? <span className="text-neutral-500">{photoName}</span> : null}
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">დასახელება</span>
          <input name="name" value={name} onChange={(event) => setName(event.target.value)} required className="h-11 rounded-xl border border-neutral-200 px-3" />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">ზომა</span>
          <input name="size" value={size} onChange={(event) => setSize(event.target.value)} required className="h-11 rounded-xl border border-neutral-200 px-3" />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">მაღაზიის ფასი (Store Cost $)</span>
          <input name="storeCost" inputMode="decimal" value={storeCost} onChange={(event) => setStoreCost(event.target.value)} required className="h-11 rounded-xl border border-neutral-200 px-3" />
        </label>
        <div className="grid grid-cols-4 gap-2">
          {profits.map((value) => (
            <button key={value} type="button" onClick={() => setProfitChoice(value)} className={choiceClass(profitChoice === value)}>
              +${value}
            </button>
          ))}
        </div>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">სუფთა მოგება ხელით</span>
          <input
            inputMode="decimal"
            value={customProfit}
            onChange={(event) => {
              setCustomProfit(event.target.value)
              setProfitChoice("custom")
            }}
            placeholder="მაგ. 25"
            className="h-11 rounded-xl border border-neutral-200 px-3"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={roundUp} onChange={(event) => setRoundUp(event.target.checked)} className="size-4 accent-neutral-950" />
          Round up to nearest $1
        </label>
        <div className="grid gap-1 rounded-2xl bg-neutral-50 p-3 text-sm">
          <Row label="მაღაზიის ფასი" value={quote ? money(quote.storeCost) : "—"} />
          <Row label="Stripe საკომისიო" value={quote ? money(quote.stripeFee) : "—"} />
          <Row label="სუფთა მოგება" value={quote ? money(quote.netProfit) : "—"} />
          <Row label="საბოლოო ფასი" value={quote ? money(quote.finalPrice) : "—"} />
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button type="submit" disabled={busy} className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50">
          დამატება
        </button>
      </form>

      <section className="grid gap-3">
        <h2 className="text-base font-semibold">აქტიური ნივთები</h2>
        {items.length === 0 ? <p className="text-sm text-neutral-500">ჯერ ნივთი არ არის.</p> : null}
        {items.map((item) => (
          <article key={item.id} className="flex gap-3 rounded-3xl border border-neutral-200 bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.photo} alt="" className="size-16 rounded-2xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{item.name}</p>
              <p className="text-sm text-neutral-500">{item.size} · {money(item.finalPrice)}</p>
              {item.sold ? <p className="mt-1 text-sm font-medium">SOLD</p> : null}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(() => removeHotSaleItem(item.id))}
              className="self-start text-sm font-medium text-red-600"
            >
              წაშლა
            </button>
          </article>
        ))}
      </section>
    </div>
  )

  async function run(work: () => Promise<unknown>) {
    setBusy(true)
    setError("")
    try {
      await work()
      router.refresh()
    } catch {
      setError("ვერ შეინახა. თავიდან სცადე.")
    } finally {
      setBusy(false)
      setNow(Date.now())
    }
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-neutral-500">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

function choiceClass(selected: boolean) {
  return `h-11 rounded-xl border text-sm font-medium ${selected ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 bg-white"}`
}

function clock(ms: number) {
  const total = Math.floor(ms / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":")
}
