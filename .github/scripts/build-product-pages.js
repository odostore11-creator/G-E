// Builds product/<id>.html for every product in index.html.
// Each file holds that product's name, price and photo for link previews
// (WhatsApp, Instagram, Facebook...) and then opens the product in the shop.
// Run by .github/workflows/product-pages.yml whenever index.html changes.
// Run by hand: node .github/scripts/build-product-pages.js
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..", "..");
const SITE = "https://gande.shop";
const OUT = path.join(ROOT, "product");

const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const imgMatch = html.match(/var IMG\s*=\s*("[^"]*")/);
const start = html.indexOf("var PRODUCTS = [");
const end = html.indexOf("\n  ];", start);
if (!imgMatch || start < 0 || end < 0) throw new Error("Could not find IMG or the PRODUCTS list in index.html");

const ctx = { IMG: JSON.parse(imgMatch[1]) };
vm.runInNewContext(html.slice(start, end + 5).replace("var PRODUCTS", "this.PRODUCTS"), ctx);
const products = ctx.PRODUCTS;
if (!Array.isArray(products) || !products.length) throw new Error("PRODUCTS list is empty");

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const abs = u => !u ? SITE + "/og-image.jpg" : /^https?:\/\//.test(u) ? u : SITE + "/" + u.replace(/^\//, "");
const short = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
const seen = new Set();
for (const p of products) {
  if (!p || !/^[A-Za-z0-9_-]+$/.test(p.id || "") || seen.has(p.id)) continue;
  seen.add(p.id);
  const img = abs((p.images && p.images[0]) || p.img);
  const title = p.name + " — G&E";
  const price = typeof p.price === "number" ? "EGP " + p.price.toLocaleString("en-US") : "";
  const desc = [price, short(p.desc, 150) || "Original & imported K-pop merch. Order online, shipping across Egypt."].filter(Boolean).join(" · ");
  const url = SITE + "/product/" + p.id;
  fs.writeFileSync(path.join(OUT, p.id + ".html"), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="G&amp;E">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:alt" content="${esc(p.name)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(img)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<style>html,body{margin:0;background:#2b1c46}</style>
<!-- Made automatically from index.html — do not edit by hand. -->
<script>location.replace("/?p=" + encodeURIComponent(location.pathname + location.search) + location.hash);</script>
</head>
<body></body>
</html>
`);
}
console.log("Wrote " + seen.size + " product pages to product/");
