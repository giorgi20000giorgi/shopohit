import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { formatPostalAddress, parseGeo, parsePostalAddress, type PlaceRecord } from "@/lib/logistics/place"

export type Branch = PlaceRecord & {
  id: string
  store: string
  storeCode: string
}

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "branches.json")
const storeSlug = /^[a-z0-9]{2,32}$/
const storeCodePattern = /^[A-Za-z0-9]{1,20}$/

const SEED_BRANCHES: Branch[] = [
  {
    id: "famousfootwear-03591",
    store: "famousfootwear",
    storeCode: "03591",
    name: "Famous Footwear — Price's Corner",
    address: {
      street: "3232 Kirkwood Highway",
      addressLine2: "",
      city: "Wilmington",
      state: "DE",
      zipCode: "19808",
      country: "US",
    },
    latitude: 39.735009,
    longitude: -75.625254,
    placeId: "",
  },
  {
    id: "sunglasshut-6097",
    store: "sunglasshut",
    storeCode: "6097",
    name: "Sunglass Hut — Christiana Mall",
    address: {
      street: "411 Christiana Mall",
      addressLine2: "",
      city: "Newark",
      state: "DE",
      zipCode: "19702",
      country: "US",
    },
    latitude: 39.679138,
    longitude: -75.652471,
    placeId: "",
  },
  {
    id: "uniqlo-129991",
    store: "uniqlo",
    storeCode: "129991",
    name: "UNIQLO — Christiana Mall",
    address: {
      street: "132 Christiana Mall",
      addressLine2: "Unit 1575",
      city: "Newark",
      state: "DE",
      zipCode: "19702",
      country: "US",
    },
    latitude: 39.67828,
    longitude: -75.65245,
    placeId: "",
  },
  {
    id: "macys-74",
    store: "macys",
    storeCode: "74",
    name: "Macy's — Christiana Mall",
    address: {
      street: "501 Christiana Mall",
      addressLine2: "",
      city: "Newark",
      state: "DE",
      zipCode: "19702",
      country: "US",
    },
    latitude: 39.677447,
    longitude: -75.653696,
    placeId: "",
  },
  {
    id: "sephora-0644",
    store: "sephora",
    storeCode: "0644",
    name: "Sephora — Christiana Mall",
    address: {
      street: "118 Christiana Mall",
      addressLine2: "",
      city: "Newark",
      state: "DE",
      zipCode: "19702",
      country: "US",
    },
    latitude: 39.67951,
    longitude: -75.65265,
    placeId: "",
  },
]

export function branchIdentity(store: string, storeCode: string): { store: string; storeCode: string } | { error: string } {
  const slug = store.trim().toLowerCase()
  const code = storeCode.trim()
  if (!storeSlug.test(slug)) return { error: "მაღაზიის კოდი ლათინური ასოებით და ციფრებით ჩაწერე, 2-დან 32 სიმბოლომდე." }
  if (!storeCodePattern.test(code)) return { error: "ფილიალის კოდი მხოლოდ ასოებს და ციფრებს იღებს." }
  return { store: slug, storeCode: code }
}

export function branchId(store: string, storeCode: string) {
  return `${store}-${storeCode}`
}

function parseBranch(value: unknown): Branch | null {
  if (!value || typeof value !== "object") return null
  const row = value as Record<string, unknown>
  const store = typeof row.store === "string" ? row.store : ""
  const storeCode = typeof row.storeCode === "string" ? row.storeCode : ""
  const identity = branchIdentity(store, storeCode)
  if ("error" in identity) return null
  const id = branchId(identity.store, identity.storeCode)
  const savedId = typeof row.id === "string" ? row.id.trim() : ""
  if (savedId && savedId !== id) return null
  const name = typeof row.name === "string" ? row.name.trim().slice(0, 80) : ""
  if (!name) return null
  const geo = parseGeo(row)
  return {
    id,
    store: identity.store,
    storeCode: identity.storeCode,
    name,
    address: parsePostalAddress(row.address),
    latitude: geo.latitude,
    longitude: geo.longitude,
    placeId: geo.placeId,
  }
}

