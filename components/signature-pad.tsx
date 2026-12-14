"use client"

import { useEffect, useRef, type PointerEvent } from "react"

export function SignaturePad({
  label,
  onChange,
  clearLabel,
}: {
  label: string
  onChange: (value: string) => void
  clearLabel: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const inked = useRef(false)

  function paint() {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(rect.width * ratio))
    canvas.height = Math.max(1, Math.round(rect.height * ratio))
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, rect.width, rect.height)
    ctx.strokeStyle = "#0a0a0a"
    ctx.fillStyle = "#0a0a0a"
    ctx.lineWidth = 2.2
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    return ctx
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const sync = () => {
      if (inked.current || drawing.current) return
      paint()
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    const ctx = event.currentTarget.getContext("2d")
    if (!ctx) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Drawing still works if the browser cannot capture this pointer.
    }
    drawing.current = true
    const p = point(event)
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
    ctx.arc(p.x, p.y, 0.8, 0, Math.PI * 2)
    ctx.fill()
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return
    const ctx = event.currentTarget.getContext("2d")
    if (!ctx) return
    const p = point(event)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return
    drawing.current = false
    inked.current = true
    onChange(event.currentTarget.toDataURL("image/png"))
  }

  function clear() {
    drawing.current = false
    inked.current = false
    paint()
    onChange("")
  }

  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-neutral-700">{label}</span>
        <button type="button" onClick={clear} className="text-xs font-medium text-neutral-500 underline underline-offset-4">
          {clearLabel}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        aria-label="Signature"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        className="h-[100px] w-[300px] max-w-full touch-none rounded-xl border border-neutral-200 bg-white"
      />
    </div>
  )
}
