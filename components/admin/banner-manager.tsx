"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react"
import { BannerCopy, type BannerCopyFields } from "@/components/banner-copy"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createBanner, removeBanner, saveBannerText, shiftBanner, toggleBanner } from "@/lib/banners/actions"
import { bannerTextColors, type BannerTextColor } from "@/lib/banners/colors"
import { bannerPlaces, type BannerPlace } from "@/lib/banners/place"
import type { Banner } from "@/lib/banners/store"

const errors: Record<string, string> = {
  file: "ფაილი აირჩიე.",
  name: "ბანერის სახელი ჩაწერე.",
  type: "ფაილი უნდა იყოს jpg, png, webp, gif, mp4 ან webm.",
  size: "ფაილი ძალიან დიდია. მაქსიმუმ 25 მბ.",
  link: "ლინკი უნდა იყოს საიტის მისამართი, მაგალითად /product/... ან https://.",
  missing: "ბანერი ვერ მოიძებნა.",
}

const sizeHint = "რეკომენდებული ზომა: 1600×900 px (16:9 პროპორცია — ერთნაირად ერგება კომპიუტერსა და ტელეფონს); სუფთა ფოტო/ანიმაცია ტექსტის გარეშე; MP4/GIF — მაქს. 5–8 წამი (5 MB-მდე)"

type Draft = { name: string; href: string } & BannerCopyFields

const freshCopy: BannerCopyFields = {
  title: "",
  titleColor: "white",
  titlePlace: "center",
  titleSize: 48,
  subtitle: "",
  subtitleColor: "white",
  subtitlePlace: "bottom-center",
  subtitleSize: 24,
  button: "",
  buttonColor: "black",
  buttonBg: "white",
  buttonPlace: "bottom-right",
  buttonSize: 18,
}

function draftOf(banner: Banner): Draft {
  return {
    name: banner.name,
    href: banner.href,
    title: banner.title,
    titleColor: banner.titleColor,
    titlePlace: banner.titlePlace,
    titleSize: banner.titleSize,
    subtitle: banner.subtitle,
    subtitleColor: banner.subtitleColor,
    subtitlePlace: banner.subtitlePlace,
    subtitleSize: banner.subtitleSize,
    button: banner.button,
    buttonColor: banner.buttonColor,
    buttonBg: banner.buttonBg,
    buttonPlace: banner.buttonPlace,
    buttonSize: banner.buttonSize,
  }
}

function ColorSwatches({ label = "ტექსტის ფერი", value, disabled, onChange }: { label?: string; value: string; disabled: boolean; onChange: (color: BannerTextColor) => void }) {
  return (
    <div className="grid gap-2 text-sm text-neutral-700">
      {label}
      <div className="flex items-center gap-3">
        {bannerTextColors.map((color) => {
          const selected = value === color.id
          return (
            <button
              key={color.id}
              type="button"
              aria-label={color.label}
              aria-pressed={selected}
              disabled={disabled}
              title={color.label}
              onClick={() => onChange(color.id)}
              className={`size-8 rounded-full ${color.id === "white" ? "border border-neutral-300" : "border border-transparent"} ${selected ? "ring-2 ring-neutral-900 ring-offset-2" : ""}`}
              style={{ backgroundColor: color.hex }}
            />
          )
        })}
      </div>
    </div>
  )
}

function PlaceGrid({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (place: BannerPlace) => void }) {
  return (
    <div className="grid gap-2 text-sm text-neutral-700">
      ტექსტის ადგილი
      <div className="grid w-fit grid-cols-3 gap-1.5">
        {bannerPlaces.map((place) => {
          const selected = value === place.id
          return (
            <button
              key={place.id}
              type="button"
              aria-label={place.label}
              aria-pressed={selected}
              title={place.label}
              disabled={disabled}
              onClick={() => onChange(place.id)}
              className={`size-8 rounded-md border ${selected ? "border-neutral-900 bg-neutral-900" : "border-neutral-300 bg-white"}`}
            />
          )
        })}
      </div>
    </div>
  )
}

