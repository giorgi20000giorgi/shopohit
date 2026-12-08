"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ADMIN_COOKIE, adminCookieOptions, createSession, passwordMatches, safeAdminPath } from "@/lib/admin/session"

export type LoginState = { error: string | null }

export async function loginAdmin(_state: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get("password") ?? "")
  if (!(await passwordMatches(password))) return { error: "პაროლი არასწორია." }
  const jar = await cookies()
  jar.set(ADMIN_COOKIE, createSession(), adminCookieOptions())
  redirect(safeAdminPath(String(formData.get("next") ?? "")))
}

export async function logoutAdmin() {
  const jar = await cookies()
  jar.set(ADMIN_COOKIE, "", { ...adminCookieOptions(), maxAge: 0 })
  redirect("/admin/login")
}
