// Scan Polish car portals, evaluate listings and write data/report.json + data/new.json.
// Usage: node scripts/scan.mjs [--dry] [--pages N]
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SP = require(path.join(ROOT, "lib/search-parser.js"));
const CE = require(path.join(ROOT, "lib/evaluate.js"));
const CM = require(path.join(ROOT, "lib/models.js"));

const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const pagesArg = args.includes("--pages") ? Number(args[args.indexOf("--pages") + 1]) : null;

const UA = "Mozilla/5.0 (compatible; car-aggregator-pl/1.0; personal use)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const todayWarsaw = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });

async function readJson(p, fallback) {
  try { return JSON.parse(await readFile(path.join(ROOT, p), "utf8")); } catch { return fallback; }
}

function bad(body) {
  return !body || body.length < 600 || /captcha|access denied|are you a robot|just a moment/i.test(body.slice(0, 5000));
}

/** Fetch directly, then through r.jina.ai (markdown) as a fallback. */
export async function fetchText(url) {
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "pl-PL,pl;q=0.9" }, redirect: "follow" });
    const t = await r.text();
    if (r.ok && !bad(t)) return { body: t, via: "direct" };
    console.warn(`  direct ${r.status} for ${url}`);
  } catch (e) { console.warn(`  direct failed for ${url}: ${e.message}`); }
  if (/\/api\/v1\/offers/.test(url)) return { body: null, via: "none" };
  try {
    const r = await fetch("https://r.jina.ai/" + url, { headers: { "x-return-format": "html" } });
    const t = await r.text();
    if (r.ok && !bad(t)) return { body: t, via: "jina" };
  } catch (e) { console.warn(`  reader failed for ${url}: ${e.message}`); }
  return { body: null, via: "none" };
}

function enc(s) { return encodeURIComponent(s); }

/** Build search URLs that respect each portal's robots.txt (checked 2026-12-15). */
export function buildUrls(cfg) {
  const c = cfg.criteria || {};
  const pages = cfg.pages || {};
  const P = (n) => pagesArg || n;
  const urls = [];
  // Otomoto: query parameters are allowed; /api, /ajax, rss are not (not used).
  const oq = ["search[order]=created_at_first:desc"];
  if (c.priceMin) oq.push(`search[filter_float_price:from]=${c.priceMin}`);
  if (c.priceMax) oq.push(`search[filter_float_price:to]=${c.priceMax}`);
  if (c.yearMin) oq.push(`search[filter_float_year:from]=${c.yearMin}`);
  if (c.mileageMax) oq.push(`search[filter_float_mileage:to]=${c.mileageMax}`);
  const wp = cfg.watchPages || {};
  const bp = cfg.brandPages || {};
  // every make in lib/models.js (its page covers all of its models), unless "brands" lists only some
  const brands = (cfg.brands && cfg.brands.length ? cfg.brands : CM.makes()).map((m) => CM.slug(m) || m).filter(Boolean);
  const otoPaths = [["/osobowe", P(pages.otomoto || 3)]].concat(brands.map((b) => [`/osobowe/${enc(b)}`, bp.otomoto || 1])).concat((cfg.watch || []).map((w) => [`/osobowe/${enc(w.make)}${w.model ? "/" + enc(w.model) : ""}`, wp.otomoto || 1]));
  for (const [p, n] of otoPaths) for (let i = 1; i <= n; i++)
    urls.push({ source: "otomoto", url: `https://www.otomoto.pl${p}?${oq.join("&")}${i > 1 ? "&page=" + i : ""}` });
  // OLX: plain category pages with search[...] filters are allowed; ?q= is disallowed (not used).
  // (/api/v1/offers/ is allowed by robots.txt but answers 403 to GitHub runners, so the HTML pages are read instead.)
  const xq = ["search[order]=created_at:desc"];
  if (c.priceMin) xq.push(`search[filter_float_price:from]=${c.priceMin}`);
  if (c.priceMax) xq.push(`search[filter_float_price:to]=${c.priceMax}`);
  if (c.yearMin) xq.push(`search[filter_float_year:from]=${c.yearMin}`);
  const olxPaths = [["/motoryzacja/samochody/", P(pages.olx || 3)]].concat(brands.map((b) => [`/motoryzacja/samochody/${enc(b)}/`, bp.olx || 1])).concat((cfg.watch || []).map((w) => [`/motoryzacja/samochody/${enc(w.make)}/${w.model ? enc(w.model) + "/" : ""}`, wp.olx || 1]));
  for (const [p, n] of olxPaths) for (let i = 1; i <= n; i++)
    urls.push({ source: "olx", url: `https://www.olx.pl${p}?${xq.join("&")}${i > 1 ? "&page=" + i : ""}` });
  // Automarket (robots.txt allows all): popular list pages, cash-price offers only.
  for (let i = 1; i <= P(pages.automarket || 10); i++)
    urls.push({ source: "automarket", url: `https://automarket.pl/samochody/uzywane/wszystkie?is_company=0&sort_by=popular${i > 1 ? "&page=" + i : ""}` });
  // Superauto: query strings are disallowed, so only the first page of each list.
  urls.push({ source: "superauto", url: "https://www.superauto.pl/samochody-uzywane/osobowe" });
  urls.push({ source: "superauto", url: "https://www.superauto.pl/pewne-uzywane" });
  // AutoScout24: /lst? (any filter or page) is disallowed; path pages /lst/{make}[/{model}] are allowed. They list EU cars, priced in EUR.
  if (pages.autoscout24 !== 0) {
    for (const b of brands) urls.push({ source: "autoscout24", url: `https://www.autoscout24.pl/lst/${enc(b)}` });
    for (const w of cfg.watch || []) urls.push({ source: "autoscout24", url: `https://www.autoscout24.pl/lst/${enc(w.make)}/${enc(String(w.model).replace(/^seria-(\d)$/, "$1er"))}` });
  }
  // Sprzedajemy: inp_* filters and vmode= are disallowed, so read the plain newest list and filter in code.
  for (let i = 0; i < P(pages.sprzedajemy || 2); i++)
    urls.push({ source: "sprzedajemy", url: `https://sprzedajemy.pl/motoryzacja/samochody-osobowe${i ? "?offset=" + i * 30 : ""}` });
  return urls;
}

