"use server"

import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { headers } from "next/headers"
import { requireAdmin } from "@/lib/admin/guard"

export type BrightDataBranch = { store: string; label: string }

export type BrightDataStatus = {
  configured: boolean
  endpointLabel: string
  sessionsToday: number
  pagesToday: number
  priorityBrands: string[]
  branches: BrightDataBranch[]
}

const BRANCHES: BrightDataBranch[] = [
  { store: "Sephora", label: "Christiana Mall, Newark, DE 19702" },
  { store: "Macy's", label: "Christiana Mall, Newark, DE 19702" },
  { store: "BJ's", label: "New Castle, 124 Sunset Blvd, DE 19720" },
  { store: "BJ's", label: "Newport / Wilmington, 2131 Kirkwood Hwy, Wilmington, DE 19805" },
  { store: "Costco", label: "Newark / Christiana, 900 Center Blvd, DE 19702" },
]

function envPath() {
  return path.join(process.cwd(), ".env.local")
}

function configPath() {
  return path.join(process.cwd(), "data", "scanner-config.json")
}

function usagePath() {
  return path.join(process.cwd(), "data", "scanner-usage.json")
}

function localHost(value: string) {
  const host = value.split(":")[0]?.toLowerCase() ?? ""
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]"
}

function endpointFromText(text: string) {
  const match = text.match(/^BRIGHTDATA_BROWSER_WS=(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([^\s#\r\n]+))/m)
  return String(match?.[1] || match?.[2] || match?.[3] || "").trim()
}

async function savedEndpoint() {
  try {
    const fromFile = endpointFromText(await readFile(envPath(), "utf8"))
    if (fromFile.startsWith("wss://")) return fromFile
  } catch {
    // The file is created on the first save.
  }
  const fromProcess = String(process.env.BRIGHTDATA_BROWSER_WS || "").trim()
  return fromProcess.startsWith("wss://") ? fromProcess : ""
}

function endpointLabel(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol !== "wss:" || url.hostname !== "brd.superproxy.io") return ""
    return `wss://${url.hostname}${url.port ? `:${url.port}` : ""}`
  } catch {
    return ""
  }
}

function validEndpoint(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ""
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  if (url.protocol !== "wss:" || url.hostname !== "brd.superproxy.io") return null
  if (!url.username || !url.password) return null
  if (url.search || url.hash) return null
  return url.toString()
}

function cleanBrands(text: string) {
  const seen = new Set<string>()
  const brands: string[] = []
  for (const line of text.split(/\r?\n/)) {
    const brand = line.trim().replace(/\s+/g, " ").slice(0, 40)
    if (brand.length < 2) continue
    const key = brand.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    brands.push(brand)
  }
  return brands.slice(0, 80)
}

async function readConfig() {
  try {
    const parsed = JSON.parse(await readFile(configPath(), "utf8")) as { brands?: unknown; priorityBrands?: unknown }
    return {
      priorityBrands: Array.isArray(parsed.priorityBrands)
        ? parsed.priorityBrands.filter((item): item is string => typeof item === "string")
        : [],
    }
  } catch {
    return { priorityBrands: [] }
  }
}

export async function readBrightDataStatus(): Promise<BrightDataStatus> {
  await requireAdmin("scanners")
  const endpoint = await savedEndpoint()
  const label = endpointLabel(endpoint)
  const config = await readConfig()
  const day = new Date().toISOString().slice(0, 10)
  let sessionsToday = 0
  let pagesToday = 0
  try {
    const usage = JSON.parse(await readFile(usagePath(), "utf8")) as Record<string, { sessions?: number; pages?: number }>
    const row = usage?.[day]
    sessionsToday = Number(row?.sessions) || 0
    pagesToday = Number(row?.pages) || 0
  } catch {
    sessionsToday = 0
    pagesToday = 0
  }
  return {
    configured: Boolean(label),
    endpointLabel: label,
    sessionsToday,
    pagesToday,
    priorityBrands: config.priorityBrands,
    branches: BRANCHES,
  }
}

async function writeEnvEndpoint(value: string) {
  const file = envPath()
  let text = ""
  try {
    text = await readFile(file, "utf8")
  } catch {
    text = ""
  }
  const line = `BRIGHTDATA_BROWSER_WS="${value.replace(/["\r\n]/g, "")}"`
  const next = /^BRIGHTDATA_BROWSER_WS=/m.test(text)
    ? text.replace(/^BRIGHTDATA_BROWSER_WS=.*$/m, line)
    : `${text.replace(/\s*$/, "")}\n${line}\n`
  await writeFile(file, next.endsWith("\n") ? next : `${next}\n`, "utf8")
}

export async function saveBrightDataSettings(endpoint: string, priorityText: string) {
  await requireAdmin("scanners")
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ok: false as const, error: "ბმული ამ კომპიუტერის ადმინიდან ინახება." }
  }
  const trimmed = endpoint.trim()
  if (trimmed) {
    const next = validEndpoint(trimmed)
    if (!next) return { ok: false as const, error: "ჩასვი Bright Data-ს სრული wss:// ბმული." }
    await writeEnvEndpoint(next)
  }
  const priorityBrands = cleanBrands(priorityText)
  await writeFile(configPath(), `${JSON.stringify({ priorityBrands }, null, 2)}\n`, "utf8")
  return { ok: true as const }
}
