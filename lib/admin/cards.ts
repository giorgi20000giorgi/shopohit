export const adminCards = [
  { id: "products", href: "/admin/products", title: "პროდუქტები" },
  { id: "product-new", href: "/admin/products/new", title: "პროდუქტის დამატება" },
  { id: "countries", href: "/admin/countries", title: "ქვეყნების მართვა" },
  { id: "branches", href: "/admin/branches", title: "ფილიალები" },
  { id: "orders", href: "/admin/orders", title: "შეკვეთები" },
  { id: "hot-sales", href: "/admin/hot-sales", title: "Hot Sales (ლაივ აქციები)" },
  { id: "scanners", href: "/admin/scanners", title: "სკანერები" },
  { id: "banners", href: "/admin/banners", title: "ბანერების მართვა" },
  { id: "users", href: "/admin/users", title: "მომხმარებლები" },
  { id: "prices", href: "/admin/prices", title: "ფასების მართვა" },
  { id: "map", href: "/admin/map", title: "რუკა" },
  { id: "finance", href: "/admin/finance", title: "ხარჯები და მოგება" },
] as const

export type AdminCardId = (typeof adminCards)[number]["id"]

const ids = new Set<string>(adminCards.map((card) => card.id))

export function isAdminCard(value: string): value is AdminCardId {
  return ids.has(value)
}
