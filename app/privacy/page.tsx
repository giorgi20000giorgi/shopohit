import type { Metadata } from "next"
import { InfoPage } from "@/components/info-page"

export const metadata: Metadata = {
  title: "კონფიდენციალურობა",
}

export default function PrivacyPage() {
  return <InfoPage page="privacy" />
}
