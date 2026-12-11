"use client"

import { useActionState, useEffect, useRef, useState, type ComponentProps } from "react"
import { useRouter } from "next/navigation"
import { PlaceFields } from "@/components/admin/place-fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createBranch, saveBranch } from "@/lib/logistics/actions"
import type { Branch } from "@/lib/logistics/branches"
import { initialActionState } from "@/lib/countries/types"
import { cn } from "cn"

export function BranchesManager({ branches }: { branches: Branch[] }) {
  return (
    <div className="grid gap-6">
      <AddBranchForm />
      {branches.length === 0 ? (
        <p className="text-sm text-neutral-500">ჯერ ფილიალი არ არის დამატებული.</p>
      ) : (
        <ul className="grid gap-4">
          {branches.map((branch) => (
            <li key={branch.id}>
              <BranchCard branch={branch} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AddBranchForm() {
  const router = useRouter()
  const [state, action, pending] = useActionState(createBranch, initialActionState)
  const [formKey, setFormKey] = useState(0)
  const handled = useRef(state)

  useEffect(() => {
    if (!state.ok || handled.current === state) return
    handled.current = state
    setFormKey((key) => key + 1)
    router.refresh()
  }, [state, router])

  return (
    <section className="rounded-3xl border border-neutral-200 p-4 sm:p-5">
      <h2 className="text-base font-semibold">ახალი ფილიალი</h2>
      <p className="mt-1 text-sm leading-6 text-neutral-500">
        მაღაზიის კოდი და ფილიალის კოდი ერთად არის უნიკალური. იგივე ველებია ნებისმიერი ახალი მაღაზიისთვის.
      </p>
      <form key={formKey} action={action} className="mt-4 grid gap-4">
        <IdentityFields />
        <PlaceFields place={undefined} nameLabel="ფილიალის სახელი" namePlaceholder="მაღაზიის სახელი" />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <div>
          <Button type="submit" disabled={pending} className="h-10 px-4">
            {pending ? "ემატება..." : "დამატება"}
          </Button>
        </div>
      </form>
    </section>
  )
}

function BranchCard({ branch }: { branch: Branch }) {
  const router = useRouter()
  const [state, action, pending] = useActionState(saveBranch, initialActionState)
  const handled = useRef(state)

  useEffect(() => {
    if (!state.ok || handled.current === state) return
    handled.current = state
    router.refresh()
  }, [state, router])

  return (
    <article className="rounded-3xl border border-neutral-200 p-4 sm:p-5">
      <p className="text-sm font-semibold tracking-wide">
        {branch.store} · {branch.storeCode}
      </p>
      <form action={action} className="mt-4 grid gap-4">
        <input type="hidden" name="id" value={branch.id} />
        <IdentityFields store={branch.store} storeCode={branch.storeCode} />
        <PlaceFields place={branch} nameLabel="ფილიალის სახელი" namePlaceholder={branch.name} />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.ok && <p className="text-sm text-neutral-500">შენახულია</p>}
        <div>
          <Button type="submit" disabled={pending} className="h-10 px-4">
            {pending ? "ინახება..." : "შენახვა"}
          </Button>
        </div>
      </form>
    </article>
  )
}

function IdentityFields({ store = "", storeCode = "" }: { store?: string; storeCode?: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="მაღაზიის კოდი" name="store" defaultValue={store} placeholder="store" required maxLength={32} className="lowercase" />
      <Field label="ფილიალის კოდი" name="storeCode" defaultValue={storeCode} placeholder="10001" required maxLength={20} />
    </div>
  )
}

function Field({ label, className, ...props }: { label: string } & ComponentProps<typeof Input>) {
  return (
    <label className={cn("grid gap-1.5 text-sm", className)}>
      <span className="font-medium text-neutral-700">{label}</span>
      <Input {...props} className="h-10" />
    </label>
  )
}
