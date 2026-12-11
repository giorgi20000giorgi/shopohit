export type FinancePeriod =
  | { kind: "day" }
  | { kind: "month" }
  | { kind: "year" }
  | { kind: "range"; from: string; to: string }

const zone = "America/New_York"
const dayPattern = /^\d{4}-\d{2}-\d{2}$/

export function businessDay(instant: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant)
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ""
  const year = pick("year")
  const month = pick("month")
  const day = pick("day")
  if (!year || !month || !day) return ""
  return `${year}-${month}-${day}`
}

export function businessToday() {
  return businessDay(new Date())
}

function one(params: Record<string, string | string[] | undefined>, key: string) {
  const value = params[key]
  return (Array.isArray(value) ? value[0] : value ?? "").trim()
}

export function readFinanceQuery(params: Record<string, string | string[] | undefined>) {
  const period = one(params, "period")
  const from = one(params, "from")
  const to = one(params, "to")
  const actor = one(params, "actor").slice(0, 220)
  let range: FinancePeriod = { kind: "year" }
  if (period === "day") range = { kind: "day" }
  else if (period === "month") range = { kind: "month" }
  else if (period === "year") range = { kind: "year" }
  else if (period === "range" && dayPattern.test(from) && dayPattern.test(to) && from <= to) {
    range = { kind: "range", from, to }
  }
  return { range, actor }
}

export function inPeriod(day: string, range: FinancePeriod, today: string) {
  if (!dayPattern.test(day) || !dayPattern.test(today)) return false
  if (range.kind === "day") return day === today
  if (range.kind === "month") return day.slice(0, 7) === today.slice(0, 7)
  if (range.kind === "year") return day.slice(0, 4) === today.slice(0, 4)
  return day >= range.from && day <= range.to
}

export function financeSearch(range: FinancePeriod, actor: string) {
  const params = new URLSearchParams()
  params.set("period", range.kind)
  if (range.kind === "range") {
    params.set("from", range.from)
    params.set("to", range.to)
  }
  if (actor) params.set("actor", actor)
  const query = params.toString()
  return query ? `?${query}` : ""
}

export function periodLabel(range: FinancePeriod, today: string) {
  if (!dayPattern.test(today)) return ""
  if (range.kind === "day") return formatCalendarDay(today)
  if (range.kind === "year") return today.slice(0, 4)
  if (range.kind === "month") {
    const [year, month] = today.split("-").map(Number)
    return new Intl.DateTimeFormat("ka-GE", { month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(Date.UTC(year, month - 1, 1)),
    )
  }
  return `${formatCalendarDay(range.from)} – ${formatCalendarDay(range.to)}`
}

export function formatCalendarDay(day: string) {
  if (!dayPattern.test(day)) return day
  const [year, month, date] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("ka-GE", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, date)),
  )
}

export function formatWhen(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: zone,
  }).format(date)
}
