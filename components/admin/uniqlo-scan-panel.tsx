"use client"

import { useEffect, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { readUniqloScan, startUniqloScan, type ScanProgress } from "@/lib/scanners/local-scan"

const idle: ScanProgress = { running: false, message: null, result: null, error: null }

export function UniqloScanPanel() {
  const [progress, setProgress] = useState<ScanProgress>(idle)
  const [count, setCount] = useState("100")
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let timer = 0
    const pull = () => {
      void readUniqloScan().then(setProgress)
    }
    pull()
    timer = window.setInterval(pull, 1000)
    return () => window.clearInterval(timer)
  }, [])

  function run(mode: "update" | "add" | "sync") {
    startTransition(async () => {
      setProgress(await startUniqloScan(mode, Number(count)))
    })
  }

  const busy = pending || progress.running

  return (
    <div className="mt-5 grid gap-3">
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
          onChange={(event) => setCount(event.target.value.replace(/[^\d]/g, "").slice(0, 3))}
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
