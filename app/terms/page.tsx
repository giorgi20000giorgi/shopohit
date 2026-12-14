import type { Metadata } from "next"
import { InfoPage } from "@/components/info-page"

export const metadata: Metadata = {
  title: "წესები და პირობები",
}

export default function TermsPage() {
  return <InfoPage page="terms" />
}
