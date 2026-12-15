// Offline tests: parsers on small samples shaped like the portals' pages, and a full scan with a mocked fetcher.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { runScan, buildUrls } from "../scripts/scan.mjs";
const require = createRequire(import.meta.url);
const SP = require("../lib/search-parser.js");
const CE = require("../lib/evaluate.js");

const otoNode = (id, title, price, year, km, extra = {}) => ({
  id, title, url: `https://www.otomoto.pl/osobowe/oferta/${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-ID${id}.html`,
  price: { amount: { units: price, currencyCode: "PLN" } },
  parameters: [
    { key: "make", value: "toyota", displayValue: "Toyota" }, { key: "model", value: "corolla", displayValue: "Corolla" },
    { key: "year", value: String(year), displayValue: String(year) }, { key: "mileage", value: String(km), displayValue: km + " km" },
    { key: "fuel_type", value: "petrol", displayValue: "Benzyna" }, { key: "gearbox", value: "manual", displayValue: "Manualna" },
    { key: "engine_capacity", value: "1598", displayValue: "1 598 cm3" }, { key: "engine_power", value: "132", displayValue: "132 KM" }
  ],
  location: { city: { name: "Wrocław" }, region: { name: "Dolnośląskie" } },
  thumbnail: { x1: "https://ireland.apollo.olxcdn.com/v1/files/abc/image;s=320x240" }, createdAt: "2026-12-15T07:00:00Z", ...extra
});
const otoNodes = [
  otoNode("6ImA1", "Toyota Corolla 1.6 Comfort", 39900, 2018, 90000),
  otoNode("6ImA2", "Toyota Corolla 1.6", 52000, 2018, 120000),
  otoNode("6ImA3", "Toyota Corolla 1.6 Salon Polska", 48000, 2019, 70000),
  otoNode("6ImA4", "Toyota Corolla 1.6 Premium", 50000, 2017, 110000),
  otoNode("6ImA5", "Toyota Corolla 1.6 uszkodzony", 20000, 2018, 100000),
  otoNode("6ImA6", "Toyota Corolla 1.6 Active", 47000, 2018, 95000)
];
// Otomoto puts search data in urqlState as a JSON string
const nextData = { props: { pageProps: { urqlState: { "123": { data: JSON.stringify({ advertSearch: { edges: otoNodes.map((node) => ({ node })) } }) } } } } };
const otoHtml = `<html><body><div>x</div><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(nextData)}</script></body></html>` + " ".repeat(700);

const oto = SP.parseOtomoto(otoHtml);
assert.equal(oto.length, 6, "otomoto count");
assert.equal(oto[0].make, "Toyota"); assert.equal(oto[0].model, "Corolla");
assert.equal(oto[0].price, 39900); assert.equal(oto[0].year, 2018); assert.equal(oto[0].mileageKm, 90000);
assert.equal(oto[0].fuel, "Benzyna"); assert.equal(oto[0].powerHp, 132); assert.equal(oto[0].city, "Wrocław");
assert.equal(oto[4].damaged, true);

const olxApi = { data: [
  { id: 1, url: "https://www.olx.pl/d/oferta/skoda-octavia-2-0-tdi-CID5-IDabc123.html", title: "Skoda Octavia 2.0 TDI pierwszy właściciel", created_time: "2026-12-15T06:00:00+01:00", business: false,
    params: [ { key: "price", value: { value: 45000, currency: "PLN", negotiable: true } }, { key: "model", value: { key: "octavia", label: "Octavia" } },
      { key: "year", value: { key: "2017", label: "2017" } }, { key: "milage", value: { key: "180000", label: "180 000 km" } },
      { key: "petrol", value: { key: "diesel", label: "Diesel" } }, { key: "transmission", value: { key: "manual", label: "Manualna" } } ],
    location: { city: { name: "Kraków" }, region: { name: "Małopolskie" } }, photos: [{ link: "https://ireland.apollo.olxcdn.com/v1/files/x/image;s={width}x{height}" }] },
  { id: 2, url: "https://www.otomoto.pl/osobowe/oferta/skoda-octavia-ID6Xyz1.html", title: "Skoda Octavia", business: true,
    params: [ { key: "price", value: { value: 61000, currency: "PLN" } }, { key: "year", value: { key: "2018" } }, { key: "milage", value: { key: "150000" } } ] }
] };
const olx = SP.parseOlxApi(JSON.stringify(olxApi));
assert.equal(olx.length, 2);
assert.equal(olx[0].make, "Škoda"); assert.equal(olx[0].model, "Octavia"); assert.equal(olx[0].price, 45000);
assert.equal(olx[0].mileageKm, 180000); assert.equal(olx[0].fuel, "Diesel"); assert.equal(olx[0].sellerType, "private"); assert.equal(olx[0].negotiable, true);
assert.match(olx[0].photo, /s=400x300/);
assert.equal(olx[1].source, "otomoto"); assert.equal(olx[1].sellerType, "dealer");

