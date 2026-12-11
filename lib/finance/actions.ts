"use server"

import { redirect } from "next/navigation"
import { requireAdmin } from "@/lib/admin/guard"
import { expenseCategories } from "@/lib/finance/categories"
import { createExpense, deleteExpense } from "@/lib/finance/expenses"
import { revalidatePath } from "next/cache"

export type ExpenseFormState = { error: string }

const categories = new Set<string>(expenseCategories.map((item) => item.id))

function backPath(value: FormDataEntryValue | null) {
  const path = typeof value === "string" ? value : ""
  if (!path.startsWith("/admin/finance") || path.startsWith("//") || path.includes("://")) return "/admin/finance"
  return path
}

function calendarDate(value: FormDataEntryValue | null) {
  const date = typeof value === "string" ? value.trim() : ""
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return ""
  const [year, month, day] = date.split("-").map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return ""
  if (year < 2000 || year > 2100) return ""
  return date
}

function dollars(value: FormDataEntryValue | null) {
  const amount = typeof value === "string" ? Number(value) : Number.NaN
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return null
  return Math.round(amount * 100) / 100
}

export async function addExpense(_state: ExpenseFormState, formData: FormData): Promise<ExpenseFormState> {
  await requireAdmin("finance")
  const date = calendarDate(formData.get("date"))
  const categoryValue = formData.get("category")
  const category = typeof categoryValue === "string" ? categoryValue : ""
  const noteValue = formData.get("note")
  const note = typeof noteValue === "string" ? noteValue.replace(/\s+/g, " ").trim().slice(0, 240) : ""
  const amount = dollars(formData.get("amount"))
  if (!date) return { error: "თარიღი არასწორია." }
  if (!categories.has(category)) return { error: "კატეგორია არასწორია." }
  if (!note) return { error: "აღწერა ჩაწერე." }
  if (amount === null) return { error: "თანხა არასწორია." }
  const saved = await createExpense({ date, category, note, amount })
  if (!saved) return { error: "ხარჯი ვერ შეინახა." }
  revalidatePath("/admin/finance")
  redirect(backPath(formData.get("back")))
}

export async function removeExpense(formData: FormData) {
  await requireAdmin("finance")
  const id = typeof formData.get("id") === "string" ? String(formData.get("id")) : ""
  await deleteExpense(id)
  revalidatePath("/admin/finance")
  redirect(backPath(formData.get("back")))
}
