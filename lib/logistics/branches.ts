import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { parseGeo, parsePostalAddress, type PlaceRecord } from "@/lib/logistics/place"

export type PickupStore = "famousfootwear" | "sunglasshut" | "uniqlo"

export type Branch = PlaceRecord & {
  id: string
  store: PickupStore
  storeCode: string
}

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "branches.json")

export const DEFAULT_BRANCHES: Branch[] = [
  {
    id: "famousfootwear-03591",
    store: "famousfootwear",
    storeCode: "03591",
    name: "Famous Footwear — Price's Corner",
    address: { street: "", addressLine2: "", city: "", state: "DE", zipCode: "", country: "US" },
    latitude: null,
    longitude: null,
    placeId: "",
  },
  {
    id: "sunglasshut-6097",
    store: "sunglasshut",
    storeCode: "6097",
    name: "Sunglass Hut — Christiana Mall",
    address: { street: "411 Christiana", addressLine2: "", city: "", state: "DE", zipCode: "19702", country: "US" },
    latitude: null,
    longitude: null,
    placeId: "",
  },
  {
    id: "uniqlo-129991",
    store: "uniqlo",
    storeCode: "129991",
    name: "UNIQLO — Christiana Mall",
    address: { street: "132 Christiana Mall", addressLine2: "", city: "", state: "DE", zipCode: "19702", country: "US" },
    latitude: null,
    longitude: null,
    placeId: "",
  },
]

function isStore(value: string): value is PickupStore {
  return value === "famousfootwear" || value === "sunglasshut" || value === "uniqlo"
}

function parseBranch(value: unknown, fallback: Branch): Branch {
  if (!value || typeof value !== "object") return fallback
  const row = value as Partial<Branch>
  const address = parsePostalAddress(row.address)
  const geo = parseGeo(row)
  const name = typeof row.name === "string" ? row.name.trim().slice(0, 80) : ""
  return {
    ...fallback,
    name: name || fallback.name,
    address: {
      street: address.street || fallback.address.street,
      addressLine2: address.addressLine2,
      city: address.city || fallback.address.city,
      state: address.state || fallback.address.state,
      zipCode: address.zipCode || fallback.address.zipCode,
      country: address.country || fallback.address.country,
    },
    latitude: geo.latitude,
    longitude: geo.longitude,
    placeId: geo.placeId,
  }
}

function mergeBranches(value: unknown): Branch[] {
  const rows = Array.isArray(value) ? value : []
  return DEFAULT_BRANCHES.map((fallback) => {
    const saved = rows.find((item) => item && typeof item === "object" && (item as { id?: string }).id === fallback.id)
    return parseBranch(saved, fallback)
  })
}

async function writeBranches(branches: Branch[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.branches-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(branches, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

export async function readBranches(): Promise<Branch[]> {
  try {
    const raw = await readFile(file, "utf8")
    return mergeBranches(JSON.parse(raw))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      await writeBranches(DEFAULT_BRANCHES)
      return DEFAULT_BRANCHES
    }
    throw error
  }
}

let writeQueue: Promise<void> = Promise.resolve()

export function updateBranch(id: string, next: PlaceRecord) {
  const run = writeQueue.then(async () => {
    const current = await readBranches()
    if (!current.some((branch) => branch.id === id)) return false
    await writeBranches(current.map((branch) => (branch.id === id ? { ...branch, ...next, id: branch.id, store: branch.store, storeCode: branch.storeCode } : branch)))
    return true
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function branchForSource(branches: Branch[], source: string) {
  if (!source) return null
  return branches.find((branch) => isStore(branch.store) && source.startsWith(`${branch.store}:${branch.storeCode}:`)) ?? null
}

/** One order has one pickup. Mixed stores do not collapse into a single stop. */
export function singlePickupBranch(branches: Branch[], sources: string[]) {
  if (sources.length === 0) return null
  const matches = sources.map((source) => branchForSource(branches, source))
  const first = matches[0]
  if (!first || matches.some((branch) => branch?.id !== first.id)) return null
  return first
}