const sprzHtml = `<ul>
<li><a href="/audi-a6-c7-3-0-tfsi-quattro-sucha-beskidzka-4-6bea9f-nr74263995" title="Audi A6 C7 3.0 tfsi quattro"><img data-src="https://thumbs.img-sprzedajemy.pl/1/a.jpg"></a><span>2013 r. 210 000 km Benzyna</span><span class="price">55 500 zł</span> do negocjacji Sucha Beskidzka</li>
<li><a href="/kia-sportage-1-7-strzelino-4-6bea9f-nr74182654" title="KIA Sportage 1.7"><img src="https://thumbs.img-sprzedajemy.pl/1/b.jpg"></a><span>82m2</span> 34 500 zł Strzelino</li>
</ul>` + " ".repeat(700);
const sp = SP.parseGeneric(sprzHtml, "sprzedajemy");
assert.equal(sp.length, 2);
assert.equal(sp[0].title, "Audi A6 C7 3.0 tfsi quattro"); assert.equal(sp[0].price, 55500); assert.equal(sp[0].year, 2013);
assert.equal(sp[0].mileageKm, 210000); assert.equal(sp[0].make, "Audi"); assert.equal(sp[0].model, "A6"); assert.equal(sp[0].negotiable, true);
assert.equal(sp[1].price, 34500); assert.equal(sp[1].make, "Kia");
assert.equal(sp[0].photo, "https://thumbs.img-sprzedajemy.pl/1/a.jpg");

// markdown from r.jina.ai
const md = `[Toyota Yaris 1.5 Hybrid](https://www.otomoto.pl/osobowe/oferta/toyota-yaris-ID6Qwe12.html)\n2020 · 60 000 km · Hybryda\n\n**64 900 PLN**\n`.padEnd(800, " ");
const mdL = SP.parseGeneric(md, "otomoto");
assert.equal(mdL.length, 1); assert.equal(mdL[0].price, 64900); assert.equal(mdL[0].model, "Yaris"); assert.equal(mdL[0].fuel, "Hybryda");

assert.equal(SP.listingKey("https://www.otomoto.pl/osobowe/oferta/audi-q7-ID6ImtJC.html"), "otomoto.pl:6ImtJC");
assert.equal(SP.listingKey("https://sprzedajemy.pl/kia-sportage-1-7-strzelino-4-6bea9f-nr74182654"), "sprzedajemy.pl:74182654");

// Evaluation
const market = CE.buildMarket(oto);
const ev = CE.evaluate(oto[0], market, { year: 2026 });
assert.ok(ev.medianPrice > 45000, "median from comparables");
assert.ok(ev.priceVsMarket < -10, "cheap one is below market");
const evDear = CE.evaluate(oto[1], market, { year: 2026 });
assert.ok(ev.score > evDear.score, "cheaper scores higher");
assert.ok(CE.evaluate(oto[4], market, { year: 2026 }).score <= 45, "damaged capped");
const c = CE.costs({ price: 40000, sellerType: "private" }, "");
assert.equal(c.items[0].amount, 800);

// robots-safe URLs
const urls = buildUrls({ criteria: { priceMax: 100000 }, pages: { otomoto: 1, olx: 1, sprzedajemy: 1 }, watch: [] });
for (const u of urls) { assert.ok(!/[?&]q=|inp_|vmode=|\/ajax\//.test(u.url), u.url); }
for (const u of buildUrls({ criteria: {}, pages: {}, watch: [{ make: "ford", model: "mustang" }] })) { assert.ok(!/autoscout24\.pl\/lst\/?\?|superauto\.pl\/.*\?/.test(u.url), u.url); }
assert.ok(urls.some((u) => u.url.startsWith("https://www.olx.pl/motoryzacja/samochody/?")));
assert.equal(SP.parseGeneric(`<a href="/mazda-cx-5-radzymin-4-6bea9f-nr74264760" title="zobacz szczegóły ogłoszenia Mazda CX-5 2.2 150KM 2014r">x</a> 34 800 zł`.padEnd(700), "sprzedajemy")[0].mileageKm, null);
assert.equal(SP.makeModelFromTitle("Mazda CX-5 2.2").model, "CX-5");

// Full scan with mocked fetcher, two days in a row
const cfg = { criteria: { priceMin: 10000, priceMax: 120000, excludeDamaged: true }, pages: { otomoto: 1, olx: 1, sprzedajemy: 1 }, watch: [] };
const fetcher = async (url) => ({ body: url.includes("otomoto") ? otoHtml : url.includes("olx") ? JSON.stringify(olxApi) : sprzHtml, via: "mock" });
const d1 = await runScan({ cfg, fetcher, today: "2026-12-14", delayMs: 0 });
assert.equal(d1.report.total, 9, "5 toyota (damaged excluded) + 2 olx + 2 sprzedajemy");
assert.equal(d1.newReport.count, 9);
const otoHtml2 = otoHtml.replace('"units\\":39900', '"units\\":37900');
const fetcher2 = async (url) => ({ body: url.includes("otomoto") ? otoHtml2 : url.includes("olx") ? JSON.stringify(olxApi) : sprzHtml, via: "mock" });
const d2 = await runScan({ cfg, fetcher: fetcher2, previous: d1.report, today: "2026-12-15", delayMs: 0 });
assert.equal(d2.newReport.count, 0, "nothing new on day 2");
const corolla = d2.report.listings.find((l) => l.key === "otomoto.pl:6ImA1");
assert.equal(corolla.firstSeen, "2026-12-14"); assert.equal(corolla.price, 37900); assert.equal(corolla.priceDrop, 5);
console.log("All tests passed.", d2.report.bySource, "top:", d2.report.listings[0].title, d2.report.listings[0].eval.score);
