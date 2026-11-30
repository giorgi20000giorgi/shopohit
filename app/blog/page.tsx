import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Container } from "@/components/container"
import { posts } from "@/lib/data"

export const metadata: Metadata = {
  title: "ბლოგი",
}

export default function BlogPage() {
  return (
    <Container className="py-12 lg:py-16">
      <h1 className="text-3xl font-semibold tracking-tight">ბლოგი</h1>
      <p className="mt-2 max-w-xl text-sm text-neutral-600">
        მოკლე ჩანაწერები შეკვეთაზე, სეზონზე და იმაზე, როგორ ვამოწმებთ ორიგინალს.
      </p>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {posts.map((post) => (
          <Link key={post.slug} href={`/blog/${post.slug}`} className="group">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#f3f4f6]">
              <Image
                src={post.image}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <p className="mt-3 text-xs text-neutral-500">{post.date}</p>
            <h2 className="mt-1 text-base font-medium group-hover:underline">{post.title}</h2>
            <p className="mt-1 text-sm leading-6 text-neutral-600">{post.excerpt}</p>
          </Link>
        ))}
      </div>
    </Container>
  )
}
