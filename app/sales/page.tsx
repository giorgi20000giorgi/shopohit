import type { Metadata } from "next"
import { SalesView } from "@/components/sales-view"

export const metadata: Metadata = {
  title: "აქციები",
}

export default function SalesPage() {
  return <SalesView />
}
