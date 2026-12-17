"use client"

import { useEffect, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ScanProgress } from "@/lib/scanners/local-scan"

const LINKS = 5
const idle: ScanProgress = { running: false, message: null, result: null, error: null }

export function LinkScanPanel({
  read,
  start,
  sync,
}: {
  read: () => Promise<ScanProgress>
  start: (links: string[]) => Promise<ScanProgress>
  sync?: (links: string[]) => Promise<ScanProgress>
}) {
  const [progress, setProgress] = useState<ScanProgress>(idle)
  const [urls, setUrls] = useState<string[]>(() => Array.from({ length: LINKS }, () => ""))
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let timer = 0
    const pull = () => {
      void read().then(setProgress)
    }
    pull()
    timer = window.setInterval(pull, 1000)
    return () => window.clearInterval(timer)
  }, [read])

  function run(action: (links: string[]) => Promise<ScanProgress>) {
    startTransition(async () => {
      setProgress(await action(urls))
    })
  }

  const busy = pending || progress.running

  return (
    <div className="mt-5 grid gap-3">
      {urls.map((url, index) => (
        <label key={index} className="grid gap-2 text-sm text-neutral-700">
          ლინკი {index + 1}
          <Input
            value={url}
            inputMode="url"
            placeholder="https://"
            disabled={busy}
            maxLength={2000}
            className="h-11"
            onChange={(event) => {
              const next = event.target.value.slice(0, 2000)
              setUrls((current) => current.map((item, itemIndex) => (itemIndex === index ? next : item)))
            }}
          />
        </label>
      ))}
      <Button type="button" className="h-11" disabled={busy} onClick={() => run(start)}>
        ახალი მოდელების დამატება
      </Button>
      {sync ? (
        <Button type="button" className="h-11" disabled={busy} onClick={() => run(sync)}>
          სერვერზე გაშვება / სინქრონი
        </Button>
      ) : null}
      {progress.message ? <p className="text-sm text-neutral-700">{progress.message}</p> : null}
      {progress.result ? <p className="whitespace-pre-line text-sm text-neutral-700">{progress.result}</p> : null}
      {progress.error ? <p className="whitespace-pre-line text-sm text-red-600">{progress.error}</p> : null}
    </div>
  )
}
