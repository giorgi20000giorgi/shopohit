"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { blockCustomer, removeCustomer } from "@/lib/admin/customer-actions"
import type { AccountProvider, CustomerRecord } from "@/lib/auth/customers"

const providerLabel: Record<AccountProvider, string> = {
  google: "Google",
  facebook: "Facebook",
  apple: "Apple",
  email: "ელფოსტა",
}

function formatWhen(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime()) || date.getTime() === 0) return "—"
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tbilisi",
  }).format(date)
}

export function UsersTable({ customers }: { customers: CustomerRecord[] }) {
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()
  const visible = needle
    ? customers.filter((customer) =>
        [customer.name, customer.email, providerLabel[customer.provider]].join(" ").toLowerCase().includes(needle),
      )
    : customers

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ძებნა სახელით ან ელფოსტით"
          aria-label="მომხმარებლის ძებნა"
          className="h-11 sm:max-w-sm"
        />
        <p className="text-sm text-neutral-500">
          {customers.length} მომხმარებელი
          {needle ? ` · ნაჩვენებია ${visible.length}` : ""}
        </p>
      </div>
      {customers.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-500">ჯერ არავინ დარეგისტრირებულა.</p>
      ) : visible.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-500">ასეთი მომხმარებელი ვერ მოიძებნა.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-3xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">ფოტო</th>
                <th className="px-4 py-3 font-medium">სახელი და გვარი</th>
                <th className="px-4 py-3 font-medium">ელფოსტა</th>
                <th className="px-4 py-3 font-medium">შესვლა</th>
                <th className="px-4 py-3 font-medium">რეგისტრაცია</th>
                <th className="px-4 py-3 font-medium">ბოლო შესვლა</th>
                <th className="px-4 py-3 font-medium">სტატუსი</th>
                <th className="px-4 py-3 font-medium">მოქმედება</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((customer) => (
                <UserRow key={customer.id} customer={customer} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function UserRow({ customer }: { customer: CustomerRecord }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState("")
  const name = customer.name || "—"

  function run(action: () => Promise<boolean>) {
    setError("")
    startTransition(async () => {
      const ok = await action()
      if (!ok) setError("მომხმარებელი ვერ მოიძებნა.")
      setConfirming(false)
      router.refresh()
    })
  }

  return (
    <tr className={customer.blocked ? "border-t border-neutral-100 bg-neutral-50 text-neutral-500" : "border-t border-neutral-100"}>
      <td className="px-4 py-3">
        <Portrait name={customer.name || customer.email} image={customer.image} />
      </td>
      <td className="max-w-48 truncate px-4 py-3 font-medium text-neutral-950">{name}</td>
      <td className="max-w-56 truncate px-4 py-3" title={customer.email}>
        {customer.email || "—"}
      </td>
      <td className="px-4 py-3">{providerLabel[customer.provider]}</td>
      <td className="whitespace-nowrap px-4 py-3">{formatWhen(customer.createdAt)}</td>
      <td className="whitespace-nowrap px-4 py-3">{formatWhen(customer.lastSeenAt)}</td>
      <td className="px-4 py-3">
        <span
          className={
            customer.blocked
              ? "rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700"
              : "rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700"
          }
        >
          {customer.blocked ? "დაბლოკილი" : "აქტიური"}
        </span>
      </td>
      <td className="px-4 py-3">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-neutral-500">წაიშალოს?</span>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => removeCustomer(customer.id))}
              className="h-8 rounded-lg bg-red-600 px-2.5 text-xs font-medium text-white disabled:opacity-60"
            >
              დიახ
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirming(false)}
              className="h-8 rounded-lg border border-neutral-200 px-2.5 text-xs font-medium disabled:opacity-60"
            >
              გაუქმება
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => blockCustomer(customer.id, !customer.blocked))}
              className="h-8 rounded-lg border border-neutral-200 px-2.5 text-xs font-medium text-neutral-950 hover:border-neutral-950 disabled:opacity-60"
            >
              {customer.blocked ? "განბლოკვა" : "დაბლოკვა"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setError("")
                setConfirming(true)
              }}
              className="h-8 rounded-lg border border-red-200 px-2.5 text-xs font-medium text-red-700 hover:border-red-600 disabled:opacity-60"
            >
              წაშლა
            </button>
          </div>
        )}
        {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      </td>
    </tr>
  )
}

function Portrait({ name, image }: { name: string; image: string }) {
  const [failed, setFailed] = useState(false)
  if (image.startsWith("https://") && !failed) {
    return (
      // OAuth avatar hosts are not on the image optimizer allowlist.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-10 rounded-full object-cover"
      />
    )
  }
  const letter = name.trim().charAt(0).toUpperCase() || "?"
  return (
    <span className="grid size-10 place-items-center rounded-full bg-neutral-950 text-sm font-semibold text-white">
      {letter}
    </span>
  )
}
