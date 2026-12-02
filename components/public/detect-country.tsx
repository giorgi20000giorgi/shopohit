"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { applyDetectedCountry } from "@/lib/countries/actions"

async function lookupCountryCode() {
  const endpoints = ["https://api.country.is/", "https://get.geojs.io/v1/ip/country.json"]
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(4000) })
      if (!response.ok) continue
      const data = (await response.json()) as { country?: string }
      if (data.country && /^[A-Za-z]{2}$/.test(data.country)) return data.country.toUpperCase()
    } catch {
      continue
    }
  }
  return null
}

export function DetectCountry() {
  const router = useRouter()
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setFailed(false)

    async function detect() {
      try {
        const code = await lookupCountryCode()
        await applyDetectedCountry(code)
        if (active) router.refresh()
      } catch {
        if (active) setFailed(true)
      }
    }

    void detect()
    return () => {
      active = false
    }
  }, [attempt, router])

  if (!failed) return null

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <button
        type="button"
        onClick={() => setAttempt((value) => value + 1)}
        className="h-10 rounded-full bg-neutral-950 px-4 text-sm font-medium text-white"
      >
        თავიდან ცდა
      </button>
    </div>
  )
}
