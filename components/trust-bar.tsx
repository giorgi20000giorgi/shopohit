import { BadgeCheck, PackageCheck, Truck } from "lucide-react"
import { Container } from "@/components/container"

const items = [
  { icon: BadgeCheck, text: "100% ორიგინალი ამერიკიდან" },
  { icon: Truck, text: "უფასო მიტანა თქვენს მიერ არჩეულ გადამზიდამდე აშშ-ში" },
  { icon: PackageCheck, text: "გარანტირებული ჩაბარება" },
]

export function TrustBar() {
  return (
    <section className="border-b border-neutral-200 bg-[#f4f4f5]">
      <Container className="grid gap-5 py-5 md:grid-cols-3 md:py-6">
        {items.map((item) => (
          <div key={item.text} className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-neutral-950">
              <item.icon className="size-5" />
            </span>
            <p className="text-sm leading-5 font-medium text-neutral-900">{item.text}</p>
          </div>
        ))}
      </Container>
    </section>
  )
}
