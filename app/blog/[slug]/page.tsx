import type { Metadata } from "next"
import { Suspense } from "react"
import { BlogPostView } from "@/components/blog-post-view"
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

export default function BlogPostPage({ params }: BlogPageProps) {
  return (
    <Suspense>
      <BlogPostContent params={params} />
    </Suspense>
  )
}

async function BlogPostContent({ params }: BlogPageProps) {
  const { slug } = await params
  return <BlogPostView slug={slug} />
}
