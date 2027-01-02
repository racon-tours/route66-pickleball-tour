#!/usr/bin/env node
/**
 * Writes WeTravel's current fares into the date rows on the home page and /availability
 * (Mike, 2 Jan 2027: "lets use a script to update the website prices twice a day instead").
 *
 *   node tools/update_prices.mjs          update index.html and availability.html
 *   node tools/update_prices.mjs --check  report only, write nothing
 *
 * .github/workflows/update-prices.yml runs it twice a day and publishes only when a price changed. Run it by hand
 * after a price change that can't wait. WeTravel stays the only price source: never edit the rows' prices yourself.
 * A departure that can't be read keeps the prices it already shows, and the run ends in an error so it is seen.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { packages } from "../netlify/lib/availability.mts";

const PAGES = ["index.html", "availability.html"];
const file = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url));
const ROW = /(<a class="wt-dep [^>]*data-uuid="(\d{10})"[^>]*><span class="wt-date">[^<]*<\/span>)(<span class="wt-fares">.*?<\/span><!--\/fares-->)?(<span class="wt-go">)/g;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const faresHtml = ({ pkgs, soldOut }) => `<span class="wt-fares">${pkgs.map((p) =>
  `<span class="wt-fare"><b>${esc(p.name)}</b><span>${p.open && !soldOut
    ? `$${p.dollars.toLocaleString("en-US")}<small> pp</small>` : "Sold out"}</span></span>`).join("")}</span><!--/fares-->`;

/** fares: Map of uuid to its HTML; "" takes the prices off (no longer on sale); missing keeps what is there. */
export const patch = (html, fares) => html.replace(ROW, (_, start, uuid, old = "", go) =>
  start + (fares.has(uuid) ? fares.get(uuid) : old) + go);

async function read(uuid) {
  let why;
  for (let i = 0; i < 4; i++) {
    if (i) await new Promise((r) => setTimeout(r, 5000 * i));
    try {
      const p = await packages(uuid);
      if (p) return p;
      why = "unexpected answer (not public, or prices that don't look right)";
    } catch (e) { why = e.message; }
  }
  throw new Error(why);
}

async function main() {
  const html = Object.fromEntries(PAGES.map((n) => [n, readFileSync(file(n), "utf8")]));
  const ids = PAGES.map((n) => [...html[n].matchAll(ROW)].map((m) => m[2]));
  if (!ids[0].length || ids[0].join() !== ids[1].join()) throw new Error("The two pages' date rows are missing or don't match; nothing changed");
  const fares = new Map(), failed = [];
  let onSale = 0;
  for (const uuid of ids[0]) {
    try {
      const p = await read(uuid);
      if (p.onSale) onSale++;
      fares.set(uuid, p.onSale ? faresHtml(p) : "");
      console.log(uuid, p.onSale ? p.pkgs.map((x) => `${x.name} ${x.open && !p.soldOut ? "$" + x.dollars : "sold out"}`).join(" · ") : "no longer on sale");
    } catch (e) { failed.push(uuid); console.error(`::error::${uuid} kept its old prices: ${e.message}`); }
  }
  if (!onSale) throw new Error("WeTravel shows nothing on sale, which can't be right; nothing changed");
  for (const n of PAGES) {
    const next = patch(html[n], fares);
    console.log(n, next === html[n] ? "unchanged" : "updated");
    if (next !== html[n] && !process.argv.includes("--check")) writeFileSync(file(n), next);
  }
  if (failed.length) process.exitCode = 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
