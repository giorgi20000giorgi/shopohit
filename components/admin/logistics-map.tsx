"use client"

import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import "leaflet/dist/leaflet.css"
import type { LayerGroup, Map as LeafletMap } from "leaflet"
import { navigationUrl } from "@/lib/logistics/navigation"
import { deliverOrders, departForPickup, markAtPackingStation, markPickedUp, type MapActionResult } from "@/lib/orders/map-actions"
import type { MapOrder } from "@/lib/orders/present"
import { orderStatusKa } from "@/lib/orders/status"

type StationPin = {
  name: string
  address: string
  latitude: number
  longitude: number
}

type Pin = {
  key: string
  kind: "store" | "forwarder" | "station"
  name: string
  latitude: number
  longitude: number
  address: string
  orders: MapOrder[]
}

const idleDelivery: MapActionResult = { ok: true, milesRecorded: true }

type LeafletLib = typeof import("leaflet")

function markerLetter(name: string) {
  const char = name.trim().charAt(0).toUpperCase()
  return /^[A-Z0-9]$/.test(char) ? char : "?"
}

function markerIcon(kind: Pin["kind"], name: string, count: number | null, selected: boolean) {
  const fill = kind === "station" ? "#1d4ed8" : kind === "forwarder" ? "#ffffff" : "#111111"
  const text = kind === "forwarder" ? "#111111" : "#ffffff"
  const stroke = selected ? "#f59e0b" : "#ffffff"
  const letter = markerLetter(kind === "station" ? "P" : name)
  const shape =
    kind === "station"
      ? `<rect x="8" y="12" width="36" height="36" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`
      : `<circle cx="26" cy="30" r="18" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`
  const badge =
    count === null
      ? ""
      : `<circle cx="44" cy="12" r="11" fill="#dc2626"/><text x="44" y="16" text-anchor="middle" font-size="12" font-family="Arial,sans-serif" font-weight="700" fill="#ffffff">${count > 99 ? "99" : count}</text>`
  const labelY = kind === "station" ? 35 : 35
  return `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">${shape}<text x="26" y="${labelY}" text-anchor="middle" font-size="16" font-family="Arial,sans-serif" font-weight="700" fill="${text}">${letter}</text>${badge}</svg>`
}

function buildPins(station: StationPin, orders: MapOrder[]): Pin[] {
  const groups = new Map<string, Pin>()
  for (const order of orders) {
    const storeSide = order.progress === "paid" || order.progress === "processing"
    const latitude = storeSide ? order.pickupLat : order.dropoffLat
    const longitude = storeSide ? order.pickupLng : order.dropoffLng
    if (latitude === null || longitude === null) continue
    const key = storeSide ? `store:${order.pickupId}` : `forwarder:${order.dropoffId}`
    const current = groups.get(key)
    if (current) {
      current.orders.push(order)
      continue
    }
    groups.set(key, {
      key,
      kind: storeSide ? "store" : "forwarder",
      name: storeSide ? order.pickupName : order.dropoffName,
      latitude,
      longitude,
      address: storeSide ? order.pickupAddress : order.dropoffAddress,
      orders: [order],
    })
  }
  return [
    {
      key: "station",
      kind: "station",
      name: station.name,
      latitude: station.latitude,
      longitude: station.longitude,
      address: station.address,
      orders: [],
    },
    ...groups.values(),
  ]
}

