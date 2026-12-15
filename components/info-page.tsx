"use client"

import { Container } from "@/components/container"
import { useI18n, usePageTitle } from "@/components/i18n-provider"

export function InfoPage({ page }: { page: "terms" | "shipping" | "privacy" }) {
  const { t } = useI18n()
  const title = t.footer[page]
  usePageTitle(title)

  return (
    <Container className="py-12 lg:py-16">
      <h1 className="max-w-3xl text-3xl font-semibold tracking-tight">{title}</h1>
      {page === "terms" ? (
        <div className="mt-10 max-w-3xl space-y-10">
          {t.termsPage.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
              <div className="mt-4 space-y-4 text-sm leading-7 text-neutral-700">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}
      {page === "shipping" ? (
        <div className="mt-10 max-w-3xl space-y-10">
          {t.shippingPage.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
              <div className="mt-4 space-y-4 text-sm leading-7 text-neutral-700">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}
      {page === "privacy" ? (
        <div className="mt-10 max-w-3xl space-y-10">
          {t.privacyPage.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
              <div className="mt-4 space-y-4 text-sm leading-7 text-neutral-700">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </Container>
  )
}
