"use server"

import { requestPasswordReset, resetPasswordWithToken } from "@/lib/auth/password-reset"

export type ResetState = { status: "idle" | "sent" | "done" | "limited" | "expired" | "weak" | "invalid" }

function text(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === "string" ? value : ""
}

export async function requestResetAction(_state: ResetState, formData: FormData): Promise<ResetState> {
  const email = text(formData, "email").trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "invalid" }
  const result = await requestPasswordReset(email)
  if (result === "limited") return { status: "limited" }
  return { status: "sent" }
}

export async function saveResetAction(_state: ResetState, formData: FormData): Promise<ResetState> {
  const result = await resetPasswordWithToken(text(formData, "token"), text(formData, "password"))
  if (result === "weak") return { status: "weak" }
  if (result === "expired") return { status: "expired" }
  return { status: "done" }
}
