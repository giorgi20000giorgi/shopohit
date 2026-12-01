"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/components/i18n-provider"

export function ContactForm() {
  const { t } = useI18n()
  const [sent, setSent] = useState(false)

  if (sent) {
    return (
      <div className="rounded-2xl bg-[#f4f4f5] px-6 py-10">
        <p className="text-base font-medium">{t.contact.sentTitle}</p>
        <p className="mt-2 text-sm text-neutral-600">{t.contact.sentBody}</p>
      </div>
    )
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        setSent(true)
      }}
    >
      <Field label={t.contact.name} name="name" required />
      <Field label={t.contact.email} name="email" type="email" required />
      <label className="block text-sm font-medium">
        {t.contact.message}
        <textarea
          name="message"
          required
          rows={5}
          className="mt-1.5 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
      <Button type="submit" className="h-11 px-6">
        {t.contact.send}
      </Button>
    </form>
  )
}

function Field({
  label,
  name,
  type = "text",
  required,
}: {
  label: string
  name: string
  type?: string
  required?: boolean
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <Input name={name} type={type} required={required} className="mt-1.5 h-10" />
    </label>
  )
}
