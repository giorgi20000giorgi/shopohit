const STORES = [
  { prefix: "macys:74:", name: "Macy's — Christiana Mall" },
  { prefix: "sephora:0644:", name: "Sephora — Christiana Mall" },
  { prefix: "bjs:0015:", name: "BJ's — New Castle" },
  { prefix: "bjs:0354:", name: "BJ's — Newport / Wilmington" },
  { prefix: "costco:246:", name: "Costco — Newark" },
]

export function internalStoreName(source: string) {
  return STORES.find((store) => source.startsWith(store.prefix))?.name ?? ""
}
