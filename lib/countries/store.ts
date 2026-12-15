import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { createDefaultCountries } from "@/lib/countries/defaults"
import { parseGeo, parsePostalAddress } from "@/lib/logistics/place"
import type { Country, Forwarder } from "@/lib/countries/types"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "countries.json")

function note(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : ""
}

function noteUrl(value: unknown) {
  const url = note(value, 300)
  return /^https:\/\/[^\s]+$/.test(url) ? url : ""
}

function parseForwarders(value: unknown): Forwarder[] {
  if (!Array.isArray(value)) return []
  const forwarders: Forwarder[] = []
  for (const item of value) {
    if (!item || typeof item !== "object") continue
    const row = item as Partial<Forwarder>
    if (typeof row.id !== "string" || typeof row.name !== "string") continue
    const name = row.name.trim()
    const address = parsePostalAddress(row.address)
    if (!name || !address.street || name.length > 80) continue
    if (forwarders.some((entry) => entry.id === row.id)) continue
    const geo = parseGeo(row)
    forwarders.push({
      id: row.id,
      name,
      address,
      latitude: geo.latitude,
      longitude: geo.longitude,
      placeId: geo.placeId,
      info: note(row.info, 400),
      warning: note(row.warning, 400),
      registerLabel: note(row.registerLabel, 80),
      registerUrl: noteUrl(row.registerUrl),
    })
  }
  return forwarders
}

function parseStoredCountry(value: unknown): Country | null {
  if (!value || typeof value !== "object") return null
  const country = value as Partial<Country>
  if (
    typeof country.id !== "string" ||
    typeof country.name !== "string" ||
    typeof country.code !== "string" ||
    typeof country.languageName !== "string" ||
    typeof country.languageCode !== "string" ||
    typeof country.visible !== "boolean" ||
    typeof country.currencyCode !== "string" ||
    typeof country.currencySymbol !== "string" ||
    typeof country.usdRate !== "number" ||
    !Number.isFinite(country.usdRate)
  ) {
    return null
  }
  const lastRateUpdated = readStamp(country.lastRateUpdated)
  return {
    id: country.id,
    name: country.name,
    code: country.code.toUpperCase(),
    languageName: country.languageName,
    languageCode: country.languageCode.toLowerCase(),
    visible: country.visible,
    currencyCode: country.currencyCode.toUpperCase(),
    currencySymbol: country.currencySymbol,
    usdRate: country.usdRate,
    ...(lastRateUpdated ? { lastRateUpdated } : {}),
    forwarders: parseForwarders(country.forwarders),
  }
}

function readStamp(value: unknown) {
  if (typeof value !== "string" || value.length > 40) return undefined
  return Number.isFinite(Date.parse(value)) ? value : undefined
}

async function writeCountries(countries: Country[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.countries-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(countries, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

export async function loadCountries(): Promise<Country[]> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) throw new Error("data/countries.json must contain an array")
    return parsed.map((item, index) => {
      const country = parseStoredCountry(item)
      if (!country) throw new Error(`data/countries.json item ${index + 1} is invalid`)
      return country
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      const countries = createDefaultCountries()
      await writeCountries(countries)
      return countries
    }
    throw error
  }
}

export async function readCountries(): Promise<Country[]> {
  const countries = await loadCountries()
  const { ensureFreshRates } = await import("@/lib/countries/rates")
  const wrote = await ensureFreshRates(countries)
  return wrote ? loadCountries() : countries
}

let writeQueue: Promise<void> = Promise.resolve()

export function updateCountries(mutate: (countries: Country[]) => Country[]) {
  const run = writeQueue.then(async () => {
    const current = await loadCountries()
    await writeCountries(mutate(current))
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}
