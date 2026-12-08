"use client"

import { useActionState } from "react"
import { syncFamousFootwear } from "@/lib/scanners/famousfootwear-action"

export function FamousFootwearPanel() {
  const [state, action, pending] = useActionState(syncFamousFootwear, null)

  return (
    <form action={action} className="rounded-3xl border border-neutral-200 bg-white p-6">
      <p className="text-sm font-medium">Price's Corner</p>
      <p className="mt-1 text-sm leading-6 text-neutral-500">
        Wilmington, DE 19808. სკანერი იღებს მხოლოდ ამ ფილიალში ადგილზე ასაღებ ფეხსაცმელს. სატესტო
        ლიმიტი 2 პროდუქტია. ხელახლა გაშვებისას ზომა ან ფერი, რომელიც მაღაზიაში აღარ დევს, მარაგში 0
        ხდება და საიტზე გადაიხაზება.
      </p>
      <button
        type="submit"
        disabled={pending}
        className="mt-5 inline-flex h-11 items-center rounded-xl bg-neutral-950 px-4 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "მოწმდება..." : "მარაგის განახლება"}
      </button>
      {state?.ok === false && <p className="mt-4 text-sm text-red-600">{state.error}</p>}
      {state?.ok === true && (
        <ul className="mt-4 space-y-1 text-sm text-neutral-600">
          {state.lines.map((line) => (
            <li key={line.name}>
              {line.name}: მარაგში {line.inStock}, ამოწურული {line.outOfStock}
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
