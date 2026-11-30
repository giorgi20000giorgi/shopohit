import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Container } from "@/components/container"
import { posts } from "@/lib/data"

type BlogPageProps = {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return posts.map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = posts.find((item) => item.slug === slug)
  return { title: post?.title ?? "ბლოგი" }
}

export default async function BlogPostPage({ params }: BlogPageProps) {
  const { slug } = await params
  const post = posts.find((item) => item.slug === slug)
  if (!post) notFound()

  return (
    <Container className="py-12 lg:py-16">
      <Link href="/blog" className="text-sm text-neutral-500 hover:text-neutral-950">
        ბლოგი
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