export function LogisticsMap({ station, orders }: { station: StationPin; orders: MapOrder[] }) {
  const router = useRouter()
  const mapNode = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const leafletRef = useRef<LeafletLib | null>(null)
  const layerRef = useRef<LayerGroup | null>(null)
  const fittedRef = useRef("")
  const [generation, setGeneration] = useState(0)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const pins = useMemo(() => buildPins(station, orders), [station, orders])
  const selectedPin = pins.find((pin) => pin.key === selected) ?? null
  const orderPins = pins.filter((pin) => pin.kind !== "station")
  const signature = pins.map((pin) => `${pin.key}:${pin.orders.length}:${pin.latitude}:${pin.longitude}`).join("|")

  useEffect(() => {
    const element = mapNode.current
    if (!element) return
    let cancelled = false
    let created: LeafletMap | null = null
    void import("leaflet")
      .then((mod) => {
        if (cancelled || mapRef.current) return
        const leaflet = mod as LeafletLib & { default?: LeafletLib }
        const maps = typeof leaflet.map === "function" ? leaflet : leaflet.default
        if (!maps || typeof maps.map !== "function") throw new Error("map")
        created = maps.map(element, { zoomControl: false }).setView([station.latitude, station.longitude], 13)
        maps
          .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          })
          .addTo(created)
        maps.control.zoom({ position: "topright" }).addTo(created)
        mapRef.current = created
        leafletRef.current = maps
        setGeneration((value) => value + 1)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      created?.remove()
      mapRef.current = null
      leafletRef.current = null
      layerRef.current = null
    }
  }, [station.latitude, station.longitude])

  useEffect(() => {
    const map = mapRef.current
    const maps = leafletRef.current
    if (generation === 0 || !map || !maps) return
    layerRef.current?.remove()
    const layer = maps.layerGroup().addTo(map)
    layerRef.current = layer
    const bounds = maps.latLngBounds([])
    for (const pin of pins) {
      const position = maps.latLng(pin.latitude, pin.longitude)
      bounds.extend(position)
      const icon = markerIcon(pin.kind, pin.name, pin.kind === "station" ? null : pin.orders.length, pin.key === selected)
      const marker = maps.marker(position, {
        title: pin.name,
        zIndexOffset: pin.key === selected ? 300 : pin.kind === "station" ? 100 : 200,
        icon: maps.divIcon({
          className: "shopohit-pin",
          html:
            pin.kind === "store"
              ? `<a href="${navigationUrl(pin.latitude, pin.longitude)}" target="_blank" rel="noopener noreferrer">${icon}</a>`
              : icon,
          iconSize: [56, 56],
          iconAnchor: [26, 30],
        }),
      })
      marker.on("click", () => setSelected(pin.key))
      marker.addTo(layer)
    }
    const fitKey = `${generation}:${signature}`
    if (fittedRef.current === fitKey) return
    fittedRef.current = fitKey
    if (orderPins.length === 0) {
      map.setView([station.latitude, station.longitude], 13)
      return
    }
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [64, 64] })
  }, [generation, orderPins.length, pins, selected, signature, station.latitude, station.longitude])

  return (
    <div className="relative mt-6">
      <style>{".leaflet-marker-icon.shopohit-pin{background:none;border:none}"}</style>
      <div ref={mapNode} className="h-[70dvh] min-h-80 w-full overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-100" />
      {failed ? <p className="absolute inset-x-4 top-4 rounded-2xl bg-white px-4 py-3 text-sm text-red-600 shadow">რუკა ვერ ჩაიტვირთა.</p> : null}
      {generation > 0 && orderPins.length === 0 ? (
        <p className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs text-neutral-600 shadow">
          გადახდილი შეკვეთა ჯერ არ არის
        </p>
      ) : null}
      {notice ? (
        <p className="absolute inset-x-3 top-12 rounded-2xl bg-white px-4 py-3 text-sm text-neutral-700 shadow">{notice}</p>
      ) : null}
      {selectedPin ? (
        <PinSheet
          pin={selectedPin}
          onClose={() => setSelected(null)}
          onChanged={(note) => {
            setNotice(note)
            setSelected(null)
            router.refresh()
          }}
        />
      ) : null}
    </div>
  )
}