function SizeControl({ value, disabled, onChange }: { value: number; disabled: boolean; onChange: (size: number) => void }) {
  return (
    <div className="grid gap-2 text-sm text-neutral-700">
      შრიფტის ზომა
      <div className="flex items-center gap-2">
        <button type="button" aria-label="დაპატარავება" disabled={disabled || value <= 12} onClick={() => onChange(Math.max(12, value - 2))} className="size-8 rounded-md border border-neutral-300 bg-white disabled:opacity-40">
          −
        </button>
        <span className="w-14 text-center">{value}px</span>
        <button type="button" aria-label="გაზრდა" disabled={disabled || value >= 80} onClick={() => onChange(Math.min(80, value + 2))} className="size-8 rounded-md border border-neutral-300 bg-white disabled:opacity-40">
          +
        </button>
      </div>
    </div>
  )
}

function StyleControls({
  kind,
  color,
  bg,
  place,
  size,
  disabled,
  onColor,
  onBg,
  onPlace,
  onSize,
}: {
  kind: "title" | "subtitle" | "button"
  color: string
  bg?: string
  place: string
  size: number
  disabled: boolean
  onColor: (color: BannerTextColor) => void
  onBg?: (color: BannerTextColor) => void
  onPlace: (place: BannerPlace) => void
  onSize: (size: number) => void
}) {
  return (
    <div className="grid gap-3 rounded-2xl bg-neutral-50 p-3">
      <ColorSwatches value={color} disabled={disabled} onChange={onColor} />
      {kind === "button" && onBg ? <ColorSwatches label="ფონის ფერი" value={bg || "white"} disabled={disabled} onChange={onBg} /> : null}
      <PlaceGrid value={place} disabled={disabled} onChange={onPlace} />
      <SizeControl value={size} disabled={disabled} onChange={onSize} />
      <input type="hidden" name={`${kind}Color`} value={color} />
      {kind === "button" ? <input type="hidden" name="buttonBg" value={bg} /> : null}
      <input type="hidden" name={`${kind}Place`} value={place} />
      <input type="hidden" name={`${kind}Size`} value={size} />
    </div>
  )
}

function CopyPreview({ src, kind, copy }: { src: string; kind: "image" | "video" | ""; copy: BannerCopyFields }) {
  return (
    <div className="grid gap-2 text-sm text-neutral-700">
      გადახედვა
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-neutral-200" style={{ containerType: "inline-size" }}>
        {src && kind === "video" ? <video src={src} className="absolute inset-0 size-full object-cover" muted playsInline preload="metadata" /> : null}
        {src && kind !== "video" ? <img src={src} alt="" className="absolute inset-0 size-full object-cover" /> : null}
        <BannerCopy copy={copy} button={Boolean(copy.button)} />
      </div>
    </div>
  )
}

function Preview({ banner }: { banner: Banner }) {
  if (banner.kind === "video") {
    return <video src={banner.file} muted playsInline preload="metadata" className="h-full w-full object-cover" />
  }
  return <img src={banner.file} alt="" className="h-full w-full object-cover" />
}

