import { connection } from "next/server"
import { loadCountries, updateCountries } from "@/lib/countries/store"
import type { Country } from "@/lib/countries/types"

const ENDPOINT = "https://open.er-api.com/v6/latest/USD"
const TRACKED = new Set(["GEL", "UAH", "AMD", "UZS", "AZN"])
const BUFFER = 1.015
const MAX_AGE_MS = 12 * 60 * 60 * 1000
const FAIL_COOLDOWN_MS = 10 * 60 * 1000

let inflight: Promise<boolean> | null = null
let failedAt = 0

function tracked(countries: Country[]) {
  return countries.filter((country) => TRACKED.has(country.currencyCode.toUpperCase()))
}

function freshness(countries: Country[]) {
  const rows = tracked(countries)
  if (rows.length === 0) return "fresh" as const
  const stamps = rows.map((country) => {
    const parsed = Date.parse(country.lastRateUpdated ?? "")
    return Number.isFinite(parsed) ? parsed : 0
  })
  if (stamps.every((stamp) => stamp === 0)) return "never" as const
  if (Date.now() - Math.min(...stamps) > MAX_AGE_MS) return "stale" as const
  return "fresh" as const
}

function readRates(payload: unknown) {
  if (!payload || typeof payload !== "object") return null
  const body = payload as { result?: unknown; base_code?: unknown; rates?: unknown }
  if (body.result !== "success" || body.base_code !== "USD" || !body.rates || typeof body.rates !== "object") return null
  const rates: Record<string, number> = {}
  for (const [code, value] of Object.entries(body.rates)) {
    if (typeof value === "number" && Number.isFinite(value) && value > 0) rates[code.toUpperCase()] = value
  }
  return rates
}

async function refreshRates() {
  try {
    const response = await fetch(ENDPOINT, { cache: "no-store", signal: AbortSignal.timeout(8000) })
    if (!response.ok) {
      failedAt = Date.now()
      return false
    }
    const rates = readRates(await response.json())
    if (!rates) {
      failedAt = Date.now()
      return false
    }
    const now = new Date().toISOString()
    let changed = false
    await updateCountries((countries) =>
      countries.map((country) => {
        const code = country.currencyCode.toUpperCase()
        if (!TRACKED.has(code)) return country
        const raw = rates[code]
        if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) return country
        changed = true
        return {
          ...country,
          usdRate: Math.round(raw * BUFFER * 1_000_000) / 1_000_000,
          lastRateUpdated: now,
        }
      }),
    )
    if (!changed) {
      failedAt = Date.now()
      return false
    }
    failedAt = 0
    return true
  } catch {
    failedAt = Date.now()
    return false
  }
}

function startRefresh() {
  if (!inflight) {
    inflight = refreshRates().finally(() => {
      inflight = null
    })
  }
  return inflight
}

function skipWithoutRequest(error: unknown) {
  return error instanceof Error && error.message.includes("generateStaticParams")
}

/** Refresh saved usdRate values. The first run waits. Later runs older than 12 hours continue in the background. */
export async function ensureFreshRates(countries: Country[]) {
  try {
    await connection()
  } catch (error) {
    if (skipWithoutRequest(error)) return false
    throw error
  }
  const mode = freshness(countries)
  if (mode === "fresh") return false
  if (inflight && mode === "never") return inflight
  if (failedAt && Date.now() - failedAt < FAIL_COOLDOWN_MS) return false
  const pending = startRefresh()
  if (mode === "stale") {
    void pending
    return false
  }
  return pending
}

export async function ensureFreshRatesFromDisk() {
  return ensureFreshRates(await loadCountries())
}
