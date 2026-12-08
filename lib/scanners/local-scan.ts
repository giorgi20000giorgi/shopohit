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

export async function readFamousScan() {
  await requireAdmin()
  return readProgress()
}

export async function startFamousScan(mode: "update" | "add", count = 50) {
  await requireAdmin()
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const current = await readProgress()
  if (current.running) return current
  const amount = Math.min(50, Math.max(1, Math.floor(Number(count)) || 50))
  const progress = { running: true, message: "მუშავდება 0 / …", result: null, error: null }
  await writeFile(famousProgress, `${JSON.stringify(progress)}\n`)
  const args = [path.join(process.cwd(), "scripts", "famousfootwear-job.mjs"), mode === "add" ? "add" : "update"]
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
  await requireAdmin()
  return readProgress(sunglassProgress)
}

export async function startSunglassScan(mode: "update" | "add" | "sync", count = 50) {
  await requireAdmin()
  const host = (await headers()).get("host") ?? ""
  if (process.env.NODE_ENV === "production" || !localHost(host)) {
    return { ...idle, error: "სკანერი მხოლოდ ლოკალურ კომპიუტერზე ეშვება." }
  }
  const current = await readProgress(sunglassProgress)
  const other = await readProgress(famousProgress)
  if (current.running) return current
  if (other.running) return { ...idle, error: "სკანერი უკვე მუშაობს." }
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
