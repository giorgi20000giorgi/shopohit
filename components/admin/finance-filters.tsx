"use client"

import { useState } from "react"

export function FinanceFilters({
  period,
  from,
  to,
  actor,
  actors,
}: {
  period: "day" | "month" | "year" | "range"
  from: string
  to: string
  actor: string
  actors: { id: string; name: string }[]
}) {
  const [kind, setKind] = useState(period)
  return (
    <form action="/admin/finance" className="mt-6 flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-xs text-neutral-500">
        პერიოდი
        <select
          name="period"
          value={kind}
          onChange={(event) => setKind(event.target.value as typeof kind)}
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-950"
        >
          <option value="day">დღე</option>
          <option value="month">თვე</option>
          <option value="year">წელი</option>
          <option value="range">თარიღის შუალედი</option>
        </select>
      </label>
      {kind === "range" ? (
        <>
          <label className="grid gap-1 text-xs text-neutral-500">
            დან
            <input type="date" name="from" defaultValue={from} required className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm" />
          </label>
          <label className="grid gap-1 text-xs text-neutral-500">
            მდე
            <input type="date" name="to" defaultValue={to} required className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm" />
          </label>
        </>
      ) : null}
      <label className="grid gap-1 text-xs text-neutral-500">
        შემსრულებელი
        <select name="actor" defaultValue={actor} className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-950">
          <option value="">ყველა</option>
          {actors.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="h-11 rounded-xl bg-neutral-950 px-4 text-sm font-medium text-white">
        ჩვენება
      </button>
    </form>
  )
}
