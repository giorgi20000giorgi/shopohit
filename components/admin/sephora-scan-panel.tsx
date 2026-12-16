"use client"

import { useEffect, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScanChoices } from "@/components/admin/scan-choices"
import { readSephoraScan, startSephoraScan, type ScanProgress } from "@/lib/scanners/local-scan"

const idle: ScanProgress = { running: false, message: null, result: null, error: null }

const groups = [
  { id: "perfume", label: "სუნამოები" },
  { id: "skincare", label: "თავის მოვლა" },
  { id: "makeup", label: "მაკიაჟი" },
  { id: "sets", label: "სასაჩუქრე ნაკრებები" },
  { id: "bestsellers", label: "Best Sellers" },
] as const

export function SephoraScanPanel() {
  const [progress, setProgress] = useState<ScanProgress>(idle)
  const [count, setCount] = useState("50")
  const [category, setCategory] = useState<(typeof groups)[number]["id"]>("perfume")
  const [url, setUrl] = useState("")
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let timer = 0
    const pull = () => {
      void readSephoraScan().then(setProgress)
    }
    pull()
    timer = window.setInterval(pull, 1000)
    return () => window.clearInterval(timer)
  }, [])

  function run(mode: "update" | "add" | "sync") {
    startTransition(async () => {
      setProgress(await startSephoraScan(mode, Number(count), category, url))
    })
  }

  const busy = pending || progress.running

  return (
    <div className="mt-5 grid gap-3">
      <ScanChoices groups={groups} value={category} url={url} disabled={busy} onChange={setCategory} onUrl={setUrl} />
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
      <Button type="button" className="h-11" disabled={busy} onClick={() => run("sync")}>
        სერვერზე გაშვება / სინქრონი
      </Button>
      {progress.message ? <p className="text-sm text-neutral-700">{progress.message}</p> : null}
      {progress.result ? <p className="text-sm text-neutral-700">{progress.result}</p> : null}
      {progress.error ? <p className="text-sm text-red-600">{progress.error}</p> : null}
    </div>
  )
}
