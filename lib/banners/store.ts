import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { isBannerTextColor, type BannerTextColor } from "@/lib/banners/colors"
import { bannerPlaceDown, bannerPlaceFree, bannerPlaces, type BannerPlace } from "@/lib/banners/place"
import { bannerSize } from "@/lib/banners/style"

export type Banner = {
  id: string
  name: string
  title: string
  titleColor: BannerTextColor
  titlePlace: BannerPlace
  titleSize: number
  subtitle: string
  subtitleColor: BannerTextColor
  subtitlePlace: BannerPlace
  subtitleSize: number
  button: string
  buttonColor: BannerTextColor
  buttonBg: BannerTextColor
  buttonPlace: BannerPlace
  buttonSize: number
  file: string
  kind: "image" | "video"
  href: string
  active: boolean
  createdAt: string
}

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "banners.json")
const uploadDirectory = path.join(process.cwd(), "public", "uploads", "banners")
const maxBytes = 25_000_000

function ownColor(value: unknown, fallback: BannerTextColor) {
  return isBannerTextColor(value) ? value : fallback
}

function ownPlace(value: unknown, fallback: BannerPlace) {
  return bannerPlaces.some((item) => item.id === value) ? (value as BannerPlace) : fallback
}

function ownSize(value: unknown, fallback: number) {
  return typeof value === "number" || (typeof value === "string" && value.trim() !== "") ? bannerSize(value, fallback) : fallback
}

type TextInput = {
  titleColor?: unknown
  titlePlace?: unknown
  titleSize?: unknown
  subtitleColor?: unknown
  subtitlePlace?: unknown
  subtitleSize?: unknown
  buttonColor?: unknown
  buttonBg?: unknown
  buttonPlace?: unknown
  buttonSize?: unknown
  color?: unknown
  place?: unknown
}

function textStyle(row: TextInput) {
  const color = ownColor(row.color, "white")
  const place = ownPlace(row.place, "center")
  const titlePlace = ownPlace(row.titlePlace, place)
  const subtitlePlace = ownPlace(row.subtitlePlace, bannerPlaceDown(titlePlace))
  return {
    titleColor: ownColor(row.titleColor, color),
    titlePlace,
    titleSize: ownSize(row.titleSize, 48),
    subtitleColor: ownColor(row.subtitleColor, color),
    subtitlePlace,
    subtitleSize: ownSize(row.subtitleSize, 24),
    buttonColor: ownColor(row.buttonColor, "black"),
    buttonBg: ownColor(row.buttonBg, "white"),
    buttonPlace: ownPlace(row.buttonPlace, bannerPlaceFree([titlePlace, subtitlePlace])),
    buttonSize: ownSize(row.buttonSize, 18),
  }
}

function parseBanner(value: unknown): Banner | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<Banner> & TextInput
  if (typeof row.id !== "string" || !/^bn_[0-9a-f-]{36}$/i.test(row.id)) return null
  if (typeof row.file !== "string" || !/^\/uploads\/banners\/bn_[0-9a-f-]{36}\.(jpg|png|webp|gif|mp4|webm)$/i.test(row.file)) return null
  if (row.kind !== "image" && row.kind !== "video") return null
  if (typeof row.href !== "string" || row.href.length > 2000) return null
  if (typeof row.active !== "boolean") return null
  if (typeof row.createdAt !== "string" || !Number.isFinite(Date.parse(row.createdAt))) return null
  return {
    id: row.id,
    name: cleanCopy(row.name, 80),
    title: cleanCopy(row.title, 120),
    subtitle: cleanCopy(row.subtitle, 200),
    button: cleanCopy(row.button, 40),
    ...textStyle(row),
    file: row.file,
    kind: row.kind,
    href: row.href,
    active: row.active,
    createdAt: new Date(row.createdAt).toISOString(),
  }
}

function cleanCopy(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : ""
}

