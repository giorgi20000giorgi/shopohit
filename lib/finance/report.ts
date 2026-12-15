import { listExpenses, type ExpenseRecord } from "@/lib/finance/expenses"
import { businessDay, businessToday, inPeriod, type FinancePeriod } from "@/lib/finance/period"
import { readHotSales } from "@/lib/hot-sales/store"
import { listMileage, type MileageRecord } from "@/lib/orders/mileage"
import { listOrders } from "@/lib/orders/store"
import type { OrderLine } from "@/lib/orders/types"
import { stripeCharge } from "@/lib/products/price-adjust"
import { readStoredProducts } from "@/lib/products/store"

export type FinanceActor = { id: string; name: string }

export type FinanceReport = {
  today: string
  gross: number
  cogs: number
  stripeTotal: number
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

function savedStoreCost(line: OrderLine) {
  return typeof line.storeCost === "number" && line.storeCost > 0 ? line.storeCost : undefined
}

function lineNeedsHotSale(line: OrderLine, catalog: Map<string, number>) {
  if (savedStoreCost(line) !== undefined || catalog.has(line.productId)) return false
  return line.productId.startsWith("hs_")
}

function lineCost(line: OrderLine, catalog: Map<string, number>, hotSales: Map<string, number>) {
  return savedStoreCost(line) ?? catalog.get(line.productId) ?? hotSales.get(line.productId)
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
  const periodOrders = orders.filter((order) => inPeriod(businessDay(new Date(order.createdAt)), range, today))
  const hotCosts = new Map<string, number>()
  const needsHotSale = periodOrders.some((order) => order.lines.some((line) => lineNeedsHotSale(line, costByProduct)))
  if (needsHotSale) {
    const hotSales = await readHotSales()
    for (const item of hotSales.items) {
      if (item.storeCost > 0) hotCosts.set(item.id, item.storeCost)
    }
  }

  let gross = 0
  let cogs = 0
  let missingCost = 0
  const chargedByPayment = new Map<string, number>()
  for (const order of periodOrders) {
    gross += order.total
    const paymentKey = order.paymentIntentId || order.id
    chargedByPayment.set(paymentKey, (chargedByPayment.get(paymentKey) ?? 0) + order.total)
    for (const line of order.lines) {
      const unit = lineCost(line, costByProduct, hotCosts)
      if (unit === undefined) {
        missingCost += line.qty
        continue
      }
      cogs += unit * line.qty
    }
  }
  let stripe = 0
  for (const charged of chargedByPayment.values()) stripe += stripeCharge(charged)

  const periodMileage = mileage.filter((record) => inPeriod(businessDay(new Date(record.at)), range, today))
  const mileageTotal = periodMileage.reduce((sum, record) => sum + record.amount, 0)
  const knownActor = actor === "super" || /^[A-Za-z0-9:@._%+-]{1,220}$/.test(actor)
  const visibleMileage = knownActor ? periodMileage.filter((record) => record.actorId === actor) : periodMileage
  const periodExpenses = expenses.filter((record) => inPeriod(record.date, range, today))
  const expenseTotal = periodExpenses.reduce((sum, record) => sum + record.amount, 0)
  const totalExpenses = stripe + mileageTotal + expenseTotal

  return {
    today,
    gross: money(gross),
    cogs: money(cogs),
    stripeTotal: money(stripe),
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
