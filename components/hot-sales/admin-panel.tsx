"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { hotSaleQuote, money } from "@/lib/hot-sales/pricing"
import {
  archiveHotSaleItem,
  createHotSaleItem,
  finishHotSaleItem,
  relaunchHotSaleItem,
  removeHotSaleItem,
} from "@/lib/hot-sales/actions"
import type { HotSaleItem } from "@/lib/hot-sales/store"

const launchPresets = [1, 2, 3, 6]
const profits = [10, 15, 20, 30]

export function HotSalesAdmin({ items, initialNow }: { items: HotSaleItem[]; initialNow: number }) {
  const router = useRouter()
  const [hoursChoice, setHoursChoice] = useState<number | "custom">(2)
  const [customHours, setCustomHours] = useState("")
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState("")
  const [size, setSize] = useState("")
  const [storeCost, setStoreCost] = useState("")
  const [profitChoice, setProfitChoice] = useState<number | "custom">(15)
  const [customProfit, setCustomProfit] = useState("")
  const [roundUp, setRoundUp] = useState(true)
  const [photoName, setPhotoName] = useState("")
  const [query, setQuery] = useState("")
  const [error, setError] = useState("")
  const [now, setNow] = useState(initialNow)
  const [relist, setRelist] = useState<HotSaleItem | null>(null)

  const hours = hoursChoice === "custom" ? Number(customHours) : hoursChoice
  const profit = profitChoice === "custom" ? Number(customProfit) : profitChoice
  const cost = Number(storeCost)
  const quote = useMemo(() => {
    if (!Number.isFinite(cost) || cost <= 0 || !Number.isFinite(profit) || profit < 0) return null
    return hotSaleQuote(cost, profit, roundUp)
  }, [cost, profit, roundUp])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const sorted = [...items].sort((left, right) => Date.parse(right.last_launched_at) - Date.parse(left.last_launched_at))
    if (!needle) return sorted
    return sorted.filter((item) => item.title.toLowerCase().includes(needle) || item.name.toLowerCase().includes(needle))
  }, [items, query])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="mx-auto grid w-full max-w-lg gap-6">
      <form
        className="grid gap-3 rounded-3xl border border-neutral-200 bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const data = new FormData(form)
          data.set("profit", String(profit))
          data.set("roundUp", roundUp ? "true" : "false")
          data.set("hours", String(hours))
          void run(async () => {
            const result = await createHotSaleItem(data)
            if (!result.ok) {
              setError(result.error === "photo" ? "ფოტო JPG, PNG ან WEBP უნდა იყოს." : "შეავსე სახელი, ფასი და 0.5-დან 72 საათამდე დრო.")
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
          <span className="font-medium">აღწერა / ზომა</span>
          <input name="size" value={size} onChange={(event) => setSize(event.target.value)} className="h-11 rounded-xl border border-neutral-200 px-3" />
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
        <DurationPicker hoursChoice={hoursChoice} customHours={customHours} onChoice={setHoursChoice} onCustom={setCustomHours} />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button type="submit" disabled={busy || !Number.isFinite(hours) || hours < 0.5 || hours > 72} className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50">
          დამატება და გაშვება
        </button>
      </form>

      <section className="grid gap-3">
        <h2 className="text-base font-semibold">შენახული ნივთები</h2>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">ძიება დასახელებით</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="მაგ. nike"
            className="h-11 rounded-xl border border-neutral-200 px-3"
          />
        </label>
        {visible.length === 0 ? <p className="text-sm text-neutral-500">{items.length === 0 ? "ჯერ ნივთი არ არის." : "ამ დასახელებით ნივთი ვერ მოიძებნა."}</p> : null}
        {visible.map((item) => {
          const expired = !item.expires_at || Date.parse(item.expires_at) <= now
          const remaining = item.expires_at ? Math.max(0, Date.parse(item.expires_at) - now) : 0
          return (
            <article key={item.id} className="grid gap-3 rounded-3xl border border-neutral-200 bg-white p-3">
              <div className="flex gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image_url} alt="" className={`size-16 rounded-2xl object-cover ${expired ? "opacity-75 grayscale" : ""}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{item.title}</p>
                  <p className="text-sm text-neutral-500">
                    {item.description ? `${item.description} · ` : ""}
                    {money(item.price)}
                  </p>
                  <p className="mt-1 text-sm font-medium">{item.is_archived ? "დამალული" : expired ? "დასრულებული" : "აქტიური"}</p>
                  {!expired && !item.is_archived ? <p className="font-mono text-sm">{clock(remaining)}</p> : null}
                  {item.sold ? <p className="mt-1 text-sm font-medium">SOLD</p> : null}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={busy} onClick={() => setRelist(item)} className="h-11 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50">
                  ხელახლა გაშვება
                </button>
                <button
                  type="button"
                  disabled={busy || expired}
                  onClick={() => void run(() => finishHotSaleItem(item.id))}
                  className="h-11 rounded-xl border border-neutral-300 text-sm font-medium disabled:opacity-50"
                >
                  დროზე ადრე დასრულება
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => archiveHotSaleItem(item.id, !item.is_archived))}
                  className="h-11 rounded-xl border border-neutral-300 text-sm font-medium disabled:opacity-50"
                >
                  {item.is_archived ? "გამოჩენა" : "დამალვა"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => removeHotSaleItem(item.id))}
                  className="h-11 rounded-xl text-sm font-medium text-red-600 disabled:opacity-50"
                >
                  წაშლა
                </button>
              </div>
            </article>
          )
        })}
      </section>

      {relist ? (
        <RelistModal
          item={relist}
          busy={busy}
          onClose={() => setRelist(null)}
          onSave={(input) =>
            void run(async () => {
              const result = await relaunchHotSaleItem(input)
              if (!result.ok) {
                setError("შეამოწმე ფასი და 0.5-დან 72 საათამდე დრო.")
                return
              }
              setRelist(null)
            })
          }
        />
      ) : null}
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