async function readFileBanners() {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8")) as unknown
    return Array.isArray(parsed) ? parsed.map(parseBanner).filter((item): item is Banner => item !== null) : []
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

async function writeFileBanners(items: Banner[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.banners-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(items, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

let queue: Promise<void> = Promise.resolve()

function enqueue<T>(work: () => Promise<T>) {
  const run = queue.then(work, work)
  queue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function readBanners() {
  return readFileBanners()
}

export function cleanBannerLink(value: unknown) {
  const text = typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 2000) : ""
  if (!text) return ""
  if (text.startsWith("/") && !text.startsWith("//") && !text.includes("\\")) return text
  try {
    const url = new URL(text)
    if (url.protocol !== "https:") return null
    return url.toString()
  } catch {
    return null
  }
}

function mediaKind(bytes: Buffer, type: string) {
  const mime = type.toLowerCase()
  if ((mime === "image/jpeg" || mime === "image/jpg") && bytes[0] === 0xff && bytes[1] === 0xd8) return { extension: "jpg", kind: "image" as const }
  if (mime === "image/png" && bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return { extension: "png", kind: "image" as const }
  if (mime === "image/webp" && bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return { extension: "webp", kind: "image" as const }
  if (mime === "image/gif" && (bytes.subarray(0, 6).toString() === "GIF87a" || bytes.subarray(0, 6).toString() === "GIF89a")) return { extension: "gif", kind: "image" as const }
  if (mime === "video/mp4" && bytes.subarray(4, 8).toString() === "ftyp") return { extension: "mp4", kind: "video" as const }
  if (mime === "video/webm" && bytes.subarray(0, 4).toString("hex") === "1a45dfa3") return { extension: "webm", kind: "video" as const }
  return null
}

export function addBanner(input: { name: unknown; title: unknown; subtitle: unknown; button: unknown; href: unknown; bytes: Buffer; type: string } & TextInput) {
  return enqueue(async () => {
    const name = cleanCopy(input.name, 80)
    if (!name) return { ok: false as const, error: "name" as const }
    const href = cleanBannerLink(input.href)
    if (href === null) return { ok: false as const, error: "link" as const }
    if (input.bytes.length < 32 || input.bytes.length > maxBytes) return { ok: false as const, error: "size" as const }
    const media = mediaKind(input.bytes, input.type)
    if (!media) return { ok: false as const, error: "type" as const }
    const id = `bn_${crypto.randomUUID()}`
    const filename = `${id}.${media.extension}`
    await mkdir(uploadDirectory, { recursive: true })
    await writeFile(path.join(uploadDirectory, filename), input.bytes)
    const items = await readFileBanners()
    items.push({
      id,
      name,
      title: cleanCopy(input.title, 120),
      subtitle: cleanCopy(input.subtitle, 200),
      button: cleanCopy(input.button, 40),
      ...textStyle(input),
      file: `/uploads/banners/${filename}`,
      kind: media.kind,
      href,
      active: true,
      createdAt: new Date().toISOString(),
    })
    await writeFileBanners(items)
    return { ok: true as const }
  })
}

export function updateBannerText(id: string, input: { name: unknown; title: unknown; subtitle: unknown; button: unknown; href: unknown } & TextInput) {
  return enqueue(async () => {
    if (!/^bn_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const, error: "missing" as const }
    const name = cleanCopy(input.name, 80)
    if (!name) return { ok: false as const, error: "name" as const }
    const href = cleanBannerLink(input.href)
    if (href === null) return { ok: false as const, error: "link" as const }
    const items = await readFileBanners()
    const item = items.find((banner) => banner.id === id)
    if (!item) return { ok: false as const, error: "missing" as const }
    item.name = name
    item.title = cleanCopy(input.title, 120)
    item.subtitle = cleanCopy(input.subtitle, 200)
    item.button = cleanCopy(input.button, 40)
    Object.assign(item, textStyle(input))
    item.href = href
    await writeFileBanners(items)
    return { ok: true as const }
  })
}

export function setBannerActive(id: string, active: boolean) {
  return enqueue(async () => {
    if (!/^bn_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const, error: "missing" as const }
    const items = await readFileBanners()
    const item = items.find((banner) => banner.id === id)
    if (!item) return { ok: false as const, error: "missing" as const }
    item.active = active === true
    await writeFileBanners(items)
    return { ok: true as const }
  })
}

export function moveBanner(id: string, direction: "up" | "down") {
  return enqueue(async () => {
    if (!/^bn_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const, error: "missing" as const }
    const items = await readFileBanners()
    const index = items.findIndex((banner) => banner.id === id)
    const next = direction === "up" ? index - 1 : index + 1
    if (index < 0) return { ok: false as const, error: "missing" as const }
    if (next < 0 || next >= items.length) return { ok: true as const }
    const [item] = items.splice(index, 1)
    items.splice(next, 0, item)
    await writeFileBanners(items)
    return { ok: true as const }
  })
}

export function deleteBanner(id: string) {
  return enqueue(async () => {
    if (!/^bn_[0-9a-f-]{36}$/i.test(id)) return { ok: false as const, error: "missing" as const }
    const items = await readFileBanners()
    const item = items.find((banner) => banner.id === id)
    if (!item) return { ok: false as const, error: "missing" as const }
    await writeFileBanners(items.filter((banner) => banner.id !== id))
    const name = path.basename(item.file)
    if (/^bn_[0-9a-f-]{36}\.(jpg|png|webp|gif|mp4|webm)$/i.test(name)) {
      await rm(path.join(uploadDirectory, name), { force: true })
    }
    return { ok: true as const }
  })
}
