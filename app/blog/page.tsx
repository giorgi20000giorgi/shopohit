import type { Metadata } from "next"
import { BlogView } from "@/components/blog-view"

export const metadata: Metadata = {
  title: "ბლოგი",
}

export default function BlogPage() {
  return <BlogView />
}
