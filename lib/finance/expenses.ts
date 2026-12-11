import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { expenseCategories, type ExpenseCategoryId } from "@/lib/finance/categories"

export type { ExpenseCategoryId } from "@/lib/finance/categories"
export { expenseCategories, expenseCategoryTitle } from "@/lib/finance/categories"

export type ExpenseRecord = {
  id: string
  date: string
  category: ExpenseCategoryId
  note: string
  amount: number
}

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "expenses.json")
const ids = new Set<string>(expenseCategories.map((item) => item.id))

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : ""
}

function isCategory(value: string): value is ExpenseCategoryId {
  return ids.has(value)
}

function parseExpense(value: unknown): ExpenseRecord | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<ExpenseRecord>
  if (typeof row.id !== "string" || !/^exp_[0-9a-f-]{36}$/i.test(row.id)) return null
  if (typeof row.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) return null
  if (typeof row.category !== "string" || !isCategory(row.category)) return null
  const note = clip(row.note, 240)
  if (!note) return null
  if (typeof row.amount !== "number" || !Number.isFinite(row.amount) || row.amount <= 0 || row.amount > 1_000_000) return null
  return { id: row.id, date: row.date, category: row.category, note, amount: Math.round(row.amount * 100) / 100 }
}

async function readExpenses(): Promise<ExpenseRecord[]> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const expense = parseExpense(item)
      return expense ? [expense] : []
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

async function writeExpenses(records: ExpenseRecord[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.expenses-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(records, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

let queue: Promise<void> = Promise.resolve()

function enqueue<T>(work: () => Promise<T>) {
  const run = queue.then(work, work)
  queue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function listExpenses() {
  return enqueue(readExpenses)
}

export function createExpense(input: { date: string; category: string; note: string; amount: number }) {
  const record = parseExpense({
    id: `exp_${crypto.randomUUID()}`,
    date: input.date,
    category: input.category,
    note: input.note,
    amount: input.amount,
  })
  if (!record) return Promise.resolve(false)
  return enqueue(async () => {
    const current = await readExpenses()
    await writeExpenses([record, ...current])
    return true
  })
}

export function deleteExpense(id: string) {
  if (!/^exp_[0-9a-f-]{36}$/i.test(id)) return Promise.resolve(false)
  return enqueue(async () => {
    const current = await readExpenses()
    const next = current.filter((item) => item.id !== id)
    if (next.length === current.length) return false
    await writeExpenses(next)
    return true
  })
}
