"use server"

import { access, mkdir, readdir, rm, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { categories } from "@/lib/data"
import { parsePayload, photoIdsOf } from "@/lib/products/schema"
import { appendProduct, readStoredProducts, replaceProduct, toStoredProduct } from "@/lib/products/store"
import { internalStoreName } from "@/lib/products/stores"
import type { ProductPayload, SaveResult } from "@/lib/products/types"

function extension(bytes: Buffer) {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg"
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png"
  if (bytes.length > 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return "webp"
  }
  if (bytes.length > 6 && (bytes.toString("ascii", 0, 6) === "GIF87a" || bytes.toString("ascii", 0, 6) === "GIF89a")) {
    return "gif"
  }
  return null
}

function canonicalize(payload: ProductPayload): ProductPayload {
  const category = categories.find((item) => item.slug === payload.categorySlug)
  if (!category) return payload
  const subcategory = category.subcategories.find((item) => item.slug === payload.subcategorySlug)
  return {
    ...payload,
    categoryName: category.name,
    subcategoryName: subcategory?.name ?? payload.subcategoryName,
  }
}

function productId() {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function safeKept(productId: string, value: unknown) {
  if (typeof value !== "string" || value.includes("..")) return null
  const prefix = `/uploads/products/${productId}/`
  if (!value.startsWith(prefix)) return null
  const name = value.slice(prefix.length)
  if (!/^[a-z0-9_-]+\.(jpg|png|webp|gif)$/.test(name)) return null
  return value
}

export async function saveProduct(formData: FormData): Promise<SaveResult> {
  const raw = formData.get("payload")
  if (typeof raw !== "string") return { ok: false, error: "მონაცემები არასწორია" }

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(raw)
  } catch {
    return { ok: false, error: "მონაცემები არასწორია" }
  }

  const parsed = parsePayload(parsedJson)
  if (!parsed.ok) return parsed
  const payload = canonicalize(parsed.payload)
  const ids = photoIdsOf(payload)
  if (ids.length > 24) return { ok: false, error: "ფოტოები მეტისმეტად ბევრია" }

  const requestedId = formData.get("id")
  const editing = typeof requestedId === "string" && /^p_[a-z0-9]+_[a-z0-9]+$/.test(requestedId)
  await requireAdmin(editing ? "products" : "product-new")
  const existing = editing ? (await readStoredProducts()).find((item) => item.id === requestedId) : undefined
  if (editing && !existing) return { ok: false, error: "პროდუქტი ვერ მოიძებნა" }

  let kept: Record<string, string> = {}
  if (editing) {
    const rawKept = formData.get("kept")
    if (typeof rawKept === "string" && rawKept) {
      try {
        const parsedKept: unknown = JSON.parse(rawKept)
        if (parsedKept && typeof parsedKept === "object" && !Array.isArray(parsedKept)) {
          kept = parsedKept as Record<string, string>
        }
      } catch {
        return { ok: false, error: "მონაცემები არასწორია" }
      }
    }
  }

  const id = existing?.id ?? productId()
  const folder = path.join(process.cwd(), "public", "uploads", "products", id)
  const images = new Map<string, string>()
  const written: string[] = []

  try {
    await mkdir(folder, { recursive: true })
    for (const photoId of ids) {
      const reused = safeKept(id, kept[photoId])
      if (reused) {
        await access(path.join(process.cwd(), "public", reused))
        images.set(photoId, reused)
        continue
      }
      const file = formData.get(`photo:${photoId}`)
      if (!(file instanceof File) || file.size === 0 || file.size > 3 * 1024 * 1024) throw new Error("photo")
      const bytes = Buffer.from(await file.arrayBuffer())
      const ext = extension(bytes)
      if (!ext) throw new Error("photo")
      const filename = `${photoId}.${ext}`
      await writeFile(path.join(folder, filename), bytes)
      written.push(filename)
      images.set(photoId, `/uploads/products/${id}/${filename}`)
    }
    const stored = toStoredProduct(id, payload, images)
    stored.store = existing?.store || internalStoreName(stored.source)
    stored.sourceUrl = existing?.sourceUrl
    stored.costUsd = existing?.costUsd
    if (existing) {
      await replaceProduct(stored)
      const used = new Set([...images.values()].map((item) => path.basename(item)))
      const names = await readdir(folder)
      await Promise.all(
        names.filter((name) => !used.has(name)).map((name) => unlink(path.join(folder, name)).catch(() => undefined)),
      )
    } else {
      await appendProduct(stored)
    }
  } catch {
    if (!existing) await rm(folder, { recursive: true, force: true })
    else await Promise.all(written.map((name) => unlink(path.join(folder, name)).catch(() => undefined)))
    return { ok: false, error: "პროდუქტი ვერ შეინახა. გადაამოწმე ფოტოები და თავიდან სცადე." }
  }

  revalidatePath("/admin", "layout")
  revalidatePath("/", "layout")
  return { ok: true }
}
