"use client"

import { useState } from "react"
import { formatPrice } from "@/lib/catalog"

export function OrderLineCard({
  brand,
  name,
  optionLabel,
  color,
  qty,
  price,
  sourceUrl,
  image,
}: {
  brand: string
  name: string
  optionLabel: string
  color: string
  qty: number
  price: number
  sourceUrl: string
  image: string
}) {
  const [copied, setCopied] = useState(false)
  const title = [brand, name].filter(Boolean).join(" ")
  const detail = [optionLabel, color].filter(Boolean).join(" · ")

  async function copyLink() {
    let copiedOk = false
    try {
      await navigator.clipboard.writeText(sourceUrl)
      copiedOk = true
    } catch {
      const area = document.createElement("textarea")
      area.value = sourceUrl
      area.setAttribute("readonly", "")
      area.style.position = "fixed"
      area.style.left = "-9999px"
      document.body.appendChild(area)
      area.select()
      try {
        copiedOk = document.execCommand("copy")
      } catch {
        copiedOk = false
      }
      area.remove()
    }
    setCopied(copiedOk)
    if (copiedOk) window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <li className="flex gap-3 rounded-2xl bg-neutral-50 p-2">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="size-14 shrink-0 rounded-xl bg-neutral-200" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-sm">
            <span className="font-medium">{title}</span>
            {detail ? <span className="text-neutral-500"> · {detail}</span> : null}
            <span className="text-neutral-500"> × {qty}</span>
          </p>
          <span className="shrink-0 text-sm">{formatPrice(price * qty)}</span>
        </div>
        {sourceUrl ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center rounded-xl bg-neutral-950 px-3 text-sm font-medium text-white"
            >
              მაღაზიაში გახსნა
            </a>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex h-8 items-center rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700"
            >
              {copied ? "დაკოპირდა" : "ლინკის კოპირება"}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-xs text-neutral-400">Hot Sale / ლინკი არ არის</p>
        )}
      </div>
    </li>
  )
}
