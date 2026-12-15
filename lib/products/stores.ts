const STORES = [
  { prefix: "famousfootwear:03591:", name: "Famous Footwear — Price's Corner" },
  { prefix: "sunglasshut:6097:", name: "Sunglass Hut — Christiana Mall" },
  { prefix: "uniqlo:129991:", name: "UNIQLO — Christiana Mall" },
  { prefix: "macys:74:", name: "Macy's — Christiana Mall" },
]

export function internalStoreName(source: string) {
  return STORES.find((store) => source.startsWith(store.prefix))?.name ?? ""
}
