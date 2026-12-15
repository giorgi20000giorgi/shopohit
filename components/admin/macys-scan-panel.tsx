"use client"

import { useEffect, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { readMacysScan, startMacysScan, type ScanProgress } from "@/lib/scanners/local-scan"

const idle: ScanProgress = { running: false, message: null, result: null, error: null }

const groups = [
  { id: "bags", label: "ჩანთები და საფულეები" },
  { id: "watches", label: "საათები" },
  { id: "perfume", label: "პარფიუმერია" },
] as const

export function MacysScanPanel() {
  const [progress, setProgress] = useState<ScanProgress>(idle)
  const [count, setCount] = useState("50")
  const [category, setCategory] = useState<(typeof groups)[number]["id"]>("bags")
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let timer = 0
    const pull = () => {
      void readMacysScan().then(setProgress)
    }
    pull()
    timer = window.setInterval(pull, 1000)
    return () => window.clearInterval(timer)
  }, [])

  function run(mode: "update" | "add" | "sync") {
    startTransition(async () => {
      setProgress(await startMacysScan(mode, Number(count), category))
    })
  }

  const busy = pending || progress.running

  return (
    <div className="mt-5 grid gap-3">
      <label className="grid gap-2 text-sm text-neutral-700">
        კატეგორია
        <select
          value={category}
          disabled={busy}
          className="h-11 rounded-lg border border-input bg-transparent px-3 text-sm text-neutral-950 disabled:opacity-50"
          onChange={(event) => setCategory(event.target.value as (typeof groups)[number]["id"])}
        >
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.label}
            </option>
          ))}
        </select>
      </label>
      <Button type="button" className="h-11" disabled={busy} onClick={() => run("update")}>
        არსებულების განახლება
      </Button>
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
