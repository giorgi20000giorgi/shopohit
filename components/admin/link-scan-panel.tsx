"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ScanProgress } from "@/lib/scanners/local-scan"

const LINKS = 5
const idle: ScanProgress = { running: false, message: null, result: null, error: null }
const starting: ScanProgress = { running: true, message: "მუშავდება…", result: null, error: null }

function scanMeter(message: string | null) {
  if (!message?.startsWith("მუშავდება")) return null
  const match = message.match(/(\d+)\s*\/\s*(\d+)/)
  if (!match) return { ratio: 0, known: false }
  const done = Number(match[1])
  const total = Number(match[2])
  if (!Number.isFinite(done) || !Number.isFinite(total) || total <= 0) return { ratio: 0, known: false }
  return { ratio: Math.min(1, Math.max(0, done / total)), known: true }
}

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
  const started = useRef(0)

  useEffect(() => {
    let timer = 0
    const pull = () => {
      void read()
        .then((next) => {
          setProgress((current) => {
            if (started.current && next.running) {
              started.current = 0
              return next
            }
            if (started.current && !next.running && current.message === starting.message) return current
            if (!next.running) started.current = 0
            return next
          })
        })
        .catch(() => {})
    }
    pull()
    timer = window.setInterval(pull, 1000)
    return () => window.clearInterval(timer)
  }, [read])

  function run(action: (links: string[]) => Promise<ScanProgress>) {
    if (progress.running || started.current) return
    const mark = Date.now()
    started.current = mark
    setProgress(starting)
    void action(urls)
      .then((next) => {
        if (started.current !== mark) return
        if (!next.running) started.current = 0
        setProgress((current) => {
          if (next.running && !current.running && (current.result || current.error)) return current
          return next
        })
      })
      .catch(() => {
        if (started.current !== mark) return
        started.current = 0
        setProgress({ running: false, message: null, result: null, error: "სკანერი ვერ გაეშვა." })
      })
  }

  const busy = progress.running
  const meter = scanMeter(progress.message)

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
      {progress.message ? (
        <div>
          <p className="text-sm text-neutral-700">{progress.message}</p>
          {meter ? (
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200"
              role="progressbar"
              aria-label={progress.message}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={meter.known ? Math.round(meter.ratio * 100) : undefined}
            >
              <div
                className="h-full rounded-full bg-neutral-950 transition-[width] duration-500 ease-out"
                style={{ width: `${meter.known ? Math.round(meter.ratio * 100) : 35}%` }}
              />
            </div>
          ) : null}
        </div>
      ) : null}
      {progress.result ? <p className="whitespace-pre-line text-sm text-neutral-700">{progress.result}</p> : null}
      {progress.error ? <p className="whitespace-pre-line text-sm text-red-600">{progress.error}</p> : null}
    </div>
  )
}
