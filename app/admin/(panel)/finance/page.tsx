import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { ExpenseForm } from "@/components/admin/expense-form"
import { FinanceFilters } from "@/components/admin/finance-filters"
import { requireAdmin } from "@/lib/admin/guard"
import { removeExpense } from "@/lib/finance/actions"
import { expenseCategoryTitle } from "@/lib/finance/categories"
import { financeSearch, formatCalendarDay, formatWhen, periodLabel, readFinanceQuery } from "@/lib/finance/period"
import { loadFinance } from "@/lib/finance/report"

export const metadata: Metadata = {
  title: "ხარჯები და მოგება",
}

export default function FinancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">ხარჯები და მოგება</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">
        გადახდილი შეკვეთები. ხარჯია მაღაზიის ფასი, Stripe-ის საკომისიო (4.5% + $0.30 თითო გადახდაზე), რუკის მილები და
        ხელით ჩაწერილი ხარჯები. დარჩენილი თანხა არის სუფთა მოგება. მილების ჟურნალი Schedule C-სა და 1099-ისთვის
        ცალ-ცალკე იფილტრება.
      </p>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <FinanceLoader searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)
}

async function FinanceLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireAdmin("finance")
  const params = await searchParams
  const query = readFinanceQuery(params)
  const report = await loadFinance(query.range, query.actor)
  const search = financeSearch(query.range, query.actor)
  const back = `/admin/finance${search}`
  const stats = [
    { title: "მთლიანი შემოსავალი", english: "Gross Sales", value: report.gross, note: "გადახდილი შეკვეთები" },
    {
      title: "პროდუქტების თვითღირებულება",
      english: "COGS",
      value: report.cogs,
      note: report.missingCost > 0 ? `${report.missingCost} ცალს მაღაზიის ფასი აღარ აქვს` : "მაღაზიის ფასი × რაოდენობა",
    },
    {
      title: "ბიზნეს-ხარჯები სულ",
      english: "Total Expenses",
      value: report.totalExpenses,
      note: `Stripe ${formatMoney(report.stripeTotal)} · მილები ${formatMoney(report.mileageTotal)} · სხვა ${formatMoney(report.expenseTotal)}`,
    },
    {
      title: "წმინდა მოგება",
      english: "Net Profit",
      value: report.net,
      note: "შემოსავალი − მაღაზიის ფასი − Stripe − მილები − სხვა ხარჯები",
    },
  ]
  return (
    <>
      <FinanceFilters
        key={search || "year"}
        period={query.range.kind}
        from={query.range.kind === "range" ? query.range.from : report.today}
        to={query.range.kind === "range" ? query.range.to : report.today}
        actor={query.actor}
        actors={report.actors}
      />
      <p className="mt-3 text-sm text-neutral-500">{periodLabel(query.range, report.today)}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <article key={item.english} className="rounded-3xl border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-medium text-neutral-950">{item.title}</h2>
            <p className="mt-1 text-xs text-neutral-500">{item.english}</p>
            <p className={`mt-4 text-2xl font-semibold tracking-tight ${item.value < 0 ? "text-red-700" : "text-neutral-950"}`}>
              {formatMoney(item.value)}
            </p>
            <p className="mt-2 text-xs leading-5 text-neutral-500">{item.note}</p>
          </article>
        ))}
      </div>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">მილების ჟურნალი</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-500">
              რუკიდან შენახული მარშრუტები. ზედა ჯამი ყველა შემსრულებელს მოიცავს, ცხრილი და ექსპორტი კი არჩეულ შემსრულებელს.
              საგადასახადო თანხა არის მილები × $0.76.
            </p>
          </div>
          <a
            href={`/admin/finance/export/mileage${search}`}
            className="inline-flex h-11 items-center rounded-xl border border-neutral-200 px-4 text-sm font-medium text-neutral-950"
          >
            მილების ექსპორტი (CSV / Excel)
          </a>
        </div>
        {report.mileage.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">ამ პერიოდში მილები არ ჩანს.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-3xl border border-neutral-200 bg-white">
            <table className="w-full min-w-[960px] border-collapse text-left text-sm">
              <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                <tr>
                  <th className="px-4 py-3 font-medium">თარიღი</th>
                  <th className="px-4 py-3 font-medium">შემსრულებელი</th>
                  <th className="px-4 py-3 font-medium">მარშრუტი</th>
                  <th className="px-4 py-3 font-medium">მიზანი</th>
                  <th className="px-4 py-3 font-medium">შეკვეთის ID</th>
                  <th className="px-4 py-3 font-medium">მილები</th>
                  <th className="px-4 py-3 font-medium">საგადასახადო თანხა</th>
                </tr>
              </thead>
              <tbody>
                {report.mileage.map((record) => (
                  <tr key={record.id} className="border-t border-neutral-100">
                    <td className="whitespace-nowrap px-4 py-3">{formatWhen(record.at)}</td>
                    <td className="px-4 py-3">{record.actorName || "—"}</td>
                    <td className="px-4 py-3">
                      {record.from} → {record.to}
                    </td>
                    <td className="px-4 py-3">{record.purpose}</td>
                    <td className="px-4 py-3">{record.orderIds.join(", ")}</td>
                    <td className="whitespace-nowrap px-4 py-3">{record.miles.toFixed(2)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatMoney(record.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">სხვა ბიზნეს-ხარჯები</h2>
            <p className="mt-1 text-sm leading-6 text-neutral-500">ხელით ჩაწერილი ხარჯები იმავე პერიოდით იფილტრება.</p>
          </div>
          <a
            href={`/admin/finance/export/expenses${search}`}
            className="inline-flex h-11 items-center rounded-xl border border-neutral-200 px-4 text-sm font-medium text-neutral-950"
          >
            ხარჯების ექსპორტი (CSV / Excel)
          </a>
        </div>
        <ExpenseForm back={back} today={report.today} />
        {report.expenses.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">ამ პერიოდში ხარჯი არ ჩანს.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-3xl border border-neutral-200 bg-white">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                <tr>
                  <th className="px-4 py-3 font-medium">თარიღი</th>
                  <th className="px-4 py-3 font-medium">კატეგორია</th>
                  <th className="px-4 py-3 font-medium">აღწერა</th>
                  <th className="px-4 py-3 font-medium">თანხა</th>
                  <th className="px-4 py-3 font-medium">მოქმედება</th>
                </tr>
              </thead>
              <tbody>
                {report.expenses.map((expense) => (
                  <tr key={expense.id} className="border-t border-neutral-100">
                    <td className="whitespace-nowrap px-4 py-3">{formatCalendarDay(expense.date)}</td>
                    <td className="px-4 py-3">{expenseCategoryTitle(expense.category)}</td>
                    <td className="px-4 py-3">{expense.note}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatMoney(expense.amount)}</td>
                    <td className="px-4 py-3">
                      <form action={removeExpense}>
                        <input type="hidden" name="id" value={expense.id} />
                        <input type="hidden" name="back" value={back} />
                        <button type="submit" className="h-8 rounded-lg border border-red-200 px-2.5 text-xs font-medium text-red-700">
                          წაშლა
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
