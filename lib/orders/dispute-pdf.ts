import { readFile } from "node:fs/promises"
import { formatPostalAddress } from "@/lib/logistics/place"
import { shortUserAgent } from "@/lib/orders/audit"
import { compressPhoto, decodeSignaturePng, loadDeliveryPhoto, type PdfPhoto } from "@/lib/orders/delivery-photo"
import { orderProgress } from "@/lib/orders/status"
import { freightTermsText } from "@/lib/orders/terms"
import type { Order } from "@/lib/orders/types"

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 50
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2

const FONT_CANDIDATES = [
  "C:\\Windows\\Fonts\\segoeui.ttf",
  "C:\\Windows\\Fonts\\arial.ttf",
  "C:\\Windows\\Fonts\\sylfaen.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
  "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
  "/Library/Fonts/Arial Unicode.ttf",
  "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
  "/System/Library/Fonts/Supplemental/Arial.ttf",
]

type GlyphFont = {
  name: string
  bytes: Buffer
  unitsPerEm: number
  ascent: number
  descent: number
  bbox: [number, number, number, number]
  glyphFor: (code: number) => number
  advance: (glyph: number) => number
}

type DrawOp =
  | { kind: "text"; text: string; size: number; x: number; y: number; color?: [number, number, number] }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number }
  | { kind: "image"; name: "Drop" | "Sign"; x: number; y: number; w: number; h: number }

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)
}

function stamp(value: string | undefined) {
  if (!value) return "Not recorded"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeStyle: "long",
    timeZone: "UTC",
  }).format(date)
}

function statusEn(order: Order) {
  const progress = orderProgress(order)
  if (progress === "processing") return "Processing"
  if (progress === "in_transit") return "In transit"
  if (progress === "delivered") return "Delivered"
  return "Paid"
}

function u16(buf: Buffer, offset: number) {
  return buf.readUInt16BE(offset)
}

function i16(buf: Buffer, offset: number) {
  return buf.readInt16BE(offset)
}

function u32(buf: Buffer, offset: number) {
  return buf.readUInt32BE(offset)
}

function tableMap(buf: Buffer) {
  const count = u16(buf, 4)
  const tables = new Map<string, { offset: number; length: number }>()
  for (let i = 0; i < count; i += 1) {
    const at = 12 + i * 16
    tables.set(buf.toString("ascii", at, at + 4), { offset: u32(buf, at + 8), length: u32(buf, at + 12) })
  }
  return tables
}

function cmapLookup(buf: Buffer, tables: Map<string, { offset: number; length: number }>) {
  const cmap = tables.get("cmap")
  if (!cmap) return () => 0
  const base = cmap.offset
  const num = u16(buf, base + 2)
  let format4 = 0
  let format12 = 0
  for (let i = 0; i < num; i += 1) {
    const rec = base + 4 + i * 8
    const platform = u16(buf, rec)
    const encoding = u16(buf, rec + 2)
    const offset = base + u32(buf, rec + 4)
    const format = u16(buf, offset)
    const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10))
    if (!unicode) continue
    if (format === 12) format12 = offset
    if (format === 4 && !format4) format4 = offset
  }
  if (format12) {
    const groups = u32(buf, format12 + 12)
    return (code: number) => {
      for (let i = 0; i < groups; i += 1) {
        const at = format12 + 16 + i * 12
        const start = u32(buf, at)
        const end = u32(buf, at + 4)
        if (code < start) return 0
        if (code <= end) return u32(buf, at + 8) + (code - start)
      }
      return 0
    }
  }
  if (!format4) return () => 0
  const segCount = u16(buf, format4 + 6) / 2
  const endCodes = format4 + 14
  const startCodes = endCodes + segCount * 2 + 2
  const idDeltas = startCodes + segCount * 2
  const idRangeOffsets = idDeltas + segCount * 2
  return (code: number) => {
    if (code > 0xffff) return 0
    for (let i = 0; i < segCount; i += 1) {
      const end = u16(buf, endCodes + i * 2)
      if (code > end) continue
      const start = u16(buf, startCodes + i * 2)
      if (code < start) return 0
      const delta = i16(buf, idDeltas + i * 2)
      const rangeOffset = u16(buf, idRangeOffsets + i * 2)
      if (rangeOffset === 0) return (code + delta) & 0xffff
      const glyphAt = idRangeOffsets + i * 2 + rangeOffset + (code - start) * 2
      const glyph = u16(buf, glyphAt)
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff
    }
    return 0
  }
}

