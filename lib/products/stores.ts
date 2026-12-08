const STORES = [{ prefix: "famousfootwear:03591:", name: "Famous Footwear — Price's Corner" }]

export function internalStoreName(source: string) {
  return STORES.find((store) => source.startsWith(store.prefix))?.name ?? ""
}
