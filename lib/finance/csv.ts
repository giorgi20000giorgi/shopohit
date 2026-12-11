import { expenseCategoryTitle } from "@/lib/finance/categories"
import type { ExpenseRecord } from "@/lib/finance/expenses"
import { businessDay } from "@/lib/finance/period"
import type { MileageRecord } from "@/lib/orders/mileage"

function cell(value: string | number) {
  const text = String(value)
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

function sheet(rows: (string | number)[][]) {
  return `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`
}

export function mileageCsv(records: MileageRecord[]) {
  const rows: (string | number)[][] = [
    ["თარიღი", "შემსრულებელი", "საიდან", "სად", "მიზანი", "შეკვეთის ID", "მილები", "საგადასახადო თანხა"],
  ]
  for (const record of records) {
    rows.push([
      businessDay(new Date(record.at)),
      record.actorName ?? "",
      record.from,
      record.to,
      record.purpose,
      record.orderIds.join(" "),
      record.miles.toFixed(2),
      record.amount.toFixed(2),
    ])
  }
  return sheet(rows)
}

export function expensesCsv(records: ExpenseRecord[]) {
  const rows: (string | number)[][] = [["თარიღი", "კატეგორია", "აღწერა", "თანხა"]]
  for (const record of records) {
    rows.push([record.date, expenseCategoryTitle(record.category), record.note, record.amount.toFixed(2)])
  }
  return sheet(rows)
}
