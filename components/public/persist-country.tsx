"use client"

import { useEffect } from "react"
import { selectPublicCountry } from "@/lib/countries/actions"

export function PersistCountry({ code }: { code: string }) {
  useEffect(() => {
    void selectPublicCountry(code)
  }, [code])
  return null
}
