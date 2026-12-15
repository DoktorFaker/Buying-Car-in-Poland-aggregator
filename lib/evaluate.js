/* Deal evaluation for used cars in Poland. UMD (browser: window.CarEval, Node: require). */
(function (root) {
  "use strict";
  const SP = root.SearchParser || (typeof require !== "undefined" ? require("./search-parser.js") : null);
  const fold = SP ? SP.fold : (s) => String(s || "").toLowerCase();

  const KM_PER_YEAR = 15000; // typical yearly mileage in Poland
  const FEES = {
    pccRate: 0.02,          // podatek PCC 2% when buying from a private person (no invoice), value over 1000 zł
    registration: 180.5,    // rejestracja with new plates (estimate)
    exciseSmall: 0.031,     // akcyza, imported car, engine <= 2000 cm3
    exciseLarge: 0.186,     // akcyza, engine > 2000 cm3
    inspection: 300,        // pre-purchase inspection at a garage (estimate)
    importHandling: 3000    // transport from the EU, translations, first technical inspection (estimate)
  };

  function median(arr) {
    const a = arr.filter((x) => x > 0).sort((x, y) => x - y);
    if (!a.length) return null;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function modelKey(l) {
    return (fold(l.make) + "|" + fold(l.model)).replace(/\s+/g, " ");
  }

  /** Build comparable price groups from all known listings (PLN only, not damaged). */
  function buildMarket(listings) {
    const groups = new Map();
    for (const l of listings) {
      if (!l.make || !l.model || !l.year || !l.price || l.currency !== "PLN" || l.damaged || l.import) continue;
      const k = modelKey(l);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push({ year: l.year, price: l.price, km: l.mileageKm, fuel: l.fuel, key: l.key });
    }
    return groups;
  }

  /** Comparables: same make/model, year ±1 (±2 if few), similar fuel when enough. */
  function comparables(l, market) {
    const g = market.get(modelKey(l)) || [];
    let c = g.filter((x) => x.key !== l.key && Math.abs(x.year - l.year) <= 1);
    if (c.length >= 6 && l.fuel) { const cf = c.filter((x) => x.fuel === l.fuel); if (cf.length >= 4) c = cf; }
    if (c.length < 4) c = g.filter((x) => x.key !== l.key && Math.abs(x.year - l.year) <= 2);
    return c;
  }

  const RED = [
    [/uszkodz|rozbit|po wypadku|powypadk|po dzwonie|po szkodzie/, "Uszkodzony / po wypadku", "Damaged / after an accident"],
    [/na czesci|nie odpala|niesprawn|do naprawy|silnik do remontu|stuka/, "Wymaga naprawy", "Needs repair"],
    [/zalan|po powodzi/, "Zalany", "Flood damage"],
    [/anglik|kierownica po prawej|\buk\b.*prawa/, "Kierownica po prawej (anglik)", "Right-hand drive"],
    [/cesja|przejecie leasingu|odstepne/, "Cesja leasingu – cena to nie pełny koszt", "Lease transfer – price is not the full cost"],
    [/do oplat|nieoplacon|bez oplat/, "Do opłat (akcyza i rejestracja)", "Not yet registered in PL (excise, registration)"],
    [/\bpo\s*(?:tuningu|chip)|chip ?tuning|stage ?[12]/, "Tuning – większe zużycie", "Tuned – higher wear"],
    [/bez ?(?:przegladu|oc)|brak przegladu/, "Brak przeglądu lub OC", "No inspection or insurance"]
  ];
  const GOOD = [
    [/salon polska|z polskiego salonu|kupiony w polsce/, "Salon Polska", "Bought new in Poland"],
    [/pierwszy wlasciciel|1 wlasciciel|i wlasciciel|jeden wlasciciel/, "Pierwszy właściciel", "First owner"],
    [/serwisowan|aso|ksiazka serwisowa|historia serwisowa/, "Historia serwisowa", "Service history"],
    [/bezwypadk/, "Bezwypadkowy (wg sprzedawcy)", "No accidents (seller says)"],
    [/faktura vat|fv ?23|vat 23/, "Faktura VAT", "VAT invoice"],
    [/gwarancj/, "Gwarancja", "Warranty"],
    [/garazowan/, "Garażowany", "Garaged"]
  ];

  function flags(text) {
    const t = fold(text);
    const red = [], good = [];
    for (const [re, pl, en] of RED) if (re.test(t)) red.push({ pl, en });
    for (const [re, pl, en] of GOOD) if (re.test(t)) good.push({ pl, en });
    return { red, good };
  }

  /** Purchase cost estimate on top of the asking price. */
  function costs(l, text) {
    const t = fold(text || l.title);
    const items = [];
    const privateSeller = !l.import && (l.sellerType === "private" || (l.sellerType == null && !/faktura|fv|vat/.test(t)));
    if (privateSeller && l.price > 1000) items.push({ pl: "PCC 2% (zakup od osoby prywatnej)", en: "PCC tax 2% (private seller)", amount: Math.round(l.price * FEES.pccRate), estimate: l.sellerType == null });
    if (l.import || /do oplat|nieoplacon|sprowadzon.*do rejestracji/.test(t)) {
      let rate = l.engineCc && l.engineCc > 2000 ? FEES.exciseLarge : FEES.exciseSmall;
      if (l.fuel === "Elektryczny" || l.fuel === "Hybryda plug-in") rate = 0;
      else if (l.fuel === "Hybryda") rate = rate / 2;
      if (rate) items.push({ pl: "Akcyza (import)", en: "Excise duty (import)", amount: Math.round(l.price * rate), estimate: true });
    }
    if (l.import) items.push({ pl: `Transport z ${l.country || "UE"}, tłumaczenia, badanie techniczne`, en: `Transport from ${l.country || "EU"}, translations, first inspection`, amount: FEES.importHandling, estimate: true });
    items.push({ pl: "Rejestracja i tablice", en: "Registration and plates", amount: FEES.registration, estimate: true });
    items.push({ pl: "Przegląd przed zakupem", en: "Pre-purchase inspection", amount: FEES.inspection, estimate: true });
    const extra = items.reduce((s, x) => s + x.amount, 0);
    return { items, extra, total: Math.round((l.price || 0) + extra) };
  }

  /** Score a listing /100 against the market. */
  function evaluate(l, market, opts) {
    opts = opts || {};
    const nowYear = opts.year || new Date().getFullYear();
    const text = (l.title || "") + " " + (l.text || "");
    const res = { score: 0, parts: {}, notes: [] };
    // 1. price vs comparables (45)
    const comps = l.currency === "PLN" ? comparables(l, market) : [];
    const med = comps.length >= 3 ? median(comps.map((c) => c.price)) : null;
    res.comparables = comps.length;
    res.medianPrice = med ? Math.round(med) : null;
    const importExtra = l.import ? costs(l, text).extra - FEES.registration - FEES.inspection : 0;
    if (med && l.price) {
      const diff = (l.price + importExtra - med) / med; // negative = cheaper; imports compared with their import costs
      res.priceVsMarket = Math.round(diff * 100);
      res.parts.price = Math.max(0, Math.min(45, Math.round(22.5 - diff * 75)));
    } else res.parts.price = 18;
    // 2. mileage vs age (20)
    const age = l.year ? Math.max(0.5, nowYear - l.year + 0.5) : null;
    if (age && l.mileageKm != null) {
      const perYear = l.mileageKm / age;
      res.kmPerYear = Math.round(perYear);
      res.parts.mileage = Math.max(0, Math.min(20, Math.round(20 - Math.max(0, perYear - 8000) / 1000)));
      if (l.mileageKm < 1000 && age > 2) res.notes.push({ pl: "Podejrzanie niski przebieg – sprawdź historię (historiapojazdu.gov.pl)", en: "Suspiciously low mileage – check history (historiapojazdu.gov.pl)" });
    } else res.parts.mileage = 8;
    // 3. age (10)
    res.parts.age = age ? Math.max(0, Math.round(10 - age * 0.6)) : 3;
    // 4. red / good flags (15)
    const fl = flags(text);
    res.red = fl.red; res.good = fl.good;
    let fs = 10 + Math.min(5, fl.good.length * 2) - fl.red.length * 6;
    if (l.damaged && !fl.red.length) { fs -= 6; res.red.push({ pl: "Uszkodzony", en: "Damaged" }); }
    res.parts.flags = Math.max(0, Math.min(15, fs));
    // 5. completeness (10)
    const known = ["year", "mileageKm", "fuel", "gearbox", "engineCc", "powerHp", "photo"].filter((k) => l[k] != null).length;
    res.parts.info = Math.round(known / 7 * 10);
    res.score = Object.values(res.parts).reduce((s, x) => s + x, 0);
    if (l.damaged || fl.red.some((r) => /Wymaga|Zalany/.test(r.pl))) res.score = Math.min(res.score, 45);
    res.costs = costs(l, text);
    res.label = res.score >= 75 ? "great" : res.score >= 60 ? "good" : res.score >= 45 ? "fair" : "weak";
    return res;
  }

  /** Apply user criteria (from config/searches.json or UI). */
  function matches(l, c) {
    if (!c) return true;
    if (c.priceMin && l.price < c.priceMin) return false;
    if (c.priceMax && l.price > c.priceMax) return false;
    if (c.yearMin && l.year && l.year < c.yearMin) return false;
    if (c.yearMax && l.year && l.year > c.yearMax) return false;
    if (c.mileageMax && l.mileageKm && l.mileageKm > c.mileageMax) return false;
    if (c.fuels && c.fuels.length && l.fuel && !c.fuels.includes(l.fuel)) return false;
    if (c.gearbox && l.gearbox && l.gearbox !== c.gearbox) return false;
    if (c.makes && c.makes.length && !c.makes.some((m) => fold(m) === fold(l.make))) return false;
    if (c.regions && c.regions.length && l.region && !c.regions.some((r) => fold(r) === fold(l.region))) return false;
    if (c.excludeDamaged && l.damaged) return false;
    if (l.currency && l.currency !== "PLN" && !c.allowEur) return false;
    return true;
  }

  const api = { evaluate, buildMarket, comparables, flags, costs, matches, median, FEES, KM_PER_YEAR };
  root.CarEval = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