function parseFont(bytes: Buffer, name: string): GlyphFont | null {
  if (bytes.length < 12) return null
  const tables = tableMap(bytes)
  const head = tables.get("head")
  const hhea = tables.get("hhea")
  const maxp = tables.get("maxp")
  const hmtx = tables.get("hmtx")
  if (!head || !hhea || !maxp || !hmtx) return null
  const unitsPerEm = u16(bytes, head.offset + 18) || 1000
  const numberOfHMetrics = u16(bytes, hhea.offset + 34)
  const numGlyphs = u16(bytes, maxp.offset + 4)
  const advances = new Array<number>(numGlyphs).fill(0)
  let last = 0
  for (let i = 0; i < numGlyphs; i += 1) {
    if (i < numberOfHMetrics) last = u16(bytes, hmtx.offset + i * 4)
    advances[i] = last
  }
  return {
    name,
    bytes,
    unitsPerEm,
    ascent: i16(bytes, hhea.offset + 4),
    descent: i16(bytes, hhea.offset + 6),
    bbox: [
      i16(bytes, head.offset + 36),
      i16(bytes, head.offset + 38),
      i16(bytes, head.offset + 40),
      i16(bytes, head.offset + 42),
    ],
    glyphFor: cmapLookup(bytes, tables),
    advance: (glyph) => advances[glyph] ?? advances[0] ?? 0,
  }
}

async function loadFont(): Promise<GlyphFont | null> {
  for (const file of FONT_CANDIDATES) {
    try {
      const bytes = await readFile(file)
      const parsed = parseFont(bytes, file.split(/[/\\]/).pop()?.replace(/\.ttf$/i, "") || "EmbeddedSans")
      if (parsed) return parsed
    } catch {
      continue
    }
  }
  return null
}

function pdfEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
}

function winAnsi(value: string) {
  return [...value].map((char) => {
    const code = char.charCodeAt(0)
    return code >= 32 && code <= 126 ? char : "?"
  }).join("")
}

function hexGlyphs(font: GlyphFont, text: string) {
  let out = ""
  for (const char of text) {
    const glyph = font.glyphFor(char.codePointAt(0) ?? 0) || font.glyphFor(63)
    out += glyph.toString(16).padStart(4, "0")
  }
  return out
}

function textWidth(font: GlyphFont | null, text: string, size: number) {
  if (!font) return winAnsi(text).length * size * 0.5
  let width = 0
  for (const char of text) {
    const glyph = font.glyphFor(char.codePointAt(0) ?? 0) || font.glyphFor(63)
    width += (font.advance(glyph) * size) / font.unitsPerEm
  }
  return width
}

function wrap(font: GlyphFont | null, text: string, size: number, width: number) {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (textWidth(font, next, size) <= width) {
      current = next
      continue
    }
    if (current) lines.push(current)
    if (textWidth(font, word, size) <= width) {
      current = word
      continue
    }
    let chunk = ""
    for (const char of word) {
      const trial = chunk + char
      if (chunk && textWidth(font, trial, size) > width) {
        lines.push(chunk)
        chunk = char
      } else {
        chunk = trial
      }
    }
    current = chunk
  }
  if (current) lines.push(current)
  return lines.length > 0 ? lines : [""]
}

