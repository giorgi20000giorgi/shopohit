import type { Metadata } from "next"
import { Container } from "@/components/container"

export const metadata: Metadata = {
  title: "ჩვენ შესახებ",
}

export default function AboutPage() {
  return (
    <Container className="py-12 lg:py-16">
      <p className="text-sm text-neutral-500">ONESTORE.COM</p>
      <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
        ორიგინალი ბრენდები ამერიკიდან, პირდაპირ თქვენამდე
      </h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-4 text-sm leading-7 text-neutral-700">
          <p>
            ONESTORE.COM მულტიბრენდული ონლაინ მაღაზიაა. ვაგროვებთ ფეხსაცმელს, ტანსაცმელს, ტექნიკას,
            ჩანთებს, საათებსა და პარფიუმერიას იმ ბრენდებიდან, რომლებსაც ყოველდღე ეძებთ: Nike, Apple,
            Coach, Tissot, Dior და სხვები.
          </p>
          <p>
            ყველა ნივთი ორიგინალია და ამერიკის ოფიციალური მაღაზიებიდან მოდის. ფასი დოლარშია, აღწერა
            კი ზუსტად იმას ამბობს, რასაც კოლოფში იპოვით — ფერს, ზომას ან მეხსიერებას.
          </p>
          <p>
            შეკვეთის შემდეგ ამანათს უფასოდ მივიტანთ თქვენს მიერ არჩეულ გადამზიდამდე აშშ-ში. ჩაბარება
            გარანტირებულია: სანამ ამანათი პარტნიორს არ გადაეცემა, შეკვეთა ღია რჩება.
          </p>
        </div>
        <aside className="h-fit rounded-2xl bg-[#f4f4f5] p-6">
          <h2 className="text-sm font-semibold">რას იღებთ</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-neutral-700">
            <li>100% ორიგინალი ამერიკიდან</li>
            <li>უფასო მიტანა თქვენს მიერ არჩეულ გადამზიდამდე აშშ-ში</li>
            <li>გარანტირებული ჩაბარება</li>
            <li>ფასი დოლარში, ფარული საკომისიოს გარეშე</li>
          </ul>
        </aside>
      </div>
    </Container>
  )
}
