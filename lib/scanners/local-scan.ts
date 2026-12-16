"use server"

import { spawn } from "node:child_process"
import { readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { headers } from "next/headers"
import { requireAdmin } from "@/lib/admin/guard"

export type ScanProgress = {
  running: boolean
  message: string | null
  result: string | null
  error: string | null
}

const idle: ScanProgress = { running: false, message: null, result: null, error: null }
const refreshClosed: ScanProgress = {
  running: false,
  message: null,
  result: null,
  error: "განახლება მხოლოდ გადახდისას მოწმდება.",
}
const macysProgress = path.join(process.cwd(), "data", "macys-progress.json")
const sephoraProgress = path.join(process.cwd(), "data", "sephora-progress.json")
const bjsProgress = path.join(process.cwd(), "data", "bjs-progress.json")
const costcoProgress = path.join(process.cwd(), "data", "costco-progress.json")

function localHost(value: string) {
  const host = value.split(":")[0]?.toLowerCase() ?? ""
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]"
}

function pidFile(file: string) {
  return file.replace(/\.json$/, ".pid")
}

function processAlive(pid: number) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

async function jobAlive(file: string) {
  try {
    const pid = Number((await readFile(pidFile(file), "utf8")).trim())
    return processAlive(pid)
  } catch {
    return false
  }
}

async function readProgress(file: string): Promise<ScanProgress> {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8")) as ScanProgress
    if (!parsed || typeof parsed !== "object") return idle
    const progress = {
      running: parsed.running === true,
      message: typeof parsed.message === "string" ? parsed.message : null,
      result: typeof parsed.result === "string" ? parsed.result : null,
      error: typeof parsed.error === "string" ? parsed.error : null,
    }
    if (progress.running && !(await jobAlive(file))) {
      await writeFile(file, `${JSON.stringify(idle)}\n`).catch(() => {})
      await rm(pidFile(file), { force: true }).catch(() => {})
      return idle
    }
    return progress
  } catch {
    return idle
  }
}

async function publish(file: string, progress: ScanProgress) {
  await writeFile(file, `${JSON.stringify(progress)}\n`)
  return progress
}

async function launchScan(file: string, args: string[], progress: ScanProgress) {
  const child = spawn(process.execPath, args, {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  })
  child.unref()
  await writeFile(pidFile(file), String(child.pid ?? ""))
  await writeFile(file, `${JSON.stringify(progress)}\n`)
  return progress
}

async function anotherScanRunning(current: string) {
  const files = [
    ["macys", macysProgress],
    ["sephora", sephoraProgress],
    ["bjs", bjsProgress],
    ["costco", costcoProgress],
  ] as const
  for (const [name, file] of files) {
    if (name === current) continue
    if ((await readProgress(file)).running) return true
  }
  return false
}

export async function readMacysScan() {
  await requireAdmin("scanners")
  return readProgress(macysProgress)
}

const macysGroups = ["perfume", "shoes", "bags", "watches", "sale"] as const
const sephoraGroups = ["perfume", "skincare", "makeup", "sets", "bestsellers"] as const
const bjsGroups = ["vitamins", "electronics", "appliances", "skincare", "popular"] as const
const costcoGroups = ["electronics", "vitamins", "sunglasses", "skincare", "deals"] as const

function oneOf<T extends string>(groups: readonly T[], value: string, fallback: T) {
  return groups.includes(value as T) ? (value as T) : fallback
}

function storeLink(store: "sephora" | "macys" | "bjs" | "costco", raw: string) {
  const text = raw.trim()
  if (!text) return ""
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return null
  }
  if (url.protocol !== "https:") return null
  const host = url.hostname.toLowerCase()
  if (store === "sephora") {
    if (host !== "www.sephora.com" || !/\/product\/[a-z0-9]+(?:-[a-z0-9]+)*-p[0-9]{4,12}$/i.test(url.pathname)) return null
    url.hash = ""
    return url.toString()
  }
  if (store === "macys") {
    if (host !== "www.macys.com") return null
    const id = url.searchParams.get("ID") || ""
    if (!/\/shop\/product\/[a-z0-9-]+$/i.test(url.pathname) || !/^[0-9]{5,12}$/.test(id)) return null
    return `https://www.macys.com${url.pathname.toLowerCase()}?ID=${id}`
  }
  if (store === "bjs") {
    if (host !== "www.bjs.com" || !/\/product\//i.test(url.pathname)) return null
    return `https://www.bjs.com${url.pathname.toLowerCase()}`.replace(/\/$/, "")
  }
  if (host !== "www.costco.com" || !/[0-9]{5,12}/.test(url.pathname)) return null
  return `https://www.costco.com${url.pathname}`.replace(/\/$/, "")
}