function PinSheet({
  pin,
  onClose,
  onChanged,
}: {
  pin: Pin
  onClose: () => void
  onChanged: (note: string | null) => void
}) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [pending, startTransition] = useTransition()
  const busy = pending || uploading
  const paid = pin.orders.filter((order) => order.progress === "paid")
  const processing = pin.orders.filter((order) => order.progress === "processing")
  const needsPacking = pin.orders.some((order) => !order.atPackingStation)

  function openMaps() {
    const url = navigationUrl(pin.latitude, pin.longitude)
    const tab = window.open("about:blank", "_blank")
    if (tab) tab.location.href = url
    else window.location.assign(url)
  }

  function depart() {
    const tab = window.open("about:blank", "_blank")
    const url = navigationUrl(pin.latitude, pin.longitude)
    if (paid.length === 0) {
      if (tab) tab.location.href = url
      else window.location.assign(url)
      return
    }
    startTransition(async () => {
      const result = await departForPickup(paid.map((order) => order.id))
      if (!result.ok) {
        tab?.close()
        setError(result.error)
        return
      }
      if (tab) tab.location.href = url
      else window.location.assign(url)
      setError(null)
      router.refresh()
    })
  }

  function pickedUp() {
    startTransition(async () => {
      const result = await markPickedUp(processing.map((order) => order.id))
      if (!result.ok) {
        setError(result.error)
        return
      }
      onChanged(null)
    })
  }

  function parked() {
    startTransition(async () => {
      const result = await markAtPackingStation(pin.orders.filter((order) => !order.atPackingStation).map((order) => order.id))
      if (!result.ok) {
        setError(result.error)
        return
      }
      setError(null)
      router.refresh()
    })
  }

  return (
    <div role="dialog" aria-label={pin.name} className="absolute inset-x-2 bottom-2 z-10 max-h-[75%] overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-4 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{pin.name}</h2>
          <p className="mt-1 text-sm leading-6 text-neutral-600">{pin.address}</p>
        </div>
        <button type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-neutral-200 text-lg">
          ×
        </button>
      </div>
      {pin.orders.length > 0 ? (
        <ul className="mt-4 grid gap-3">
          {pin.orders.map((order) => (
            <li key={order.id} className="rounded-2xl bg-neutral-50 p-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold">{order.id}</p>
                <span className="rounded-full bg-white px-2 py-1 text-xs font-medium">{orderStatusKa(order.progress)}</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                ოთახი {order.roomId}
                {pin.kind === "store" ? ` · გადამზიდი ${order.dropoffName}` : ` · მაღაზია ${order.pickupName}`}
                {order.atPackingStation ? " · Packing Station-შია" : ""}
              </p>
              <ul className="mt-2 grid gap-1 text-sm">
                {order.lines.map((line, index) => (
                  <li key={`${order.id}-${index}`}>
                    <span>
                      {line.brand} {line.name} × {line.qty}
                    </span>
                    {line.optionLabel || line.color ? (
                      <span className="mt-0.5 block text-xs text-neutral-500">{[line.optionLabel, line.color].filter(Boolean).join(" · ")}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-4 grid gap-2">
        {pin.kind === "store" ? (
          <button type="button" disabled={busy} onClick={depart} className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-60">
            მივდივარ ასაღებად
          </button>
        ) : null}
        {pin.kind === "store" && processing.length > 0 ? (
          <button type="button" disabled={busy} onClick={pickedUp} className="h-12 rounded-xl border border-neutral-300 text-sm font-medium disabled:opacity-60">
            ავიღე
          </button>
        ) : null}
        {pin.kind === "forwarder" ? (
          <button type="button" disabled={busy} onClick={openMaps} className="h-12 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-60">
            მივდივარ ჩასაბარებლად
          </button>
        ) : null}
        {pin.kind === "forwarder" && needsPacking ? (
          <button type="button" disabled={busy} onClick={parked} className="h-12 rounded-xl border border-neutral-300 text-sm font-medium disabled:opacity-60">
            მივიტანე Packing Station-ში
          </button>
        ) : null}
        {pin.kind === "forwarder" ? (
          <form
            ref={formRef}
            action={(formData) => {
              setUploading(true)
              startTransition(async () => {
                const result = await deliverOrders(idleDelivery, formData)
                setUploading(false)
                if (!result.ok) {
                  setError(result.error)
                  formRef.current?.reset()
                  return
                }
                onChanged(result.milesRecorded ? null : "სტატუსი შეიცვალა. მილები ამჯერად ვერ ჩაიწერა.")
              })
            }}
          >
            {pin.orders.map((order) => (
              <input key={order.id} type="hidden" name="orderId" value={order.id} />
            ))}
            <label className={`flex h-12 cursor-pointer items-center justify-center rounded-xl bg-neutral-950 text-sm font-medium text-white ${busy ? "pointer-events-none opacity-60" : ""}`}>
              {uploading ? "იტვირთება..." : "ჩაბარების ფოტო"}
              <input
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  if (event.target.files?.length) formRef.current?.requestSubmit()
                }}
              />
            </label>
          </form>
        ) : null}
      </div>
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
    </div>
  )
}
