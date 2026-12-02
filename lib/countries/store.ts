import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { createDefaultCountries } from "@/lib/countries/defaults"
import type { Country } from "@/lib/countries/types"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "countries.json")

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
  }
}

async function writeCountries(countries: Country[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.countries-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(countries, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

export async function readCountries(): Promise<Country[]> {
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

let writeQueue: Promise<void> = Promise.resolve()

export function updateCountries(mutate: (countries: Country[]) => Country[]) {
  const run = writeQueue.then(async () => {
    const current = await readCountries()
    await writeCountries(mutate(current))
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}
