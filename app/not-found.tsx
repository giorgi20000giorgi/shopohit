import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Container } from "@/components/container"

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">გვერდი ვერ მოიძებნა</h1>
      <p className="mt-3 text-sm text-neutral-600">ეს მისამართი არ არსებობს ან პროდუქტი მოხსნილია.</p>
      <Link href="/" className={buttonVariants({ className: "mt-6 h-10 px-5" })}>
        მთავარზე დაბრუნება
      </Link>
    </Container>
  )
}