function parseBranches(value: unknown): Branch[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const branches: Branch[] = []
  for (const item of value) {
    const branch = parseBranch(item)
    if (!branch || seen.has(branch.id)) continue
    seen.add(branch.id)
    branches.push(branch)
  }
  return branches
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
    return parseBranches(JSON.parse(raw))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      await writeBranches(SEED_BRANCHES)
      return SEED_BRANCHES
    }
    throw error
  }
}

let writeQueue: Promise<void> = Promise.resolve()

function queue<T>(work: () => Promise<T>) {
  const run = writeQueue.then(work, work)
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function addBranch(next: PlaceRecord & { store: string; storeCode: string }) {
  return queue(async () => {
    const identity = branchIdentity(next.store, next.storeCode)
    if ("error" in identity) return { ok: false as const, error: identity.error }
    const current = await readBranches()
    const id = branchId(identity.store, identity.storeCode)
    if (current.some((branch) => branch.id === id)) return { ok: false as const, error: "ეს მაღაზია და ფილიალის კოდი უკვე არის." }
    const branch: Branch = {
      id,
      store: identity.store,
      storeCode: identity.storeCode,
      name: next.name,
      address: next.address,
      latitude: next.latitude,
      longitude: next.longitude,
      placeId: next.placeId,
    }
    await writeBranches([...current, branch])
    return { ok: true as const, error: null }
  })
}

export function updateBranch(id: string, next: PlaceRecord & { store: string; storeCode: string }) {
  return queue(async () => {
    const identity = branchIdentity(next.store, next.storeCode)
    if ("error" in identity) return { ok: false as const, error: identity.error }
    const current = await readBranches()
    const index = current.findIndex((branch) => branch.id === id)
    if (index < 0) return { ok: false as const, error: "ფილიალი ვერ მოიძებნა." }
    const nextId = branchId(identity.store, identity.storeCode)
    if (current.some((branch, item) => item !== index && branch.id === nextId)) {
      return { ok: false as const, error: "ეს მაღაზია და ფილიალის კოდი უკვე არის." }
    }
    const copy = current.slice()
    copy[index] = {
      id: nextId,
      store: identity.store,
      storeCode: identity.storeCode,
      name: next.name,
      address: next.address,
      latitude: next.latitude,
      longitude: next.longitude,
      placeId: next.placeId,
    }
    await writeBranches(copy)
    return { ok: true as const, error: null }
  })
}

export function applyBranchGeo(
  id: string,
  addressKey: string,
  geo: { latitude: number; longitude: number; placeId: string },
) {
  return queue(async () => {
    const current = await readBranches()
    const index = current.findIndex((branch) => branch.id === id)
    if (index < 0) return
    const branch = current[index]
    if (formatPostalAddress(branch.address) !== addressKey) return
    const needsPoint = branch.latitude === null || branch.longitude === null
    const needsPlace = branch.placeId === ""
    if (!needsPoint && !needsPlace) return
    const latitude = needsPoint ? geo.latitude : branch.latitude
    const longitude = needsPoint ? geo.longitude : branch.longitude
    const placeId = needsPlace && geo.placeId ? geo.placeId : branch.placeId
    if (latitude === branch.latitude && longitude === branch.longitude && placeId === branch.placeId) return
    const copy = current.slice()
    copy[index] = { ...branch, latitude, longitude, placeId }
    await writeBranches(copy)
  })
}

export function branchForSource(branches: Branch[], source: string) {
  if (!source) return null
  return branches.find((branch) => source.startsWith(`${branch.store}:${branch.storeCode}:`)) ?? null
}

/** One order has one pickup. Mixed stores do not collapse into a single stop. */
export function singlePickupBranch(branches: Branch[], sources: string[]) {
  if (sources.length === 0) return null
  const matches = sources.map((source) => branchForSource(branches, source))
  const first = matches[0]
  if (!first || matches.some((branch) => branch?.id !== first.id)) return null
  return first
}
