"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { addExpense, type ExpenseFormState } from "@/lib/finance/actions"
import { expenseCategories } from "@/lib/finance/categories"

const initial: ExpenseFormState = { error: "" }

export function ExpenseForm({ back, today }: { back: string; today: string }) {
  const [state, action, pending] = useActionState(addExpense, initial)
  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="back" value={back} />
      <label className="grid gap-1 text-xs text-neutral-500">
        თარიღი
        <Input type="date" name="date" required defaultValue={today} className="h-11 rounded-xl px-3" />
      </label>
      <label className="grid gap-1 text-xs text-neutral-500">
        კატეგორია
        <select name="category" required defaultValue="packing" className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-950">
          {expenseCategories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-xs text-neutral-500 sm:col-span-2">
        აღწერა / კომენტარი
        <Input name="note" required maxLength={240} className="h-11 rounded-xl px-3" />
      </label>
      <label className="grid gap-1 text-xs text-neutral-500">
        თანხა ($)
        <Input type="number" name="amount" required min="0.01" max="1000000" step="0.01" inputMode="decimal" className="h-11 rounded-xl px-3" />
      </label>
      <div className="flex items-end">
        <Button type="submit" disabled={pending} className="h-11 rounded-xl px-4">
          {pending ? "ინახება..." : "ხარჯის დამატება"}
        </Button>
      </div>
      {state.error ? <p className="text-sm text-red-600 sm:col-span-2">{state.error}</p> : null}
    </form>
  )
}