function toUnicodeMap(font: GlyphFont, texts: string[]) {
  const pairs = new Map<number, number>()
  for (const text of texts) {
    for (const char of text) {
      const code = char.codePointAt(0) ?? 0
      const glyph = font.glyphFor(code) || font.glyphFor(63)
      if (!pairs.has(glyph)) pairs.set(glyph, code || 63)
    }
  }
  const entries = [...pairs.entries()]
  const chunks: string[] = []
  for (let i = 0; i < entries.length; i += 100) {
    const slice = entries.slice(i, i + 100)
    chunks.push(`${slice.length} beginbfchar`)
    for (const [glyph, code] of slice) {
      const uni = code > 0xffff
        ? `${(0xd800 + ((code - 0x10000) >> 10)).toString(16).padStart(4, "0")}${(0xdc00 + ((code - 0x10000) & 0x3ff)).toString(16).padStart(4, "0")}`
        : code.toString(16).padStart(4, "0")
      chunks.push(`<${glyph.toString(16).padStart(4, "0")}> <${uni}>`)
    }
    chunks.push("endbfchar")
  }
  return `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
${chunks.join("\n")}
endcmap
CMapName currentdict /CMap defineresource pop
end
end
`
}

function widths(font: GlyphFont) {
  const parts: string[] = []
  const count = Math.max(1, Math.ceil(font.bytes.length && 1))
  void count
  const numGlyphs = u16(font.bytes, (tableMap(font.bytes).get("maxp")?.offset ?? 0) + 4)
  for (let glyph = 0; glyph < numGlyphs; glyph += 1) {
    const width = Math.round((font.advance(glyph) * 1000) / font.unitsPerEm)
    parts.push(`${glyph} [${width}]`)
  }
  return parts.join(" ")
}

class PdfDoc {
  private objects: (string | Buffer)[] = []

  add(body: string | Buffer) {
    this.objects.push(body)
    return this.objects.length
  }

  set(id: number, body: string | Buffer) {
    this.objects[id - 1] = body
  }

