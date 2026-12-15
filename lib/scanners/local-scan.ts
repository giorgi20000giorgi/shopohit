"use server"

import { spawn } from "node:child_process"
import { readFile, writeFile } from "node:fs/promises"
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
const famousProgress = path.join(process.cwd(), "data", "scan-progress.json")
const sunglassProgress = path.join(process.cwd(), "data", "sgh-progress.json")
const uniqloProgress = path.join(process.cwd(), "data", "uq-progress.json")
const macysProgress = path.join(process.cwd(), "data", "macys-progress.json")
const sephoraProgress = path.join(process.cwd(), "data", "sephora-progress.json")

function localHost(value: string) {
  const host = value.split(":")[0]?.toLowerCase() ?? ""
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]"
}

async function readProgress(file = famousProgress): Promise<ScanProgress> {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8")) as ScanProgress
    if (!parsed || typeof parsed !== "object") return idle
    return {
      running: parsed.running === true,
      message: typeof parsed.message === "string" ? parsed.message : null,
      result: typeof parsed.result === "string" ? parsed.result : null,
      error: typeof parsed.error === "string" ? parsed.error : null,
    }
  } catch {
    return idle
  }
}

async function anotherScanRunning(current: string) {
  const files = [
    ["famous", famousProgress],
    ["sunglass", sunglassProgress],
    ["uniqlo", uniqloProgress],
    ["macys", macysProgress],
    ["sephora", sephoraProgress],
  ] as const
  for (const [name, file] of files) {
    if (name === current) continue
    if ((await readProgress(file)).running) return true
  }
  return false
}

export async function readFamousScan() {
  await requireAdmin("scanners")
  return readProgress()
}

export async function startFamousScan(mode: "update" | "add" | "sync", count = 50) {
  await requireAdmin("scanners")
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const current = await readProgress()
  if (current.running) return current
  if (await anotherScanRunning("famous")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const amount = Math.min(50, Math.max(1, Math.floor(Number(count)) || 50))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  await writeFile(famousProgress, `${JSON.stringify(progress)}\n`)
  const args = [path.join(process.cwd(), "scripts", "famousfootwear-job.mjs"), mode]
  if (mode === "add") args.push(String(amount))
  const child = spawn(process.execPath, args, {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  })
  child.unref()
  return progress
}

export async function readSunglassScan() {
  await requireAdmin("scanners")
  return readProgress(sunglassProgress)
}

export async function startSunglassScan(mode: "update" | "add" | "sync", count = 50) {
  await requireAdmin("scanners")
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const current = await readProgress(sunglassProgress)
  if (current.running) return current
  if (await anotherScanRunning("sunglass")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const amount = Math.min(50, Math.max(1, Math.floor(Number(count)) || 50))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  await writeFile(sunglassProgress, `${JSON.stringify(progress)}\n`)
  const args = [path.join(process.cwd(), "scripts", "sunglasshut-job.mjs"), mode]
  if (mode === "add") args.push(String(amount))
  const child = spawn(process.execPath, args, {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  })
  child.unref()
  return progress
}

export async function readUniqloScan() {
  await requireAdmin("scanners")
  return readProgress(uniqloProgress)
}

export async function startUniqloScan(mode: "update" | "add" | "sync", count = 100) {
  await requireAdmin("scanners")
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const current = await readProgress(uniqloProgress)
  if (current.running) return current
  if (await anotherScanRunning("uniqlo")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const amount = Math.min(100, Math.max(1, Math.floor(Number(count)) || 100))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  await writeFile(uniqloProgress, `${JSON.stringify(progress)}\n`)
  const args = [path.join(process.cwd(), "scripts", "uniqlo-job.mjs"), mode]
  if (mode === "add") args.push(String(amount))
  const child = spawn(process.execPath, args, {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  })
  child.unref()
  return progress
}

export async function readMacysScan() {
  await requireAdmin("scanners")
  return readProgress(macysProgress)
}

export async function startMacysScan(
  mode: "update" | "add" | "sync",
  count = 50,
  category: "bags" | "watches" | "perfume" = "bags",
) {
  await requireAdmin("scanners")
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const current = await readProgress(macysProgress)
  if (current.running) return current
  if (await anotherScanRunning("macys")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const group = category === "watches" || category === "perfume" ? category : "bags"
  const amount = Math.min(50, Math.max(1, Math.floor(Number(count)) || 50))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  await writeFile(macysProgress, `${JSON.stringify(progress)}\n`)
  const args = [path.join(process.cwd(), "scripts", "macys-job.mjs"), mode]
  if (mode === "add") args.push(String(amount), group)
  const child = spawn(process.execPath, args, {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  })
  child.unref()
  return progress
}

export async function readSephoraScan() {
  await requireAdmin("scanners")
  return readProgress(sephoraProgress)
}

export async function startSephoraScan(
  mode: "update" | "add" | "sync",
  count = 50,
  category: "perfume" | "hair" = "perfume",
) {
  await requireAdmin("scanners")
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const current = await readProgress(sephoraProgress)
  if (current.running) return current
  if (await anotherScanRunning("sephora")) return { ...idle, error: "სკანერი უკვე მუშაობს." }
  const group = category === "hair" ? "hair" : "perfume"
  const amount = Math.min(50, Math.max(1, Math.floor(Number(count)) || 50))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  await writeFile(sephoraProgress, `${JSON.stringify(progress)}\n`)
  const args = [path.join(process.cwd(), "scripts", "sephora-job.mjs"), mode]
  if (mode === "add") args.push(String(amount), group)
  const child = spawn(process.execPath, args, {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  })
  child.unref()
  return progress
}
