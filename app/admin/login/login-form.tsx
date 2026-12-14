"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { loginAdmin, type LoginState } from "@/lib/admin/actions"

const initial: LoginState = { error: null }

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAdmin, initial)

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">ელფოსტა</span>
        <Input
          name="email"
          type="email"
          autoComplete="email"
          required
          autoFocus
          className="h-11"
          aria-invalid={state.error ? true : undefined}
        />
      </label>
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">პაროლი</span>
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="h-11"
          aria-invalid={state.error ? true : undefined}
        />
      </label>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <Button type="submit" disabled={pending} className="h-11">
        {pending ? "შემოწმება..." : "შესვლა"}
      </Button>
    </form>
  )
}
