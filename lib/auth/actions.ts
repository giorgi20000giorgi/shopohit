"use server"

import { AuthError } from "next-auth"
import { signIn } from "@/auth"
import { registerEmailCustomer } from "@/lib/auth/customers"

export type EmailAuthState = { error: "exists" | "weak" | "invalid" | "bad" | null }

function text(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === "string" ? value : ""
}

export async function registerWithEmail(_state: EmailAuthState, formData: FormData): Promise<EmailAuthState> {
  const result = await registerEmailCustomer({
    name: text(formData, "name"),
    email: text(formData, "email"),
    password: text(formData, "password"),
  })
  if (result !== "ok") return { error: result }
  try {
    await signIn("credentials", {
      email: text(formData, "email"),
      password: text(formData, "password"),
      redirectTo: "/account",
    })
  } catch (error) {
    if (error instanceof AuthError) return { error: "bad" }
    throw error
  }
  return { error: null }
}

export async function signInWithEmail(_state: EmailAuthState, formData: FormData): Promise<EmailAuthState> {
  try {
    await signIn("credentials", {
      email: text(formData, "email"),
      password: text(formData, "password"),
      redirectTo: "/account",
    })
  } catch (error) {
    if (error instanceof AuthError) return { error: "bad" }
    throw error
  }
  return { error: null }
}
