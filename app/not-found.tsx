"use client"

import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Container } from "@/components/container"
import { useI18n, usePageTitle } from "@/components/i18n-provider"

export default function NotFound() {
  const { t } = useI18n()
  usePageTitle(t.notFound.title)

  return (
    <Container className="py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">{t.notFound.title}</h1>
      <p className="mt-3 text-sm text-neutral-600">{t.notFound.body}</p>
      <Link href="/" className={buttonVariants({ className: "mt-6 h-10 px-5" })}>
        {t.notFound.home}
      </Link>
    </Container>
  )
}
