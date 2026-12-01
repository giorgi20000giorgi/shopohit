"use client"

import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Container } from "@/components/container"
import { useI18n, usePageTitle } from "@/components/i18n-provider"

export function BlogPostView({ slug }: { slug: string }) {
  const { t, posts } = useI18n()
  const post = posts.find((item) => item.slug === slug)
  usePageTitle(post?.title ?? t.blog.title)
  if (!post) notFound()

  return (
    <Container className="py-12 lg:py-16">
      <Link href="/blog" className="text-sm text-neutral-500 hover:text-neutral-950">
        {t.blog.title}
      </Link>
      <p className="mt-4 text-sm text-neutral-500">{post.date}</p>
      <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">{post.title}</h1>
      <div className="relative mt-8 aspect-[16/8] overflow-hidden rounded-3xl bg-[#f3f4f6]">
        <Image src={post.image} alt="" fill priority sizes="100vw" className="object-cover" />
      </div>
      <div className="mt-8 max-w-2xl space-y-4 text-sm leading-7 text-neutral-700">
        {post.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </Container>
  )
}
