"use client"

import { useState, useTransition } from "react"
import { Cloud } from "lucide-react"
import { Button } from "@/components/ui/button"
import { saveBrightDataSettings, type BrightDataStatus } from "@/lib/scanners/bright-data"

export function BrightDataCard({ initial, canSave }: { initial: BrightDataStatus; canSave: boolean }) {
  const [status, setStatus] = useState(initial)
  const [endpoint, setEndpoint] = useState("")
  const [priority, setPriority] = useState(initial.priorityBrands.join("\n"))
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()

  function save() {
    setMessage("")
    setError("")
    startTransition(async () => {
      const result = await saveBrightDataSettings(endpoint, priority)
      if (!result.ok) {
        setError(result.error)
        return
      }
      const savedLabel = endpoint.trim().startsWith("wss://") ? "wss://brd.superproxy.io" : status.endpointLabel
      setEndpoint("")
      setMessage("შენახულია.")
      const nextPriority = priority
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length >= 2)
      setStatus((current) => ({
        ...current,
        configured: endpoint.trim() ? true : current.configured,
        endpointLabel: savedLabel,
        priorityBrands: nextPriority,
      }))
    })
  }

  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Bright Data</p>
          <p className="mt-2 text-sm leading-6 text-neutral-500">
            სკანერი ღრუბლის ბრაუზერს ხსნის და სესიის ბოლოს ხურავს. დღეს {status.sessionsToday} სესია, {status.pagesToday} გვერდი.
          </p>
        </div>
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-neutral-100 text-neutral-950">
          <Cloud className="size-6" />
        </span>
      </div>
      <p className="mt-4 text-sm font-medium">{status.configured ? "კავშირი აქტიურია" : "არ არის კონფიგურირებული"}</p>
      {status.endpointLabel ? <p className="mt-1 text-sm text-neutral-500">{status.endpointLabel}</p> : null}
      <ul className="mt-4 grid gap-2 text-sm text-neutral-700">
        {status.branches.map((branch) => (
          <li key={`${branch.store}-${branch.label}`}>
            <span className="font-medium">{branch.store}</span>
            <span className="text-neutral-500"> — {branch.label}</span>
          </li>
        ))}
      </ul>
      {canSave ? (
        <div className="mt-5 grid gap-3">
          <label className="grid gap-2 text-sm text-neutral-700">
            wss:// ბმული
            <input
              value={endpoint}
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder={status.configured ? "ახალი ბმული, თუ გინდა შეცვალო" : "wss://..."}
              className="h-11 rounded-lg border border-neutral-200 bg-transparent px-3 text-sm text-neutral-950"
              onChange={(event) => setEndpoint(event.target.value)}
            />
          </label>
          <label className="grid gap-2 text-sm text-neutral-700">
            პრიორიტეტი, 24 საათში. დანარჩენი 48 საათში.
            <textarea
              value={priority}
              rows={3}
              className="rounded-lg border border-neutral-200 bg-transparent px-3 py-2 text-sm text-neutral-950"
              onChange={(event) => setPriority(event.target.value)}
            />
          </label>
          <Button type="button" className="h-11" disabled={pending} onClick={save}>
            შენახვა
          </Button>
          {message ? <p className="text-sm text-neutral-700">{message}</p> : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
      ) : (
        <p className="mt-4 text-sm text-neutral-500">ბმული ამ კომპიუტერის ადმინიდან ინახება.</p>
      )}
    </section>
  )
}
