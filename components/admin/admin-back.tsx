import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"

export function AdminBack({ href = "/admin" }: { href?: "/" | "/admin" | "/admin/products" | "/admin/scanners" }) {
  return (
    <Link href={href} className={buttonVariants({ variant: "outline", className: "h-10 px-3" })}>
      <ArrowLeft />
      უკან
    </Link>
  )
}
