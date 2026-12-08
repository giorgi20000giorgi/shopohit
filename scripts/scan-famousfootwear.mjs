import { readFileSync, writeFileSync } from "node:fs"

const SOURCE_PREFIX = "famousfootwear:03591:"
const LIMIT = 2
const productsPath = new URL("../data/products.json", import.meta.url)

function readEnv(name) {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
  const line = text.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`))
  const value = line?.slice(name.length + 1).trim()
  if (!value) throw new Error(`${name} is missing from .env.local`)
  return value
}

async function storeSkus(token) {
  const response = await fetch("https://platform.cloud.coveo.com/rest/search/v3", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      organizationId: "caleresproduction4uzryqju",
      aq: "@storeid==03591",
      cq: "@source==20000_FamousFootwear_Catalog",
      searchHub: "FamousStoreLocator",
      numberOfResults: 1,
    }),
  })
  if (!response.ok) throw new Error("store lookup failed")
  const json = await response.json()
  const raw = json.results?.[0]?.raw
  if (raw?.storeid !== "03591" || !Array.isArray(raw.sku)) throw new Error("store lookup failed")
  return new Set(raw.sku.map(String))
}

const coveoToken = readEnv("FAMOUS_COVEO_TOKEN")
const uploadToken = readEnv("SCANNER_UPLOAD_TOKEN")
const site = process.env.SHOPOHIT_URL?.trim() || "https://shopohit.com"
const skus = await storeSkus(coveoToken)
const products = JSON.parse(readFileSync(productsPath, "utf8"))
const targets = products.filter((product) => String(product.source || "").startsWith(SOURCE_PREFIX)).slice(0, LIMIT)
if (targets.length === 0) throw new Error("no Famous Footwear products in data/products.json")

const payload = []
for (const product of targets) {
  const sizes = []
  let inStock = 0
  let outOfStock = 0
  for (const color of product.colors) {
    for (const size of color.sizes) {
      if (!size.sku) continue
      const qty = skus.has(size.sku) ? 1 : 0
      size.qty = qty
      sizes.push({ sku: size.sku, qty })
      if (qty > 0) inStock += 1
      else outOfStock += 1
    }
  }
  payload.push({ source: product.source, sizes })
  console.log(`${product.name}: in stock ${inStock}, out ${outOfStock}`)
}

writeFileSync(productsPath, `${JSON.stringify(products, null, 2)}\n`)

const response = await fetch(new URL("/api/scanners/famousfootwear", site), {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${uploadToken}`,
  },
  body: JSON.stringify({ products: payload }),
})
if (!response.ok) throw new Error(`upload failed (${response.status})`)
console.log(`uploaded to ${site}`)
