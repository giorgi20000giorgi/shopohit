import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { isAllowedAmount, type PriceMode, type PriceRules } from "@/lib/products/price-adjust"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "price-rules.json")

function parsePriceRules(value: unknown): PriceRules {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const rules: PriceRules = {}
  for (const [key, row] of Object.entries(value)) {
    if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(key) || !row || typeof row !== "object") continue
    const mode = (row as { mode?: unknown }).mode
    const amount = (row as { amount?: unknown }).amount
    if ((mode !== "usd" && mode !== "percent") || typeof amount !== "number") continue
    if (!isAllowedAmount(mode as PriceMode, amount)) continue
    rules[key] = { mode, amount }
  }
  return rules
}

export async function readPriceRules(): Promise<PriceRules> {
  const { ensureFreshRatesFromDisk } = await import("@/lib/countries/rates")
  await ensureFreshRatesFromDisk()
  try {
    const raw = await readFile(file, "utf8")
    return parsePriceRules(JSON.parse(raw))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {}
    throw error
  }
}

export async function writePriceRules(rules: PriceRules) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.price-rules-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(rules, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}