async function eurRate(fetcher) {
  try {
    const r = await fetch("https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json");
    const j = await r.json();
    const v = j && j.rates && j.rates[0] && j.rates[0].mid;
    if (v > 3 && v < 6) return v;
  } catch (e) { console.warn("NBP rate failed: " + e.message); }
  return 4.25;
}

export async function runScan({ cfg, fetcher = fetchText, previous = { listings: [] }, today = todayWarsaw(), delayMs, eur } = {}) {
  const urls = buildUrls(cfg);
  const eurPln = eur || (await eurRate());
  const found = new Map();
  const log = [];
  const delay = delayMs != null ? delayMs : cfg.delayMs || 2500;
  for (const { source, url } of urls) {
    const { body, via } = await fetcher(url);
    const items = body ? SP.parseResults(source, body, url) : [];
    log.push({ source, url, via, count: items.length });
    console.log(`${source.padEnd(12)} ${String(items.length).padStart(3)} via ${via}  ${url}`);
    for (const l of items) {
      if (l.currency === "EUR" && l.price) { l.priceEur = l.price; l.price = Math.round(l.price * eurPln); l.currency = "PLN"; }
      if (!found.has(l.key)) found.set(l.key, l);
    }
    if (delay) await sleep(delay);
  }
  const prevByKey = new Map((previous.listings || []).map((l) => [l.key, l]));
  const cutoff = new Date(Date.parse(today) - (cfg.keepDays || 30) * 864e5).toISOString().slice(0, 10);
  const all = new Map();
  for (const l of found.values()) {
    const p = prevByKey.get(l.key);
    l.firstSeen = p ? p.firstSeen : today;
    l.lastSeen = today;
    if (p && p.price && l.price && p.price !== l.price) l.priceHistory = (p.priceHistory || [{ date: p.firstSeen, price: p.price }]).concat([{ date: today, price: l.price }]);
    else if (p && p.priceHistory) l.priceHistory = p.priceHistory;
    all.set(l.key, l);
  }
  // keep recently seen listings that weren't on today's pages
  for (const p of previous.listings || []) if (!all.has(p.key) && p.lastSeen >= cutoff) all.set(p.key, p);
  let listings = [...all.values()].filter((l) => l.price && CE.matches(l, cfg.criteria));
  const market = CE.buildMarket([...all.values()]);
  for (const l of listings) {
    const e = CE.evaluate(l, market, { year: Number(today.slice(0, 4)) });
    l.eval = { score: e.score, label: e.label, parts: e.parts, medianPrice: e.medianPrice, priceVsMarket: e.priceVsMarket, comparables: e.comparables, kmPerYear: e.kmPerYear, red: e.red, good: e.good, totalCost: e.costs.total, notes: e.notes };
    if (l.priceHistory && l.priceHistory.length > 1) {
      const first = l.priceHistory[0].price;
      l.priceDrop = first > l.price ? Math.round((first - l.price) / first * 100) : 0;
    }
  }
  // keep the most recently seen listings when over the limit (not the best scored, so damaged and plain ones stay)
  listings.sort((a, b) => String(b.lastSeen).localeCompare(String(a.lastSeen)) || String(b.firstSeen).localeCompare(String(a.firstSeen)));
  listings = listings.slice(0, cfg.maxListings || 3000);
  listings.sort((a, b) => b.eval.score - a.eval.score);
  const fresh = listings.filter((l) => l.firstSeen === today);
  const bySource = {};
  for (const l of listings) bySource[l.source] = (bySource[l.source] || 0) + 1;
  const report = { generatedAt: new Date().toISOString(), date: today, eurPln, criteria: cfg.criteria, total: listings.length, newToday: fresh.length, bySource, log, listings };
  const newReport = { generatedAt: report.generatedAt, date: today, criteria: cfg.criteria, count: fresh.length, listings: fresh.slice(0, 200) };
  return { report, newReport };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cfg = await readJson("config/searches.json", {});
  const previous = await readJson("data/report.json", { listings: [] });
  const { report, newReport } = await runScan({ cfg, previous });
  console.log(`\n${report.total} listings in criteria, ${report.newToday} new today (${report.date}).`, report.bySource);
  const failed = report.log.filter((x) => x.count === 0);
  if (failed.length) console.warn(`${failed.length} of ${report.log.length} pages gave no listings.`);
  if (!DRY) {
    await mkdir(path.join(ROOT, "data"), { recursive: true });
    await writeFile(path.join(ROOT, "data/report.json"), JSON.stringify(report));
    await writeFile(path.join(ROOT, "data/new.json"), JSON.stringify(newReport, null, 1));
  }
}
