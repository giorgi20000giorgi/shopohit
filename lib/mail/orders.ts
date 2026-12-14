import { formatUsd } from "@/lib/products/markup"
import type { Order } from "@/lib/orders/types"
import { sendMail } from "@/lib/mail/send"

function lineSize(line: Order["lines"][number]) {
  return line.optionLabel || line.color || "—"
}

function invoiceBody(order: Order) {
  const rows = order.lines.map(
    (line) =>
      `ნივთი: ${line.name}\nზომა: ${lineSize(line)}\nფასი: ${formatUsd(line.price, true)} × ${line.qty}`,
  )
  return [
    `შეკვეთის ID: ${order.id}`,
    ...rows,
    `გადამზიდი: ${order.dropoff.name}`,
    `ოთახის ნომერი: ${order.roomId}`,
    `ჯამი: ${formatUsd(order.total, true)}`,
  ].join("\n\n")
}

export function sendOrderInvoice(order: Order) {
  const text = invoiceBody(order)
  const html = text
    .split("\n")
    .map((line) => `<p style="margin:0 0 8px">${escapeHtml(line) || "&nbsp;"}</p>`)
    .join("")
  return sendMail({
    to: order.contact.email,
    subject: `შეკვეთა ${order.id}`,
    text,
    html,
  })
}

export function sendDropoffNotice(order: Order, photo: { filename: string; content: Buffer }) {
  const text = [
    "შეკვეთა ჩაბარდა.",
    `შეკვეთის ID: ${order.id}`,
    `გადამზიდი: ${order.dropoff.name}`,
    `ოთახის ნომერი: ${order.roomId}`,
    "ჩაბარების ფოტო თანდართულია.",
  ].join("\n")
  return sendMail({
    to: order.contact.email,
    subject: `ჩაბარება ${order.id}`,
    text,
    html: text
      .split("\n")
      .map((line) => `<p style="margin:0 0 8px">${escapeHtml(line)}</p>`)
      .join(""),
    attachments: [photo],
  })
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}
