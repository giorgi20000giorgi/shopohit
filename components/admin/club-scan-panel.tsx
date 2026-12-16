"use client"

import { useEffect, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScanChoices } from "@/components/admin/scan-choices"
import { readBjsScan, readCostcoScan, startBjsScan, startCostcoScan, type ScanProgress } from "@/lib/scanners/local-scan"

const idle: ScanProgress = { running: false, message: null, result: null, error: null }

const groups = {
  bjs: [
    { id: "vitamins", label: "ვიტამინები და დანამატები" },
    { id: "electronics", label: "ელექტრონიკა" },
    { id: "appliances", label: "წვრილი საოჯახო ტექნიკა" },
    { id: "skincare", label: "თავის მოვლა" },
    { id: "popular", label: "ყველა პოპულარული" },
  ],
  costco: [
    { id: "electronics", label: "ელექტრონიკა" },
    { id: "vitamins", label: "ვიტამინები" },
    { id: "sunglasses", label: "სათვალეები" },
    { id: "skincare", label: "თავის მოვლა" },
    { id: "deals", label: "While Supplies Last / Deals" },
  ],
} as const

const scanners = {
  bjs: { read: readBjsScan, start: startBjsScan },
  costco: { read: readCostcoScan, start: startCostcoScan },
} as const

export function ClubScanPanel({ store }: { store: keyof typeof scanners }) {
  const actions = scanners[store]
  const choices = groups[store]
  const [progress, setProgress] = useState<ScanProgress>(idle)
  const [count, setCount] = useState("5")
  const [category, setCategory] = useState<(typeof choices)[number]["id"]>(choices[0].id)
  const [url, setUrl] = useState("")
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let timer = 0
    const pull = () => {
      void actions.read().then(setProgress)
    }
    pull()
    timer = window.setInterval(pull, 1000)
    return () => window.clearInterval(timer)
  }, [actions])

  function run(mode: "update" | "add") {
    startTransition(async () => {
      if (store === "bjs") {
        const picked = category as (typeof groups.bjs)[number]["id"]
        setProgress(await startBjsScan(mode, Number(count), picked, url))
        return
      }
      const picked = category as (typeof groups.costco)[number]["id"]
      setProgress(await startCostcoScan(mode, Number(count), picked, url))
    })
  }

  const busy = pending || progress.running

  return (
    <div className="mt-5 grid gap-3">
      <ScanChoices groups={choices} value={category} url={url} disabled={busy} onChange={setCategory} onUrl={setUrl} />
      <Button type="button" className="h-11" disabled>
        არსებულების განახლება
      </Button>
      <p className="text-sm text-neutral-500">განახლება მხოლოდ გადახდისას მოწმდება.</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_7rem]">
        <Button type="button" className="h-11" disabled={busy} onClick={() => run("add")}>
          ახალი მოდელების დამატება
        </Button>
        <Input
          value={count}
          inputMode="numeric"
          aria-label="რამდენი ახალი მოდელი"
          disabled={busy}
          className="h-11 text-center"
          onChange={(event) => setCount(event.target.value.replace(/[^\d]/g, "").slice(0, 2))}
        />
      </div>
      {progress.message ? <p className="text-sm text-neutral-700">{progress.message}</p> : null}
      {progress.result ? <p className="text-sm text-neutral-700">{progress.result}</p> : null}
      {progress.error ? <p className="text-sm text-red-600">{progress.error}</p> : null}
    </div>
  )
}
