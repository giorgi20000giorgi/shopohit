"use client"

import { useActionState, useEffect, useRef, useState, type ComponentProps } from "react"
import { useRouter } from "next/navigation"
import { useFormStatus } from "react-dom"
import { PlaceFields } from "@/components/admin/place-fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { addCountry, addForwarder, deleteForwarder, setCountryVisibility, updateCountry, updateForwarder } from "@/lib/countries/actions"
import { initialActionState, type Country } from "@/lib/countries/types"
import { cn } from "cn"

export function CountriesManager({ countries }: { countries: Country[] }) {
  const visibleCount = countries.filter((country) => country.visible).length

  return (
    <div className="grid gap-6">
      <AddCountryForm />
      {countries.length === 0 ? (
        <p className="text-sm text-neutral-500">ჯერ ქვეყანა არ არის დამატებული.</p>
      ) : (
        <ul className="grid gap-4">
          {countries.map((country) => (
            <li key={country.id}>
              <CountryCard country={country} />
            </li>
          ))}
        </ul>
      )}
      {countries.length > 0 && visibleCount === 0 && (
        <p className="text-sm text-neutral-500">საჯარო საიტზე არც ერთი ენა არ ჩანს.</p>
      )}
    </div>
  )
}

function AddCountryForm() {
  const router = useRouter()
  const [state, action, pending] = useActionState(addCountry, initialActionState)
  const [formKey, setFormKey] = useState(0)
  const handled = useRef(state)

  useEffect(() => {
    if (!state.ok || handled.current === state) return
    handled.current = state
    setFormKey((key) => key + 1)
    router.refresh()
  }, [state, router])

  return (
    <section className="rounded-3xl border border-neutral-200 p-4 sm:p-5">
      <h2 className="text-base font-semibold">ახალი ქვეყანა</h2>
      <form key={formKey} action={action} className="mt-4 grid gap-4">
        <CountryFields />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <div>
          <Button type="submit" disabled={pending} className="h-10 px-4">
            {pending ? "ემატება..." : "დამატება"}
          </Button>
        </div>
      </form>
    </section>
  )
}

function CountryCard({ country }: { country: Country }) {
  const router = useRouter()
  const [state, action, pending] = useActionState(updateCountry, initialActionState)
  const handled = useRef(state)

  useEffect(() => {
    if (!state.ok || handled.current === state) return
    handled.current = state
    router.refresh()
  }, [state, router])

  return (
    <article className="rounded-3xl border border-neutral-200 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold tracking-wide">{country.code}</p>
        <form action={setCountryVisibility}>
          <input type="hidden" name="id" value={country.id} />
          <input type="hidden" name="visible" value={country.visible ? "false" : "true"} />
          <VisibilityButton visible={country.visible} />
        </form>
      </div>
      <form action={action} className="mt-4 grid gap-4">
        <input type="hidden" name="id" value={country.id} />
        <CountryFields country={country} />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.ok && <p className="text-sm text-neutral-500">შენახულია</p>}
        <div>
          <Button type="submit" disabled={pending} className="h-10 px-4">
            {pending ? "ინახება..." : "შენახვა"}
          </Button>
        </div>
      </form>
      <Forwarders countryId={country.id} forwarders={country.forwarders} />
    </article>
  )
}

function Forwarders({ countryId, forwarders }: { countryId: string; forwarders: Country["forwarders"] }) {
  return (
    <div className="mt-6 border-t border-neutral-200 pt-5">
      <h3 className="text-sm font-semibold">გადამზიდი კომპანიები</h3>
      <p className="mt-1 text-sm leading-6 text-neutral-500">
        Checkout-ზე კლიენტი ამ სიიდან აირჩევს კომპანიას და ჩაწერს მხოლოდ ოთახის ნომერს. საწყობის მისამართი აქ იწერება.
        განედი, გრძედი და Place ID მისამართიდან თავისით ივსება და შეკვეთაზე ასლის სახით ჩაიწერება, რომ რუკამ მარშრუტი აქედან წაიკითხოს.
        ინგლისურ ქვეყანაზე სიაში ყველა ქვეყნის კომპანია ერთად გამოჩნდება. ინფო, გაფრთხილება და რეგისტრაციის ლინკი
        checkout-ის ბარათზე ჩანს. ცარიელი ველი იქ არ გამოჩნდება.
      </p>
      {forwarders.length > 0 ? (
        <ul className="mt-4 grid gap-3">
          {forwarders.map((forwarder) => (
            <li key={forwarder.id}>
              <ForwarderCard countryId={countryId} forwarder={forwarder} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-neutral-500">ჯერ კომპანია არ არის.</p>
      )}
      <AddForwarderForm countryId={countryId} />
    </div>
  )
}

function AddForwarderForm({ countryId }: { countryId: string }) {
  const router = useRouter()
  const [state, action, pending] = useActionState(addForwarder, initialActionState)
  const [formKey, setFormKey] = useState(0)
  const handled = useRef(state)

  useEffect(() => {
    if (!state.ok || handled.current === state) return
    handled.current = state
    setFormKey((key) => key + 1)
    router.refresh()
  }, [state, router])

  return (
    <form key={formKey} action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="countryId" value={countryId} />
      <ForwarderFields />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div>
        <Button type="submit" disabled={pending} className="h-10 px-4">
          {pending ? "ემატება..." : "კომპანიის დამატება"}
        </Button>
      </div>
    </form>
  )
}

function ForwarderCard({ countryId, forwarder }: { countryId: string; forwarder: Country["forwarders"][number] }) {
  const router = useRouter()
  const [state, action, pending] = useActionState(updateForwarder, initialActionState)
  const handled = useRef(state)

  useEffect(() => {
    if (!state.ok || handled.current === state) return
    handled.current = state
    router.refresh()
  }, [state, router])

  return (
    <div className="rounded-2xl border border-neutral-200 p-3">
      <form action={action} className="grid gap-3">
        <input type="hidden" name="countryId" value={countryId} />
        <input type="hidden" name="forwarderId" value={forwarder.id} />
        <ForwarderFields forwarder={forwarder} />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending} className="h-10 px-4">
            {pending ? "ინახება..." : "შენახვა"}
          </Button>
        </div>
      </form>
      <form action={deleteForwarder} className="mt-2">
        <input type="hidden" name="countryId" value={countryId} />
        <input type="hidden" name="forwarderId" value={forwarder.id} />
        <DeleteForwarderButton />
      </form>
    </div>
  )
}

function DeleteForwarderButton() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="h-10 px-1 text-sm text-red-600 hover:underline disabled:opacity-50">
      {pending ? "იშლება..." : "წაშლა"}
    </button>
  )
}

