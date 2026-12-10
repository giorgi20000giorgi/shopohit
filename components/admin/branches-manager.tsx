"use client"

import { useActionState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { PlaceFields } from "@/components/admin/place-fields"
import { Button } from "@/components/ui/button"
import { saveBranch } from "@/lib/logistics/actions"
import type { Branch } from "@/lib/logistics/branches"
import { initialActionState } from "@/lib/countries/types"

const storeLabel = {
  famousfootwear: "Famous Footwear",
  sunglasshut: "Sunglass Hut",
  uniqlo: "UNIQLO",
} as const

export function BranchesManager({ branches }: { branches: Branch[] }) {
  return (
    <ul className="grid gap-4">
      {branches.map((branch) => (
        <li key={branch.id}>
          <BranchCard branch={branch} />
        </li>
      ))}
    </ul>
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
        {storeLabel[branch.store]} · {branch.storeCode}
      </p>
      <p className="mt-1 text-sm text-neutral-500">Pickup. კოორდინატი რუკის A წერტილია.</p>
      <form action={action} className="mt-4 grid gap-4">
        <input type="hidden" name="id" value={branch.id} />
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
