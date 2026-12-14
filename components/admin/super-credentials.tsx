"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { updateSuperCredentials } from "@/lib/admin/actions"

export function SuperCredentials({ email }: { email: string }) {
  const router = useRouter()
  const [nextEmail, setNextEmail] = useState(email)
  const [password, setPassword] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const [saved, setSaved] = useState("")

  function save() {
    setError("")
    setSaved("")
    startTransition(async () => {
      const result = await updateSuperCredentials({
        email: nextEmail,
        password,
        currentPassword,
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setNextEmail(result.email)
      setPassword("")
      setCurrentPassword("")
      setSaved("მონაცემები შეინახა.")
      router.refresh()
    })
  }

  return (
    <section className="mt-6 rounded-3xl border border-neutral-200 bg-white p-5">
      <h2 className="text-base font-semibold">ჩემი მონაცემების შეცვლა (Super Admin)</h2>
      <p className="mt-1 text-sm text-neutral-500">იმეილის ან პაროლის შესაცვლელად დაადასტურე ძველი პაროლი.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">ელფოსტა</span>
          <Input
            value={nextEmail}
            onChange={(event) => setNextEmail(event.target.value)}
            type="email"
            autoComplete="email"
            className="h-11"
          />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">ახალი პაროლი</span>
          <Input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            autoComplete="new-password"
            placeholder="ცარიელი დატოვე, თუ არ იცვლება"
            className="h-11"
          />
        </label>
        <label className="grid gap-1.5 text-sm sm:col-span-2">
          <span className="font-medium">ძველი პაროლი</span>
          <Input
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            type="password"
            autoComplete="current-password"
            className="h-11"
          />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      {saved ? <p className="mt-3 text-sm text-neutral-700">{saved}</p> : null}
      <button
        type="button"
        disabled={pending}
        onClick={save}
        className="mt-4 h-11 rounded-xl bg-neutral-950 px-4 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "ინახება..." : "შენახვა"}
      </button>
    </section>
  )
}
