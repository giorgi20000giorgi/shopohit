import type { Metadata } from "next"
import { ContactView } from "@/components/contact-view"

export const metadata: Metadata = {
  title: "კონტაქტი",
}

export default function ContactPage() {
  return <ContactView />
}