function ForwarderFields({ forwarder }: { forwarder?: Country["forwarders"][number] }) {
  return (
    <div className="grid gap-3">
      <PlaceFields place={forwarder} nameLabel="კომპანიის სახელი" namePlaceholder="Inex" />
      <Field
        label="ინფო (?)"
        name="info"
        defaultValue={forwarder?.info}
        placeholder="კითხვის ნიშანზე ჩანს"
        maxLength={400}
      />
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-neutral-700">გაფრთხილება</span>
        <textarea
          name="warning"
          defaultValue={forwarder?.warning}
          placeholder="კომპანიის ბარათზე ჩანს"
          maxLength={400}
          rows={3}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
        />
      </label>
      <Field
        label="რეგისტრაციის ლინკი"
        name="registerUrl"
        defaultValue={forwarder?.registerUrl}
        placeholder="https://"
        maxLength={300}
        inputMode="url"
      />
      <Field
        label="ლინკის ტექსტი"
        name="registerLabel"
        defaultValue={forwarder?.registerLabel}
        placeholder="არ გაქვს ოთახის ნომერი? დარეგისტრირდი აქ"
        maxLength={80}
      />
    </div>
  )
}

function VisibilityButton({ visible }: { visible: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      role="switch"
      aria-checked={visible}
      aria-label={visible ? "დამალვა" : "ჩვენება"}
      className="inline-flex items-center gap-2 rounded-full py-1 pr-1 pl-3 text-sm text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
    >
      <span>{visible ? "ჩანს" : "დამალული"}</span>
      <span className={cn("relative h-6 w-11 rounded-full transition", visible ? "bg-neutral-950" : "bg-neutral-300")}>
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white transition",
            visible ? "left-5" : "left-0.5",
          )}
        />
      </span>
    </button>
  )
}

function CountryFields({ country }: { country?: Country }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="ქვეყნის სახელი" name="name" defaultValue={country?.name} placeholder="საქართველო" required />
      <Field
        label="ქვეყნის კოდი"
        name="code"
        defaultValue={country?.code}
        placeholder="GE"
        required
        maxLength={2}
        autoCapitalize="characters"
        className="uppercase"
      />
      <Field
        label="ენის სახელი"
        name="languageName"
        defaultValue={country?.languageName}
        placeholder="ქართული"
        required
      />
      <Field
        label="ენის კოდი"
        name="languageCode"
        defaultValue={country?.languageCode}
        placeholder="ka"
        required
        maxLength={8}
        autoCapitalize="none"
        className="lowercase"
      />
      <Field
        label="ვალუტის კოდი"
        name="currencyCode"
        defaultValue={country?.currencyCode}
        placeholder="GEL"
        required
        maxLength={3}
        autoCapitalize="characters"
        className="uppercase"
      />
      <Field
        label="ვალუტის სიმბოლო"
        name="currencySymbol"
        defaultValue={country?.currencySymbol}
        placeholder="₾"
        required
        maxLength={4}
      />
      <RateNote country={country} />
    </div>
  )
}

function RateNote({ country }: { country?: Country }) {
  if (!country) {
    return (
      <p className="sm:col-span-2 text-sm text-neutral-500">კურსი ავტომატურად დაითვლება შენახვის შემდეგ.</p>
    )
  }
  const rate = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(country.usdRate)
  return (
    <div className="sm:col-span-2 rounded-2xl bg-neutral-50 px-3 py-3 text-sm text-neutral-600">
      <p>
        ავტომატური კურსი: 1 USD = {rate} {country.currencyCode}
      </p>
      <p className="mt-1">ბოლო განახლება: {formatRateUpdated(country.lastRateUpdated)}</p>
    </div>
  )
}

function formatRateUpdated(value: string | undefined) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tbilisi",
  }).format(date)
}

function Field({ label, className, ...props }: { label: string } & ComponentProps<typeof Input>) {
  return (
    <label className={cn("grid gap-1.5 text-sm", className)}>
      <span className="font-medium text-neutral-700">{label}</span>
      <Input {...props} className="h-10" />
    </label>
  )
}
