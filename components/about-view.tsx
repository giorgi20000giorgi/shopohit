"use client"

import { Container } from "@/components/container"
import { useI18n, usePageTitle } from "@/components/i18n-provider"

export function AboutView() {
  const { t } = useI18n()
  usePageTitle(t.about.pageTitle)

  return (
    <Container className="py-12 lg:py-16">
      <p className="text-sm text-neutral-500">{t.about.eyebrow}</p>
      <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">{t.about.heading}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-4 text-sm leading-7 text-neutral-700">
          <p>{t.about.p1}</p>
          <p>{t.about.p2}</p>
          <p>{t.about.p3}</p>
        </div>
        <aside className="h-fit rounded-2xl bg-[#f4f4f5] p-6">
          <h2 className="text-sm font-semibold">{t.about.aside}</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-neutral-700">
            <li>{t.trust.original}</li>
            <li>{t.trust.shipping}</li>
            <li>{t.trust.delivery}</li>
            <li>{t.trust.price}</li>
          </ul>
        </aside>
      </div>
    </Container>
  )
}
