import { io } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ADMIN_COOKIE, validSession } from "@/lib/admin/session"

export async function requireAdmin() {
  await io()
  const jar = await cookies()
  if (!validSession(jar.get(ADMIN_COOKIE)?.value)) redirect("/admin/login")
}