  build(root: number) {
    const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n")]
    const offsets = [0]
    for (let i = 0; i < this.objects.length; i += 1) {
      offsets.push(chunks.reduce((sum, chunk) => sum + chunk.length, 0))
      const body = this.objects[i]
      chunks.push(Buffer.from(`${i + 1} 0 obj\n`))
      chunks.push(typeof body === "string" ? Buffer.from(body) : body)
      chunks.push(Buffer.from("\nendobj\n"))
    }
    const xref = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
    const xrefLines = [`xref`, `0 ${this.objects.length + 1}`, `0000000000 65535 f `]
    for (let i = 1; i <= this.objects.length; i += 1) {
      xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n `)
    }
    chunks.push(Buffer.from(`${xrefLines.join("\n")}\ntrailer\n<< /Size ${this.objects.length + 1} /Root ${root} 0 R >>\nstartxref\n${xref}\n%%EOF\n`))
    return Buffer.concat(chunks)
  }
}

function streamObject(content: string | Buffer, dict = "") {
  const bytes = typeof content === "string" ? Buffer.from(content, "utf8") : content
  const extra = dict ? ` ${dict}` : ""
  return Buffer.concat([Buffer.from(`<< /Length ${bytes.length}${extra} >>\nstream\n`), bytes, Buffer.from("\nendstream")])
}

function evidenceLines(order: Order) {
  const customer = [order.contact.firstName, order.contact.lastName].filter(Boolean).join(" ") || "Not recorded"
  const products = order.lines.map((line) => {
    const bits = [`${line.brand} ${line.name}`.trim(), line.optionLabel, line.color, `qty ${line.qty}`, money(line.price * line.qty)]
    return bits.filter(Boolean).join(" · ")
  })
  const proof = order.deliveryPhoto ? "Drop-off photo attached below" : "Not uploaded"
  return {
    title: "Dispute Evidence Packet",
    subtitle: "Freight forwarder delivery acknowledgment for card-network review",
    rows: [
      ["Order ID", order.id],
      ["Order date", stamp(order.createdAt)],
      ["Amount", money(order.total)],
      ["Payment Intent", order.paymentIntentId || "Not recorded"],
      ["Customer name", customer],
      ["Customer email", order.contact.email || "Not recorded"],
      ["Customer phone", order.contact.phone || "Not recorded"],
      ["Client IP address", order.clientIp || "Not recorded"],
      ["Device / User-Agent", order.userAgent || "Not recorded"],
      ["Short device", shortUserAgent(order.userAgent)],
      ["Freight forwarder", order.dropoff.name],
      ["Warehouse address", formatPostalAddress(order.dropoff.address) || "Not recorded"],
      ["Room number", order.roomId],
      ["Pickup store", `${order.pickup.name}${formatPostalAddress(order.pickup.address) ? ` · ${formatPostalAddress(order.pickup.address)}` : ""}`],
      ["Terms version", order.termsVersion || "Not recorded"],
      ["Terms accepted at", stamp(order.termsAcceptedAt)],
      ["Delivery / tracking status", statusEn(order)],
      ["Drop-off photo", proof],
    ] as [string, string][],
    products: products.length > 0 ? products : ["No line items recorded"],
    terms: freightTermsText(order.dropoff.name, order.roomId),
  }
}

function layout(order: Order, font: GlyphFont | null, photo: PdfPhoto | null, signature: PdfPhoto | null) {
  const data = evidenceLines(order)
  const pages: DrawOp[][] = [[]]
  let y = PAGE_HEIGHT - MARGIN

  const ensure = (need: number) => {
    if (y - need >= MARGIN) return
    pages.push([])
    y = PAGE_HEIGHT - MARGIN
  }

  const add = (op: DrawOp) => {
    pages[pages.length - 1].push(op)
  }

  const write = (text: string, size: number, color?: [number, number, number], gap = 4) => {
    const lines = wrap(font, text, size, CONTENT_WIDTH)
    for (const line of lines) {
      ensure(size + gap)
      add({ kind: "text", text: line, size, x: MARGIN, y, color })
      y -= size + gap
    }
  }

  write(data.title, 18, [0.05, 0.05, 0.05], 6)
  write(data.subtitle, 10, [0.35, 0.35, 0.35], 10)
  add({ kind: "line", x1: MARGIN, y1: y + 4, x2: PAGE_WIDTH - MARGIN, y2: y + 4 })
  y -= 14

  write("Order and customer", 12, [0.05, 0.05, 0.05], 8)
  for (const [label, value] of data.rows) {
    write(`${label}: ${value}`, 10, [0.12, 0.12, 0.12], 4)
  }

  y -= 8
  write("Products", 12, [0.05, 0.05, 0.05], 8)
  for (const product of data.products) write(product, 10, [0.12, 0.12, 0.12], 4)

  y -= 8
  write("Drop-off delivery photo", 12, [0.05, 0.05, 0.05], 8)
  if (photo) {
    const maxHeight = 280
    const scale = Math.min(CONTENT_WIDTH / photo.width, maxHeight / photo.height)
    const drawW = photo.width * scale
    const drawH = photo.height * scale
    ensure(drawH + 12)
    y -= drawH
    add({ kind: "image", name: "Drop", x: MARGIN, y, w: drawW, h: drawH })
    y -= 12
  } else {
    write(order.deliveryPhoto ? "The stored drop-off photo could not be embedded." : "No drop-off photo is stored on this order.", 10, [0.35, 0.35, 0.35], 4)
  }

  y -= 8
  write("Customer acknowledgment", 12, [0.05, 0.05, 0.05], 8)
  write(data.terms, 10, [0.12, 0.12, 0.12], 5)
  y -= 6
  write(`The customer accepted these terms at ${stamp(order.termsAcceptedAt)} (version ${order.termsVersion || "unrecorded"}).`, 10, [0.12, 0.12, 0.12], 5)
  write(`Client IP address: ${order.clientIp || "Not recorded"}`, 10, [0.12, 0.12, 0.12], 6)
  y -= 4
  write("Customer signature", 12, [0.05, 0.05, 0.05], 8)
  if (signature) {
    const maxHeight = 120
    const scale = Math.min(CONTENT_WIDTH / signature.width, maxHeight / signature.height, 1)
    const drawW = signature.width * scale
    const drawH = signature.height * scale
    ensure(drawH + 12)
    y -= drawH
    add({ kind: "image", name: "Sign", x: MARGIN, y, w: drawW, h: drawH })
    y -= 12
  } else {
    write("No signature is stored on this order.", 10, [0.35, 0.35, 0.35], 4)
  }
  write("This packet was generated from the merchant order record for submission with a Stripe dispute response.", 9, [0.35, 0.35, 0.35], 4)

  return { pages, texts: pages.flatMap((page) => page.flatMap((op) => (op.kind === "text" ? [op.text] : []))) }
}

function renderPage(ops: DrawOp[], font: GlyphFont | null) {
  const lines: string[] = []
  for (const op of ops) {
    if (op.kind === "line") {
      lines.push("0.75 0.75 0.75 RG")
      lines.push(`${op.x1.toFixed(2)} ${op.y1.toFixed(2)} m ${op.x2.toFixed(2)} ${op.y2.toFixed(2)} l S`)
      continue
    }
    if (op.kind === "image") {
      lines.push("q")
      lines.push(`${op.w.toFixed(2)} 0 0 ${op.h.toFixed(2)} ${op.x.toFixed(2)} ${op.y.toFixed(2)} cm`)
      lines.push(`/${op.name} Do`)
      lines.push("Q")
      continue
    }
    const [r, g, b] = op.color ?? [0, 0, 0]
    lines.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`)
    lines.push("BT")
    lines.push(`/F1 ${op.size} Tf`)
    lines.push(`${op.x.toFixed(2)} ${op.y.toFixed(2)} Td`)
    if (font) lines.push(`<${hexGlyphs(font, op.text)}> Tj`)
    else lines.push(`(${pdfEscape(winAnsi(op.text))}) Tj`)
    lines.push("ET")
  }
  return lines.join("\n")
}

