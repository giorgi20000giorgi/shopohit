import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { parseGeo, parsePostalAddress, type PlaceRecord } from "@/lib/logistics/place"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "packing-station.json")

const DEFAULT_STATION: PlaceRecord = {
  name: "Packing Station",
  address: {
    street: "3910 Lancaster Pike",
    addressLine2: "",
    city: "Wilmington",
    state: "DE",
    zipCode: "19805",
    country: "US",
  },
  latitude: 39.755227,
  longitude: -75.595893,
  placeId: "",
}

function parseStation(value: unknown): PlaceRecord | null {
  if (!value || typeof value !== "object") return null
  const row = value as Record<string, unknown>
  const address = parsePostalAddress(row.address)
  const geo = parseGeo(row)
  if (!address.street || !address.city || !address.state || !address.zipCode || !address.country) return null
  if (geo.latitude === null || geo.longitude === null) return null
  const name = typeof row.name === "string" ? row.name.trim().slice(0, 80) : ""
  return {
    name: name || DEFAULT_STATION.name,
    address,
    latitude: geo.latitude,
    longitude: geo.longitude,
    placeId: geo.placeId,
  }
}

async function writeStation(station: PlaceRecord) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.packing-station-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(station, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

export async function readPackingStation(): Promise<PlaceRecord> {
  try {
    const raw = await readFile(file, "utf8")
    return parseStation(JSON.parse(raw)) ?? DEFAULT_STATION
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      await writeStation(DEFAULT_STATION)
      return DEFAULT_STATION
    }
    throw error
  }
}

let writeQueue: Promise<void> = Promise.resolve()

export function writePackingStation(station: PlaceRecord) {
  const run = writeQueue.then(() => writeStation(station))
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}
