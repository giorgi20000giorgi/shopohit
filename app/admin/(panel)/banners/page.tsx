import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { BannerManager } from "@/components/admin/banner-manager"
import { requireAdmin } from "@/lib/admin/guard"
import { readBanners } from "@/lib/banners/store"

export const metadata: Metadata = {
  title: "ბანერების მართვა",
}

export default function BannersPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">ბანერების მართვა</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
        ატვირთე ფოტო ან მოკლე ანიმაცია. ლინკი არასავალდებულოა — პროდუქტის ან კატეგორიის მისამართი, სადაც ბანერზე დაჭერა გადაიყვანს.
      </p>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <BannerLoader />
      </Suspense>
    </div>
  )
}

async function BannerLoader() {
  await requireAdmin("banners")
  const banners = await readBanners()
  return <BannerManager banners={banners} />
}
