import type { Metadata } from "next"
import { Mail, MapPin, Phone } from "lucide-react"
import { ContactForm } from "@/components/contact-form"
import { Container } from "@/components/container"

export const metadata: Metadata = {
  title: "კონტაქტი",
}

export default function ContactPage() {
  return (
    <Container className="py-12 lg:py-16">
      <h1 className="text-3xl font-semibold tracking-tight">კონტაქტი</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600">
        კითხვა გაქვთ შეკვეთაზე, ზომაზე ან გადამზიდზე? მოგვწერეთ და სამუშაო დღეს გიპასუხებთ.
      </p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <ul className="space-y-4 text-sm">
          <li className="flex items-start gap-3">
            <Mail className="mt-0.5 size-4" />
            <a href="mailto:hello@onestore.com" className="hover:underline">
              hello@onestore.com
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
            <span>თბილისი, საქართველო</span>
          </li>
        </ul>
        <div className="rounded-3xl border border-neutral-200 p-6">
          <ContactForm />
        </div>
      </div>
    </Container>
  )
}