export function BannerManager({ banners }: { banners: Banner[] }) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const [copy, setCopy] = useState<BannerCopyFields>(freshCopy)
  const [shot, setShot] = useState("")
  const [shotKind, setShotKind] = useState<"image" | "video" | "">("")
  const shotUrl = useRef("")
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => Object.fromEntries(banners.map((banner) => [banner.id, draftOf(banner)])))

  useEffect(() => {
    setDrafts(Object.fromEntries(banners.map((banner) => [banner.id, draftOf(banner)])))
  }, [banners])

  useEffect(() => {
    return () => {
      if (shotUrl.current) URL.revokeObjectURL(shotUrl.current)
    }
  }, [])

  function clearShot() {
    if (shotUrl.current) URL.revokeObjectURL(shotUrl.current)
    shotUrl.current = ""
    setShot("")
    setShotKind("")
  }

  function run(work: () => Promise<{ ok: boolean; error?: string }>) {
    startTransition(async () => {
      const result = await work()
      if (!result.ok) {
        setError(errors[result.error || ""] || "ვერ შესრულდა.")
        return
      }
      setError("")
      router.refresh()
    })
  }

  return (
    <div className="mt-6 grid gap-6">
      <form
        ref={formRef}
        className="grid gap-3 rounded-3xl border border-neutral-200 bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          run(async () => {
            const result = await createBanner(data)
            if (result.ok) {
              formRef.current?.reset()
              setCopy(freshCopy)
              clearShot()
            }
            return result
          })
        }}
      >
        <p className="text-sm font-medium">ახალი ბანერი</p>
        <label className="grid gap-2 text-sm text-neutral-700">
          ბანერის სახელი (მხოლოდ ადმინისთვის)
          <Input name="name" required maxLength={80} disabled={pending} className="h-11" />
        </label>
        <label className="grid gap-2 text-sm text-neutral-700">
          ბანერის სათაური (არასავალდებულო)
          <Input name="title" value={copy.title} maxLength={120} disabled={pending} className="h-11" onChange={(event) => setCopy((current) => ({ ...current, title: event.target.value }))} />
        </label>
        <StyleControls
          kind="title"
          color={copy.titleColor}
          place={copy.titlePlace}
          size={copy.titleSize}
          disabled={pending}
          onColor={(titleColor) => setCopy((current) => ({ ...current, titleColor }))}
          onPlace={(titlePlace) => setCopy((current) => ({ ...current, titlePlace }))}
          onSize={(titleSize) => setCopy((current) => ({ ...current, titleSize }))}
        />
        <label className="grid gap-2 text-sm text-neutral-700">
          ქვესათაური (არასავალდებულო)
          <Input name="subtitle" value={copy.subtitle} maxLength={200} disabled={pending} className="h-11" onChange={(event) => setCopy((current) => ({ ...current, subtitle: event.target.value }))} />
        </label>
        <StyleControls
          kind="subtitle"
          color={copy.subtitleColor}
          place={copy.subtitlePlace}
          size={copy.subtitleSize}
          disabled={pending}
          onColor={(subtitleColor) => setCopy((current) => ({ ...current, subtitleColor }))}
          onPlace={(subtitlePlace) => setCopy((current) => ({ ...current, subtitlePlace }))}
          onSize={(subtitleSize) => setCopy((current) => ({ ...current, subtitleSize }))}
        />
        <label className="grid gap-2 text-sm text-neutral-700">
          ღილაკის წარწერა (არასავალდებულო)
          <Input name="button" value={copy.button} placeholder="ნახვა ან ყიდვა" maxLength={40} disabled={pending} className="h-11" onChange={(event) => setCopy((current) => ({ ...current, button: event.target.value }))} />
        </label>
        <StyleControls
          kind="button"
          color={copy.buttonColor}
          bg={copy.buttonBg}
          place={copy.buttonPlace}
          size={copy.buttonSize}
          disabled={pending}
          onColor={(buttonColor) => setCopy((current) => ({ ...current, buttonColor }))}
          onBg={(buttonBg) => setCopy((current) => ({ ...current, buttonBg }))}
          onPlace={(buttonPlace) => setCopy((current) => ({ ...current, buttonPlace }))}
          onSize={(buttonSize) => setCopy((current) => ({ ...current, buttonSize }))}
        />
        <label className="grid gap-2 text-sm text-neutral-700">
          ფაილი
          <Input
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
            required
            disabled={pending}
            className="h-11 pt-2"
            onChange={(event) => {
              const file = event.target.files?.[0]
              clearShot()
              if (!file) return
              const url = URL.createObjectURL(file)
              shotUrl.current = url
              setShot(url)
              setShotKind(file.type.startsWith("video/") ? "video" : "image")
            }}
          />
          <span className="text-xs leading-5 text-neutral-500">{sizeHint}</span>
        </label>
        <label className="grid gap-2 text-sm text-neutral-700">
          ლინკი (არასავალდებულო)
          <Input name="href" placeholder="/product/... ან /catalog" maxLength={2000} disabled={pending} className="h-11" />
        </label>
        <CopyPreview src={shot} kind={shotKind} copy={copy} />
        <Button type="submit" className="h-11" disabled={pending}>
          ბანერის დამატება
        </Button>
      </form>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {banners.length === 0 ? (
        <p className="text-sm text-neutral-500">ბანერი ჯერ არ არის.</p>
      ) : (
        <ul className="grid gap-3">
          {banners.map((banner, index) => (
            <li key={banner.id} className="grid gap-3 rounded-3xl border border-neutral-200 bg-white p-4 sm:grid-cols-[9rem_1fr]">
              <div className="h-24 overflow-hidden rounded-2xl bg-neutral-100">
                <Preview banner={banner} />
              </div>
              <div className="grid gap-2">
                <p className="text-sm font-medium">{banner.name || "უსახელო ბანერი"}</p>
                {(() => {
                  const draft = drafts[banner.id] ?? draftOf(banner)
                  const change = (patch: Partial<Draft>) => setDrafts((current) => ({ ...current, [banner.id]: { ...draft, ...patch } }))
                  return (
                    <>
                      <label className="grid gap-1 text-sm text-neutral-700">
                        ბანერის სახელი (მხოლოდ ადმინისთვის)
                        <Input value={draft.name} maxLength={80} disabled={pending} className="h-11" onChange={(event) => change({ name: event.target.value })} />
                      </label>
                      <label className="grid gap-1 text-sm text-neutral-700">
                        ბანერის სათაური (არასავალდებულო)
                        <Input value={draft.title} maxLength={120} disabled={pending} className="h-11" onChange={(event) => change({ title: event.target.value })} />
                      </label>
                      <StyleControls kind="title" color={draft.titleColor} place={draft.titlePlace} size={draft.titleSize} disabled={pending} onColor={(titleColor) => change({ titleColor })} onPlace={(titlePlace) => change({ titlePlace })} onSize={(titleSize) => change({ titleSize })} />
                      <label className="grid gap-1 text-sm text-neutral-700">
                        ქვესათაური (არასავალდებულო)
                        <Input value={draft.subtitle} maxLength={200} disabled={pending} className="h-11" onChange={(event) => change({ subtitle: event.target.value })} />
                      </label>
                      <StyleControls kind="subtitle" color={draft.subtitleColor} place={draft.subtitlePlace} size={draft.subtitleSize} disabled={pending} onColor={(subtitleColor) => change({ subtitleColor })} onPlace={(subtitlePlace) => change({ subtitlePlace })} onSize={(subtitleSize) => change({ subtitleSize })} />
                      <label className="grid gap-1 text-sm text-neutral-700">
                        ღილაკის წარწერა (არასავალდებულო)
                        <Input value={draft.button} maxLength={40} disabled={pending} className="h-11" onChange={(event) => change({ button: event.target.value })} />
                      </label>
                      <StyleControls kind="button" color={draft.buttonColor} bg={draft.buttonBg} place={draft.buttonPlace} size={draft.buttonSize} disabled={pending} onColor={(buttonColor) => change({ buttonColor })} onBg={(buttonBg) => change({ buttonBg })} onPlace={(buttonPlace) => change({ buttonPlace })} onSize={(buttonSize) => change({ buttonSize })} />
                      <label className="grid gap-1 text-sm text-neutral-700">
                        ლინკი
                        <Input value={draft.href} maxLength={2000} disabled={pending} className="h-11" onChange={(event) => change({ href: event.target.value })} />
                      </label>
                      <CopyPreview src={banner.file} kind={banner.kind} copy={draft} />
                    </>
                  )
                })()}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-neutral-500">{banner.active ? "ჩართულია" : "გამორთულია"}</span>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10"
                    disabled={pending || JSON.stringify(drafts[banner.id] ?? draftOf(banner)) === JSON.stringify(draftOf(banner))}
                    onClick={() => run(() => saveBannerText(banner.id, drafts[banner.id] ?? draftOf(banner)))}
                  >
                    შენახვა
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10"
                    disabled={pending}
                    onClick={() => run(() => toggleBanner(banner.id, !banner.active))}
                  >
                    {banner.active ? "გამორთვა" : "ჩართვა"}
                  </Button>
                  <Button type="button" variant="outline" className="h-10 px-3" disabled={pending || index === 0} onClick={() => run(() => shiftBanner(banner.id, "up"))} aria-label="ზემოთ">
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 px-3"
                    disabled={pending || index === banners.length - 1}
                    onClick={() => run(() => shiftBanner(banner.id, "down"))}
                    aria-label="ქვემოთ"
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 px-3 text-red-600"
                    disabled={pending}
                    aria-label="წაშლა"
                    onClick={() => {
                      if (!window.confirm("წავშალო ეს ბანერი?")) return
                      run(() => removeBanner(banner.id))
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
