"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { currentAdminEmail, saveAdminCredentials } from "@/lib/admin/credentials"
import { readAdminActor } from "@/lib/admin/guard"
import { ADMIN_COOKIE, adminCookieOptions, adminEmailMatches, allowAdminLoginAttempt, createSession, passwordMatches, safeAdminPath } from "@/lib/admin/session"
import { hashPassword } from "@/lib/auth/password"

export type LoginState = { error: string | null }

export async function loginAdmin(_state: LoginState, formData: FormData): Promise<LoginState> {
  if (!(await allowAdminLoginAttempt())) return { error: "ძალიან ბევრი მცდელობაა. 15 წუთში სცადე." }
  const email = String(formData.get("email") ?? "")
  const password = String(formData.get("password") ?? "")
  const emailOk = adminEmailMatches(email)
  const passwordOk = await passwordMatches(password)
  if (!emailOk || !passwordOk) return { error: "ელფოსტა ან პაროლი არასწორია." }
  const jar = await cookies()
  jar.set(ADMIN_COOKIE, createSession(), adminCookieOptions())
  redirect(safeAdminPath(String(formData.get("next") ?? "")))
}

export async function logoutAdmin() {
  const jar = await cookies()
  jar.set(ADMIN_COOKIE, "", { ...adminCookieOptions(), maxAge: 0 })
  redirect("/admin/login")
}

export async function updateSuperCredentials(input: { email: string; password: string; currentPassword: string }) {
  const actor = await readAdminActor()
  if (!actor || actor.role !== "super") return { ok: false as const, error: "მონაცემებს მხოლოდ მთავარი ადმინი ცვლის." }
  if (!(await passwordMatches(input.currentPassword))) return { ok: false as const, error: "ძველი პაროლი არასწორია." }

  const email = input.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return { ok: false as const, error: "ელფოსტა არასწორია." }
  }

  const password = input.password
  const emailChanged = email !== currentAdminEmail()
  const passwordChanged = password.length > 0
  if (!emailChanged && !passwordChanged) return { ok: false as const, error: "შეცვალე ელფოსტა ან პაროლი." }
  if (passwordChanged && (password.length < 8 || password.length > 200)) {
    return { ok: false as const, error: "პაროლი უნდა იყოს მინიმუმ 8 სიმბოლო." }
  }

  const hash = passwordChanged ? await hashPassword(password) : (process.env.ADMIN_PASSWORD_HASH ?? "").trim()
  if (!/^scrypt:16384:8:1:[0-9a-f]{32}:[0-9a-f]{64}$/i.test(hash)) {
    return { ok: false as const, error: "პაროლი ვერ შეინახა." }
  }

  try {
    await saveAdminCredentials(email, hash)
  } catch {
    return { ok: false as const, error: "მონაცემები ვერ შეინახა." }
  }
  revalidatePath("/admin/users")
  return { ok: true as const, error: null, email }
}
