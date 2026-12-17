export const bannerPlaces = [
  { id: "top-left", label: "ზედა მარცხენა" },
  { id: "top-center", label: "ზედა ცენტრი" },
  { id: "top-right", label: "ზედა მარჯვენა" },
  { id: "middle-left", label: "შუა მარცხენა" },
  { id: "center", label: "ცენტრი" },
  { id: "middle-right", label: "შუა მარჯვენა" },
  { id: "bottom-left", label: "ქვედა მარცხენა" },
  { id: "bottom-center", label: "ქვედა ცენტრი" },
  { id: "bottom-right", label: "ქვედა მარჯვენა" },
] as const

export type BannerPlace = (typeof bannerPlaces)[number]["id"]

const classes: Record<BannerPlace, string> = {
  "top-left": "items-start justify-start text-left",
  "top-center": "items-start justify-center text-center",
  "top-right": "items-start justify-end text-right",
  "middle-left": "items-center justify-start text-left",
  center: "items-center justify-center text-center",
  "middle-right": "items-center justify-end text-right",
  "bottom-left": "items-end justify-start text-left",
  "bottom-center": "items-end justify-center text-center",
  "bottom-right": "items-end justify-end text-right",
}

export function bannerPlace(value: unknown): BannerPlace {
  return typeof value === "string" && value in classes ? (value as BannerPlace) : "center"
}

export function bannerPlaceClass(value: unknown) {
  return classes[bannerPlace(value)]
}

const nextRow: Record<BannerPlace, BannerPlace> = {
  "top-left": "middle-left",
  "top-center": "center",
  "top-right": "middle-right",
  "middle-left": "bottom-left",
  center: "bottom-center",
  "middle-right": "bottom-right",
  "bottom-left": "top-left",
  "bottom-center": "top-center",
  "bottom-right": "top-right",
}

export function bannerPlaceDown(place: BannerPlace) {
  return nextRow[place]
}

export function bannerPlaceFree(taken: BannerPlace[]) {
  const used = new Set(taken)
  const prefer: BannerPlace[] = ["bottom-right", "bottom-left", "bottom-center", "middle-right", "middle-left", "top-right", "top-left", "top-center", "center"]
  return prefer.find((place) => !used.has(place)) ?? "bottom-right"
}
