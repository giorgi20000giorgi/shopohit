import type { Metadata } from "next"
import { InfoPage } from "@/components/info-page"

export const metadata: Metadata = {
  title: "მიწოდება და დაბრუნება",
}

export default function ShippingReturnsPage() {
  return <InfoPage page="shipping" />
}
