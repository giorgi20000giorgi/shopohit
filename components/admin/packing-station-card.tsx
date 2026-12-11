"use client"

import { useActionState, useEffect, useRef, useState, type ComponentProps } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { initialActionState } from "@/lib/countries/types"
import { savePackingStation } from "@/lib/logistics/packing-station-actions"
import { formatPostalAddress, type PlaceRecord } from "@/lib/logistics/place"
import { cn } from "cn"

export function PackingStationCard({ station }: { station: PlaceRecord }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [state, action, pending] = useActionState(savePackingStation, initialActionState)
  const handled = useRef(state)

  useEffect(() => {
    if (!state.ok || handled.current === state) return
    handled.current = state
    setEditing(false)
    router.refresh()
  }, [state, router])

  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-sm font-semibold tracking-wide">Packing Station</h2>
        {!editing && (
          <Button type="button" variant="outline" className="h-10 px-4" onClick={() => setEditing(true)}>
            შეცვლა
          </Button>
        )}
      </div>
      {editing ? (
        <form key={`${station.address.street}:${station.latitude}:${station.longitude}`} action={action} className="mt-4 grid gap-4">
          <input type="hidden" name="name" value={station.name} />
          <input type="hidden" name="addressLine2" value={station.address.addressLine2} />
          <input type="hidden" name="placeId" value={station.placeId} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="ქუჩა" name="street" defaultValue={station.address.street} required maxLength={120} className="sm:col-span-2" />
            <Field label="ქალაქი" name="city" defaultValue={station.address.city} required maxLength={80} />
            <Field label="შტატი" name="state" defaultValue={station.address.state} required maxLength={20} className="uppercase" />
            <Field label="ZIP" name="zipCode" defaultValue={station.address.zipCode} required maxLength={12} className="uppercase" />
            <Field label="ქვეყანა" name="country" defaultValue={station.address.country} required maxLength={2} className="uppercase" />
            <Field
              label="განედი"
              name="latitude"
              defaultValue={String(station.latitude)}
              required
              inputMode="decimal"
            />
            <Field
              label="გრძედი"
              name="longitude"
              defaultValue={String(station.longitude)}
              required
              inputMode="decimal"
            />
          </div>
          {state.error && <p className="text-sm text-red-600">{state.error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending} className="h-10 px-4">
              {pending ? "ინახება..." : "შენახვა"}
            </Button>
            <Button type="button" variant="outline" className="h-10 px-4" disabled={pending} onClick={() => setEditing(false)}>
              გაუქმება
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-3">
          <p className="text-sm leading-6">{formatPostalAddress(station.address)}</p>
          <p className="mt-1 text-sm text-neutral-500">
            {station.latitude}, {station.longitude}
          </p>
        </div>
      )}
    </section>
  )
}

function Field({ label, className, ...props }: { label: string } & ComponentProps<typeof Input>) {
  return (
    <label className={cn("grid gap-1.5 text-sm", className)}>
      <span className="font-medium text-neutral-700">{label}</span>
      <Input {...props} className="h-10" />
    </label>
  )
}