export async function buildDisputePdf(order: Order) {
  const [font, photo] = await Promise.all([loadFont(), loadDeliveryPhoto(order.deliveryPhoto)])
  const signature = decodeSignaturePng(order.customerSignature)
  const { pages, texts } = layout(order, font, photo, signature)
  const doc = new PdfDoc()
  const catalog = doc.add("<< /Type /Catalog /Pages 2 0 R >>")
  const pagesId = 2
  doc.add("<< /Type /Pages /Kids [] /Count 0 >>")

  let fontId = 0
  if (font) {
    const descriptor = doc.add("FONT_DESCRIPTOR")
    const fileId = doc.add(streamObject(font.bytes))
    const toUnicode = doc.add(streamObject(toUnicodeMap(font, texts)))
    const cid = doc.add(
      `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${font.name.replace(/[^A-Za-z0-9]/g, "") || "EmbeddedSans"} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /DW 1000 /W [${widths(font)}] /CIDToGIDMap /Identity >>`,
    )
    fontId = doc.add(
      `<< /Type /Font /Subtype /Type0 /BaseFont /${font.name.replace(/[^A-Za-z0-9]/g, "") || "EmbeddedSans"} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${toUnicode} 0 R >>`,
    )
    const scale = 1000 / font.unitsPerEm
    doc.set(
      descriptor,
      `<< /Type /FontDescriptor /FontName /${font.name.replace(/[^A-Za-z0-9]/g, "") || "EmbeddedSans"} /Flags 32 /FontBBox [${font.bbox.map((n) => Math.round(n * scale)).join(" ")}] /ItalicAngle 0 /Ascent ${Math.round(font.ascent * scale)} /Descent ${Math.round(font.descent * scale)} /CapHeight ${Math.round(font.ascent * scale)} /StemV 80 /FontFile2 ${fileId} 0 R >>`,
    )
  } else {
    fontId = doc.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
  }

  const images: string[] = []
  if (photo) {
    const imageId = doc.add(
      streamObject(
        compressPhoto(photo),
        `/Type /XObject /Subtype /Image /Width ${photo.width} /Height ${photo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode`,
      ),
    )
    images.push(`/Drop ${imageId} 0 R`)
  }
  if (signature) {
    const imageId = doc.add(
      streamObject(
        compressPhoto(signature),
        `/Type /XObject /Subtype /Image /Width ${signature.width} /Height ${signature.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode`,
      ),
    )
    images.push(`/Sign ${imageId} 0 R`)
  }
  const xObject = images.length > 0 ? ` /XObject << ${images.join(" ")} >>` : ""

  const pageIds: number[] = []
  for (const ops of pages) {
    const contentId = doc.add(streamObject(renderPage(ops, font)))
    const pageId = doc.add(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >>${xObject} >> >>`,
    )
    pageIds.push(pageId)
  }
  doc.set(pagesId, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`)
  return doc.build(catalog)
}
