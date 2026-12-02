"use client"

import { useActionState, useEffect, useRef, useState, type ComponentProps } from "react"
import { useRouter } from "next/navigation"
import { useFormStatus } from "react-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { addCountry, setCountryVisibility, updateCountry } from "@/lib/countries/actions"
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
    </article>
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
      <Field
        label="კურსი (1 USD = )"
        name="usdRate"
        defaultValue={country ? String(country.usdRate) : ""}
        placeholder="2.70"
        required
        inputMode="decimal"
        className="sm:col-span-2"
      />
    </div>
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
