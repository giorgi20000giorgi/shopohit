"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { addStaffAdmin, revokeAdminAccess, saveAdminAccess } from "@/lib/admin/access-actions"
import { adminCards, type AdminCardId } from "@/lib/admin/cards"
import type { AdminGrant } from "@/lib/admin/access-store"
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

export function UsersTable({
  customers,
  grants,
  canManage,
}: {
  customers: CustomerRecord[]
  grants: AdminGrant[]
  canManage: boolean
}) {
  const [query, setQuery] = useState("")
  const [adding, setAdding] = useState(false)
  const needle = query.trim().toLowerCase()
  const visible = needle
    ? customers.filter((customer) =>
        [customer.name, customer.email, providerLabel[customer.provider]].join(" ").toLowerCase().includes(needle),
      )
    : customers

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ძებნა სახელით ან ელფოსტით"
          aria-label="მომხმარებლის ძებნა"
          className="h-11 w-full sm:max-w-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-neutral-500">
            {customers.length} მომხმარებელი
            {needle ? ` · ნაჩვენებია ${visible.length}` : ""}
          </p>
          {canManage ? (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="h-auto min-h-11 shrink-0 rounded-xl bg-neutral-950 px-4 py-2 text-sm font-medium whitespace-nowrap text-white"
            >
              + თანამშრომლის (ადმინის) დამატება
            </button>
          ) : null}
        </div>
      </div>
      {adding ? <StaffDialog onClose={() => setAdding(false)} /> : null}
      {customers.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-500">ჯერ არავინ დარეგისტრირებულა.</p>
      ) : visible.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-500">ასეთი მომხმარებელი ვერ მოიძებნა.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-3xl border border-neutral-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">ფოტო</th>
                <th className="px-4 py-3 font-medium">სახელი და გვარი</th>
                <th className="px-4 py-3 font-medium">ელფოსტა</th>
                <th className="px-4 py-3 font-medium">შესვლა</th>
                <th className="px-4 py-3 font-medium">რეგისტრაცია</th>
                <th className="px-4 py-3 font-medium">ბოლო შესვლა</th>
                <th className="px-4 py-3 font-medium">სტატუსი</th>
                <th className="px-4 py-3 font-medium whitespace-nowrap">მოქმედება</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((customer) => (
                <UserRow
                  key={customer.id}
                  customer={customer}
                  cards={grants.find((grant) => grant.customerId === customer.id)?.cards ?? []}
                  canManage={canManage}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function UserRow({ customer, cards, canManage }: { customer: CustomerRecord; cards: AdminCardId[]; canManage: boolean }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)
  const [accessOpen, setAccessOpen] = useState(false)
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
      <td className="w-44 px-4 py-3 align-top">
        {confirming ? (
          <div className="flex flex-col items-stretch gap-2">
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
          <div className="flex flex-col items-stretch gap-2">
            {canManage ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => setAccessOpen(true)}
                className="h-auto min-h-8 w-full rounded-lg border border-neutral-200 px-2.5 py-1.5 text-left text-xs leading-4 font-medium text-neutral-950 hover:border-neutral-950 disabled:opacity-60"
              >
                ადმინ წვდომა / უფლებები
              </button>
            ) : null}
            {canManage && cards.length > 0 ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setError("")
                  startTransition(async () => {
                    const result = await revokeAdminAccess(customer.id)
                    if (!result.ok) setError(result.error)
                    router.refresh()
                  })
                }}
                className="h-auto min-h-8 w-full rounded-lg border border-neutral-200 px-2.5 py-1.5 text-left text-xs leading-4 font-medium text-neutral-950 hover:border-neutral-950 disabled:opacity-60"
              >
                წვდომის გაუქმება
              </button>
            ) : null}
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => blockCustomer(customer.id, !customer.blocked))}
              className="h-auto min-h-8 w-full rounded-lg border border-neutral-200 px-2.5 py-1.5 text-left text-xs leading-4 font-medium text-neutral-950 hover:border-neutral-950 disabled:opacity-60"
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
              className="h-auto min-h-8 w-full rounded-lg border border-red-200 px-2.5 py-1.5 text-left text-xs leading-4 font-medium text-red-700 hover:border-red-600 disabled:opacity-60"
            >
              წაშლა
            </button>
          </div>
        )}
        {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
        {accessOpen ? <AccessDialog customer={customer} cards={cards} onClose={() => setAccessOpen(false)} /> : null}
      </td>
    </tr>
  )
}

function StaffDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [selected, setSelected] = useState<AdminCardId[]>([])
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")

  function toggle(id: AdminCardId) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  function save() {
    setError("")
    startTransition(async () => {
      const result = await addStaffAdmin({ name, email, password, cards: selected })
      if (!result.ok) {
        setError(result.error)
        return
      }
      router.refresh()
      onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-label="თანამშრომლის დამატება"
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-base font-semibold">+ თანამშრომლის (ადმინის) დამატება</h2>
        <div className="mt-4 grid gap-3">
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">სახელი</span>
            <Input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="h-11" />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">ელფოსტა</span>
            <Input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              autoComplete="email"
              className="h-11"
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">დროებითი პაროლი</span>
            <Input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              autoComplete="new-password"
              className="h-11"
            />
          </label>
        </div>
        <ul className="mt-4 grid gap-2">
          {adminCards.map((card) => (
            <li key={card.id}>
              <label className="flex min-h-11 items-center gap-3 rounded-2xl border border-neutral-200 px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(card.id)}
                  onChange={() => toggle(card.id)}
                  className="size-4"
                />
                {card.title}
              </label>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-5 text-neutral-500">
          თუ ეს ელფოსტა უკვე არსებობს, ანგარიში რჩება და ენიჭება მხოლოდ მონიშნული ბარათები.
        </p>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={save}
            className="h-11 flex-1 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-60"
          >
            {pending ? "ინახება..." : "შენახვა"}
          </button>
          <button type="button" disabled={pending} onClick={onClose} className="h-11 rounded-xl border border-neutral-200 px-4 text-sm font-medium">
            გაუქმება
          </button>
        </div>
      </div>
    </div>
  )
}

function AccessDialog({
  customer,
  cards,
  onClose,
}: {
  customer: CustomerRecord
  cards: AdminCardId[]
  onClose: () => void
}) {
  const router = useRouter()
  const [selected, setSelected] = useState<AdminCardId[]>(cards)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")

  function toggle(id: AdminCardId) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  function save() {
    setError("")
    startTransition(async () => {
      const result = await saveAdminAccess(customer.id, selected)
      if (!result.ok) {
        setError(result.error)
        return
      }
      router.refresh()
      onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-label="ადმინ წვდომა"
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-base font-semibold">ადმინ წვდომა / უფლებები</h2>
        <p className="mt-1 text-sm text-neutral-500">{customer.name || customer.email || "მომხმარებელი"}</p>
        <ul className="mt-4 grid gap-2">
          {adminCards.map((card) => (
            <li key={card.id}>
              <label className="flex min-h-11 items-center gap-3 rounded-2xl border border-neutral-200 px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(card.id)}
                  onChange={() => toggle(card.id)}
                  className="size-4"
                />
                {card.title}
              </label>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-5 text-neutral-500">ყველა მონიშვნის მოხსნა ადმინ-პანელის წვდომას უქმებს.</p>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={save}
            className="h-11 flex-1 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-60"
          >
            {pending ? "ინახება..." : "შენახვა"}
          </button>
          <button type="button" disabled={pending} onClick={onClose} className="h-11 rounded-xl border border-neutral-200 px-4 text-sm font-medium">
            გაუქმება
          </button>
        </div>
      </div>
    </div>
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