function RelistModal({
  item,
  busy,
  onClose,
  onSave,
}: {
  item: HotSaleItem
  busy: boolean
  onClose: () => void
  onSave: (input: { id: string; title: string; description: string; price: number; hours: number }) => void
}) {
  const [title, setTitle] = useState(item.title)
  const [description, setDescription] = useState(item.description)
  const [price, setPrice] = useState(String(item.price))
  const [hoursChoice, setHoursChoice] = useState<number | "custom">(2)
  const [customHours, setCustomHours] = useState("")
  const hours = hoursChoice === "custom" ? Number(customHours) : hoursChoice
  const amount = Number(price)

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/40 p-4 sm:place-items-center">
      <div className="grid w-full max-w-lg gap-3 rounded-3xl bg-white p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-base font-semibold">ხელახლა გაშვება</h2>
          <button type="button" onClick={onClose} className="text-sm font-medium text-neutral-500">
            დახურვა
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.image_url} alt="" className="h-40 w-full rounded-2xl object-cover" />
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">დასახელება</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} className="h-11 rounded-xl border border-neutral-200 px-3" />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">აღწერა / ზომა</span>
          <input value={description} onChange={(event) => setDescription(event.target.value)} className="h-11 rounded-xl border border-neutral-200 px-3" />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">ჰოტ სეილის ფასი</span>
          <input inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} className="h-11 rounded-xl border border-neutral-200 px-3" />
        </label>
        <DurationPicker hoursChoice={hoursChoice} customHours={customHours} onChoice={setHoursChoice} onCustom={setCustomHours} />
        <button
          type="button"
          disabled={busy || !title.trim() || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(hours) || hours < 0.5 || hours > 72}
          onClick={() => onSave({ id: item.id, title, description, price: amount, hours })}
          className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50"
        >
          შენახვა და გაშვება
        </button>
      </div>
    </div>
  )
}

function DurationPicker({
  hoursChoice,
  customHours,
  onChoice,
  onCustom,
}: {
  hoursChoice: number | "custom"
  customHours: string
  onChoice: (value: number | "custom") => void
  onCustom: (value: string) => void
}) {
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">დრო</p>
      <div className="grid grid-cols-4 gap-2">
        {launchPresets.map((value) => (
          <button key={value} type="button" onClick={() => onChoice(value)} className={choiceClass(hoursChoice === value)}>
            +{value} საათი
          </button>
        ))}
      </div>
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">საათები ხელით</span>
        <input
          inputMode="decimal"
          value={customHours}
          onChange={(event) => {
            onCustom(event.target.value)
            onChoice("custom")
          }}
          placeholder="მაგ. 4"
          className="h-11 rounded-xl border border-neutral-200 px-3"
        />
      </label>
    </div>
  )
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
