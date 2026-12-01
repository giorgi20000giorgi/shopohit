"use client"

import { Mail, MapPin, Phone } from "lucide-react"
import { ContactForm } from "@/components/contact-form"
import { Container } from "@/components/container"
import { useI18n, usePageTitle } from "@/components/i18n-provider"

export function ContactView() {
  const { t } = useI18n()
  usePageTitle(t.contact.title)

  return (
    <Container className="py-12 lg:py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{t.contact.title}</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600">{t.contact.intro}</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <ul className="space-y-4 text-sm">
          <li className="flex items-start gap-3">
            <Mail className="mt-0.5 size-4" />
            <a href="mailto:hello@shopohit.com" className="hover:underline">
              hello@shopohit.com
            </a>
          </li>
          <li className="flex items-start gap-3">
            <Phone className="mt-0.5 size-4" />
            <a href="tel:+995322000000" className="hover:underline">
              +995 32 2 00 00 00
            </a>
          </li>
          <li className="flex items-start gap-3">
            <MapPin className="mt-0.5 size-4" />
            <span>{t.contact.place}</span>
          </li>
        </ul>
        <div className="rounded-3xl border border-neutral-200 p-6">
          <ContactForm />
        </div>
      </div>
    </Container>
  )
}
