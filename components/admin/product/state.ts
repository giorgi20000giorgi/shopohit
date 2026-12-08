export type SizeState = {
  label: string
  qty: number
  selected: boolean
  sku?: string
}

export type ColorState = {
  id: string
  name: string
  hex: string
  photoIds: string[]
  mainPhotoId: string
  sizes: SizeState[]
  customSize: string
}

export type TechState = {
  model: string
  ram: string
  storage: string
  condition: "" | "new" | "open-box"
  colorName: string
  colorHex: string
  photoIds: string[]
  mainPhotoId: string
  qty: number
}

export type SimpleState = {
  id: string
  colorName: string
  colorHex: string
  volume: string
  photoIds: string[]
  mainPhotoId: string
  qty: number
}

export const BLANK_TECH: TechState = {
  model: "",
  ram: "",
  storage: "",
  condition: "",
  colorName: "",
  colorHex: "#161616",
  photoIds: [],
  mainPhotoId: "",
  qty: 1,
}

export const BLANK_SIMPLE: SimpleState = {
  id: "s-0",
  colorName: "",
  colorHex: "#161616",
  volume: "",
  photoIds: [],
  mainPhotoId: "",
  qty: 1,
}

export function blankColor(id: string, labels: string[]): ColorState {
  return {
    id,
    name: "",
    hex: "#161616",
    photoIds: [],
    mainPhotoId: "",
    sizes: labels.map((label) => ({ label, qty: 1, selected: false })),
    customSize: "",
  }
}

export function withPhotos(ids: string[], incoming: string[], mainId: string) {
  const photoIds = [...ids, ...incoming].slice(0, 6)
  return { photoIds, mainPhotoId: mainId || photoIds[0] || "" }
}
