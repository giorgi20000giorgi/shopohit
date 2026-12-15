import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { OrderLineCard } from "@/components/admin/order-line"
import { requireAdmin } from "@/lib/admin/guard"
import { formatPostalAddress } from "@/lib/logistics/place"
import { formatPrice } from "@/lib/catalog"
import { readHotSales } from "@/lib/hot-sales/store"
import { shortUserAgent } from "@/lib/orders/audit"
import { productPhoto } from "@/lib/orders/line-photo"
import { listOrders } from "@/lib/orders/store"
import { orderProgress, orderStatusKa } from "@/lib/orders/status"
import type { Order, OrderLine, RouteStop } from "@/lib/orders/types"
import { readStoredProducts } from "@/lib/products/store"

export const metadata: Metadata = {
  title: "შეკვეთები",
}

export default function OrdersPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">შეკვეთები</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">
        გაფორმებისას შეკვეთა ინახავს Pickup მაღაზიის და Drop-off საწყობის მისამართსა და კოორდინატებს. რუკა ამ ასლს
        წაიკითხავს, მაშინაც კი, თუ ფილიალს ან საწყობს მერე შეცვლი.
      </p>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <OrdersLoader />
      </Suspense>
    </div>
  )
}

async function OrdersLoader() {
  await requireAdmin("orders")
  const [orders, products, hotSales] = await Promise.all([listOrders(), readStoredProducts(), readHotSales()])
  const catalog = new Map(products.map((product) => [product.id, product]))
  const hotPhotos = new Map(hotSales.items.map((item) => [item.id, item.image_url]))
  if (orders.length === 0) {
    return <p className="mt-6 text-sm text-neutral-500">ჯერ შეკვეთა არ არის.</p>
  }
  return (
    <ul className="mt-6 grid gap-4">
      {orders.map((order) => (
        <li key={order.id} className="rounded-3xl border border-neutral-200 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold">{order.id}</p>
            <span className="rounded-full bg-neutral-100 px-2 py-1 text-xs font-medium">{orderStatusKa(orderProgress(order))}</span>
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            {new Intl.DateTimeFormat("ka-GE", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tbilisi" }).format(new Date(order.createdAt))}
            {" · "}ოთახი {order.roomId}
            {order.total > 0 ? ` · ${formatPrice(order.total)}` : ""}
          </p>
          {(order.contact.firstName || order.contact.email) && (
            <p className="mt-3 text-sm text-neutral-700">
              {[order.contact.firstName, order.contact.lastName].filter(Boolean).join(" ")}
              {order.contact.email ? ` · ${order.contact.email}` : ""}
              {order.contact.phone ? ` · ${order.contact.phone}` : ""}
            </p>
          )}
          {order.lines.length > 0 && (
            <ul className="mt-3 grid gap-2">
              {order.lines.map((line, index) => {
                const shown = lineView(line, catalog.get(line.productId), hotPhotos.get(line.productId))
                return <OrderLineCard key={`${line.productId}-${index}`} {...shown} />
              })}
            </ul>
          )}
          {order.deliveryPhoto ? (
            <a href={order.deliveryPhoto} target="_blank" rel="noreferrer" className="mt-4 inline-block">
              {/* Uploads are served by the local files route, outside the image optimizer. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={order.deliveryPhoto} alt="ჩაბარების ფოტო" className="h-28 w-40 rounded-xl object-cover" />
            </a>
          ) : null}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Stop title="A · Pickup" stop={order.pickup} />
            <Stop title="B · Drop-off" stop={order.dropoff} />
          </div>
          <AuditLog order={order} />
          <div className="mt-4 flex justify-end">
            <a
              href={`/admin/orders/${encodeURIComponent(order.id)}/evidence`}
              className="inline-flex h-10 items-center rounded-xl border border-neutral-200 px-3 text-sm font-medium text-neutral-950 hover:bg-neutral-50"
            >
              Export Dispute Evidence (PDF)
            </a>
          </div>
        </li>
      ))}
    </ul>
  )
}

function lineView(
  line: OrderLine,
  product: Awaited<ReturnType<typeof readStoredProducts>>[number] | undefined,
  hotPhoto: string | undefined,
) {
  const sourceUrl = line.sourceUrl || product?.sourceUrl || ""
  const image = line.image || (product ? productPhoto(product, line.color) : "") || hotPhoto || ""
  return {
    brand: line.brand,
    name: line.name,
    optionLabel: line.optionLabel,
    color: line.color,
    qty: line.qty,
    price: line.price,
    sourceUrl,
    image,
  }
}

function AuditLog({ order }: { order: Order }) {
  const accepted = order.termsAcceptedAt
    ? new Intl.DateTimeFormat("ka-GE", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Tbilisi" }).format(new Date(order.termsAcceptedAt))
    : "—"
  return (
    <div className="mt-4 rounded-2xl bg-neutral-50 p-3">
      <p className="text-xs font-medium text-neutral-500">დავისგან დაცვის ლოგი (Audit Log)</p>
      <dl className="mt-2 grid gap-1.5 text-sm text-neutral-700">
        <div className="flex justify-between gap-3">
          <dt className="text-neutral-500">IP</dt>
          <dd className="min-w-0 truncate text-right">{order.clientIp || "—"}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-neutral-500">თანხმობა</dt>
          <dd className="min-w-0 text-right">{accepted}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-neutral-500">მოწყობილობა</dt>
          <dd className="min-w-0 truncate text-right" title={order.userAgent || undefined}>
            {shortUserAgent(order.userAgent)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-neutral-500">მიტანა</dt>
          <dd className="text-right">{orderStatusKa(orderProgress(order))}</dd>
        </div>
      </dl>
      <div className="mt-3">
        <p className="text-xs text-neutral-500">ხელმოწერა</p>
        {order.customerSignature ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={order.customerSignature} alt="ხელმოწერა" className="mt-1 h-14 max-w-full rounded-lg border border-neutral-200 bg-white object-contain object-left" />
        ) : (
          <p className="mt-1 text-sm">—</p>
        )}
      </div>
    </div>
  )
}

function Stop({ title, stop }: { title: string; stop: RouteStop }) {
  const point = stop.latitude !== null && stop.longitude !== null ? `${stop.latitude}, ${stop.longitude}` : "კოორდინატი არ არის"
  return (
    <div className="rounded-2xl bg-neutral-50 p-3">
      <p className="text-xs font-medium text-neutral-500">{title}</p>
      <p className="mt-1 text-sm font-semibold">{stop.name}</p>
      <p className="mt-1 text-sm leading-6 text-neutral-700">{formatPostalAddress(stop.address) || "მისამართი არ არის"}</p>
      <p className="mt-1 text-xs text-neutral-500">{point}</p>
      {stop.placeId ? <p className="mt-1 text-xs text-neutral-500">{stop.placeId}</p> : null}
    </div>
  )
}
