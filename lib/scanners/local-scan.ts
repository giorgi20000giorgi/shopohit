"use server"

import { spawn } from "node:child_process"
import { readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { requireAdmin } from "@/lib/admin/guard"

export type ScanProgress = {
  running: boolean
  message: string | null
  result: string | null
  error: string | null
}

const idle: ScanProgress = { running: false, message: null, result: null, error: null }
const LINK_LIMIT = 5
const macysProgress = path.join(process.cwd(), "data", "macys-progress.json")
const sephoraProgress = path.join(process.cwd(), "data", "sephora-progress.json")
const bjsProgress = path.join(process.cwd(), "data", "bjs-progress.json")
const costcoProgress = path.join(process.cwd(), "data", "costco-progress.json")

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
    if (!/\/shop\/product\/[a-z0-9.-]+$/i.test(url.pathname) || !/^[0-9]{5,12}$/.test(id)) return null
    return `https://www.macys.com${url.pathname.toLowerCase()}?ID=${id}`
  }
  if (store === "bjs") {
    if (host !== "www.bjs.com" || !/\/product\//i.test(url.pathname)) return null
    return `https://www.bjs.com${url.pathname.toLowerCase()}`.replace(/\/$/, "")
  }
  if (host !== "www.costco.com" || !/[0-9]{5,12}/.test(url.pathname)) return null
  return `https://www.costco.com${url.pathname}`.replace(/\/$/, "")
}

function productLinks(store: "sephora" | "macys" | "bjs" | "costco", raws: string[]) {
  const links: string[] = []
  for (const raw of (Array.isArray(raws) ? raws : []).slice(0, LINK_LIMIT)) {
    const text = typeof raw === "string" ? raw : ""
    if (!text.trim()) continue
    const link = storeLink(store, text)
    if (link === null) return null
    links.push(link)
  }
  return links
}

async function startLinkScan(
  name: "macys" | "sephora" | "bjs" | "costco",
  file: string,
  script: string,
  group: string,
  productUrls: string[],
) {
  await requireAdmin("scanners")
  const links = productLinks(name, productUrls)
  if (links === null) return publish(file, { ...idle, error: "პროდუქტის ლინკი ამ მაღაზიის არ არის." })
  if (links.length === 0) return publish(file, { ...idle, error: "ჩასვი მინიმუმ ერთი ლინკი." })
  const current = await readProgress(file)
  if (current.running) return current
  if (await anotherScanRunning(name)) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const progress = { running: true, message: `მუშავდება 0 / ${links.length}`, result: null, error: null }
  return launchScan(file, [path.join(process.cwd(), "scripts", script), "add", "1", group, ...links], progress)
}

async function startSyncScan(
  name: "macys" | "sephora" | "bjs" | "costco",
  file: string,
  script: string,
  group: string,
  productUrls: string[],
) {
  await requireAdmin("scanners")
  const links = productLinks(name, productUrls)
  if (links === null) return publish(file, { ...idle, error: "პროდუქტის ლინკი ამ მაღაზიის არ არის." })
  const current = await readProgress(file)
  if (current.running) return current
  if (await anotherScanRunning(name)) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const progress = {
    running: true,
    message: links.length ? `მუშავდება 0 / ${links.length}` : "მუშავდება 0 / …",
    result: null,
    error: null,
  }
  const args = [path.join(process.cwd(), "scripts", script), "sync"]
  if (links.length === 1) args.push("one", group, links[0])
  if (links.length > 1) args.push("many", group, ...links)
  return launchScan(file, args, progress)
}

export async function startMacysScan(productUrls: string[] = []) {
  return startLinkScan("macys", macysProgress, "macys-job.mjs", "perfume", productUrls)
}

export async function syncMacysScan(productUrls: string[] = []) {
  return startSyncScan("macys", macysProgress, "macys-job.mjs", "perfume", productUrls)
}

export async function readSephoraScan() {
  await requireAdmin("scanners")
  return readProgress(sephoraProgress)
}

export async function startSephoraScan(productUrls: string[] = []) {
  return startLinkScan("sephora", sephoraProgress, "sephora-job.mjs", "perfume", productUrls)
}

export async function syncSephoraScan(productUrls: string[] = []) {
  return startSyncScan("sephora", sephoraProgress, "sephora-job.mjs", "perfume", productUrls)
}

export async function readBjsScan() {
  await requireAdmin("scanners")
  return readProgress(bjsProgress)
}

export async function startBjsScan(productUrls: string[] = []) {
  return startLinkScan("bjs", bjsProgress, "bjs-job.mjs", "vitamins", productUrls)
}

export async function syncBjsScan(productUrls: string[] = []) {
  return startSyncScan("bjs", bjsProgress, "bjs-job.mjs", "vitamins", productUrls)
}

export async function readCostcoScan() {
  await requireAdmin("scanners")
  return readProgress(costcoProgress)
}

export async function startCostcoScan(productUrls: string[] = []) {
  return startLinkScan("costco", costcoProgress, "costco-job.mjs", "electronics", productUrls)
}

export async function syncCostcoScan(productUrls: string[] = []) {
  return startSyncScan("costco", costcoProgress, "costco-job.mjs", "electronics", productUrls)
}
