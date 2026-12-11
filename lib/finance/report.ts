import { listExpenses, type ExpenseRecord } from "@/lib/finance/expenses"
import { businessDay, businessToday, inPeriod, type FinancePeriod } from "@/lib/finance/period"
import { listMileage, type MileageRecord } from "@/lib/orders/mileage"
import { listOrders } from "@/lib/orders/store"
import { readStoredProducts } from "@/lib/products/store"

export type FinanceActor = { id: string; name: string }

export type FinanceReport = {
  today: string
  gross: number
  cogs: number
  mileageTotal: number
  expenseTotal: number
  totalExpenses: number
  net: number
  missingCost: number
  mileage: MileageRecord[]
  expenses: ExpenseRecord[]
  actors: FinanceActor[]
}

function money(value: number) {
  return Math.round(value * 100) / 100
}

function actorsOf(records: MileageRecord[]) {
  const seen = new Map<string, string>()
  for (const record of records) {
    if (!record.actorId || !record.actorName || seen.has(record.actorId)) continue
    seen.set(record.actorId, record.actorName)
  }
  return [...seen.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => {
      if (a.id === "super") return -1
      if (b.id === "super") return 1
      return a.name.localeCompare(b.name, "ka")
    })
}

export async function loadFinance(range: FinancePeriod, actor: string): Promise<FinanceReport> {
  const [orders, products, mileage, expenses] = await Promise.all([
    listOrders(),
    readStoredProducts(),
    listMileage(),
    listExpenses(),
  ])
  const today = businessToday()
  const costByProduct = new Map<string, number>()
  for (const product of products) {
    const cost = product.storePrice ?? product.costUsd
    if (typeof cost === "number" && cost > 0) costByProduct.set(product.id, cost)
  }

  let gross = 0
  let cogs = 0
  let missingCost = 0
  for (const order of orders) {
    if (!inPeriod(businessDay(new Date(order.createdAt)), range, today)) continue
    gross += order.total
    for (const line of order.lines) {
      const unit = costByProduct.get(line.productId)
      if (unit === undefined) {
        missingCost += line.qty
        continue
      }
      cogs += unit * line.qty
    }
  }

  const periodMileage = mileage.filter((record) => inPeriod(businessDay(new Date(record.at)), range, today))
  const mileageTotal = periodMileage.reduce((sum, record) => sum + record.amount, 0)
  const knownActor = actor === "super" || /^[A-Za-z0-9:@._%+-]{1,220}$/.test(actor)
  const visibleMileage = knownActor ? periodMileage.filter((record) => record.actorId === actor) : periodMileage
  const periodExpenses = expenses.filter((record) => inPeriod(record.date, range, today))
  const expenseTotal = periodExpenses.reduce((sum, record) => sum + record.amount, 0)
  const totalExpenses = mileageTotal + expenseTotal

  return {
    today,
    gross: money(gross),
    cogs: money(cogs),
    mileageTotal: money(mileageTotal),
    expenseTotal: money(expenseTotal),
    totalExpenses: money(totalExpenses),
    net: money(gross - cogs - totalExpenses),
    missingCost,
    mileage: visibleMileage,
    expenses: periodExpenses,
    actors: actorsOf(mileage),
  }
}
