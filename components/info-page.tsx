"use client"

import { Container } from "@/components/container"
import { useI18n, usePageTitle } from "@/components/i18n-provider"

export function InfoPage({ page }: { page: "terms" | "shipping" | "privacy" }) {
  const { t } = useI18n()
  const title = t.footer[page]
  usePageTitle(title)

  return (
    <Container className="py-12 lg:py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
    </Container>
  )
}