export async function startMacysScan(
  mode: "update" | "add" | "sync",
  count = 50,
  category: (typeof macysGroups)[number] = "perfume",
  productUrl = "",
) {
  await requireAdmin("scanners")
  if (mode === "update") return refreshClosed
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const link = storeLink("macys", productUrl)
  if (link === null) return publish(macysProgress, { ...idle, error: "პროდუქტის ლინკი ამ მაღაზიის არ არის." })
  const current = await readProgress(macysProgress)
  if (current.running) return current
  if (await anotherScanRunning("macys")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const group = oneOf(macysGroups, category, "perfume")
  const amount = link ? 1 : Math.min(50, Math.max(1, Math.floor(Number(count)) || 50))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  const args = [path.join(process.cwd(), "scripts", "macys-job.mjs"), mode]
  if (mode === "add") args.push(String(amount), group, ...(link ? [link] : []))
  return launchScan(macysProgress, args, progress)
}

export async function readSephoraScan() {
  await requireAdmin("scanners")
  return readProgress(sephoraProgress)
}

export async function startSephoraScan(
  mode: "update" | "add" | "sync",
  count = 50,
  category: (typeof sephoraGroups)[number] = "perfume",
  productUrl = "",
) {
  await requireAdmin("scanners")
  if (mode === "update") return refreshClosed
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const link = storeLink("sephora", productUrl)
  if (link === null) return publish(sephoraProgress, { ...idle, error: "პროდუქტის ლინკი ამ მაღაზიის არ არის." })
  const current = await readProgress(sephoraProgress)
  if (current.running) return current
  if (await anotherScanRunning("sephora")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const group = oneOf(sephoraGroups, category, "perfume")
  const amount = link ? 1 : Math.min(50, Math.max(1, Math.floor(Number(count)) || 50))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  const args = [path.join(process.cwd(), "scripts", "sephora-job.mjs"), mode]
  if (mode === "add") args.push(String(amount), group, ...(link ? [link] : []))
  return launchScan(sephoraProgress, args, progress)
}

export async function readBjsScan() {
  await requireAdmin("scanners")
  return readProgress(bjsProgress)
}

export async function startBjsScan(
  mode: "update" | "add",
  count = 5,
  category: (typeof bjsGroups)[number] = "vitamins",
  productUrl = "",
) {
  await requireAdmin("scanners")
  if (mode === "update") return refreshClosed
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const link = storeLink("bjs", productUrl)
  if (link === null) return publish(bjsProgress, { ...idle, error: "პროდუქტის ლინკი ამ მაღაზიის არ არის." })
  const current = await readProgress(bjsProgress)
  if (current.running) return current
  if (await anotherScanRunning("bjs")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const group = oneOf(bjsGroups, category, "vitamins")
  const amount = link ? 1 : Math.min(20, Math.max(1, Math.floor(Number(count)) || 5))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  const args = [path.join(process.cwd(), "scripts", "bjs-job.mjs"), mode]
  if (mode === "add") args.push(String(amount), group, ...(link ? [link] : []))
  return launchScan(bjsProgress, args, progress)
}

export async function readCostcoScan() {
  await requireAdmin("scanners")
  return readProgress(costcoProgress)
}

export async function startCostcoScan(
  mode: "update" | "add",
  count = 5,
  category: (typeof costcoGroups)[number] = "electronics",
  productUrl = "",
) {
  await requireAdmin("scanners")
  if (mode === "update") return refreshClosed
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const link = storeLink("costco", productUrl)
  if (link === null) return publish(costcoProgress, { ...idle, error: "პროდუქტის ლინკი ამ მაღაზიის არ არის." })
  const current = await readProgress(costcoProgress)
  if (current.running) return current
  if (await anotherScanRunning("costco")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const group = oneOf(costcoGroups, category, "electronics")
  const amount = link ? 1 : Math.min(20, Math.max(1, Math.floor(Number(count)) || 5))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  const args = [path.join(process.cwd(), "scripts", "costco-job.mjs"), mode]
  if (mode === "add") args.push(String(amount), group, ...(link ? [link] : []))
  return launchScan(costcoProgress, args, progress)
}
