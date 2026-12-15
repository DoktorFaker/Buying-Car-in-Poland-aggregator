/* Car listing parsers for Polish portals. UMD: works in the browser (window.SearchParser) and in Node (require). */
(function (root) {
  "use strict";

  const MAKES = [
    "Alfa Romeo", "Aston Martin", "Land Rover", "Mercedes-Benz", "Rolls-Royce", "Lynk & Co",
    "Abarth", "Acura", "Audi", "BMW", "BYD", "Cadillac", "Chevrolet", "Chrysler", "Citroën", "Citroen", "Cupra",
    "Dacia", "Daewoo", "Daihatsu", "Dodge", "DS", "Ferrari", "Fiat", "Ford", "Genesis", "Honda", "Hyundai",
    "Infiniti", "Isuzu", "Jaguar", "Jeep", "Kia", "Lada", "Lamborghini", "Lancia", "Lexus", "Maserati", "Mazda",
    "Mercedes", "MG", "Mini", "Mitsubishi", "Nissan", "Opel", "Peugeot", "Polestar", "Porsche", "Renault",
    "Rover", "Saab", "Seat", "Skoda", "Škoda", "Smart", "SsangYong", "Subaru", "Suzuki", "Tesla", "Toyota",
    "Volkswagen", "VW", "Volvo", "Omoda", "Jaecoo", "Leapmotor", "Xpeng", "Zeekr"
  ];
  const MAKE_ALIASES = { "vw": "Volkswagen", "mercedes": "Mercedes-Benz", "citroen": "Citroën", "skoda": "Škoda", "ds": "DS Automobiles", "ds automobiles": "DS Automobiles" };

  function fold(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase();
  }
  function num(s) {
    if (s == null) return null;
    if (typeof s === "number") return isFinite(s) ? s : null;
    const m = String(s).replace(/[\s\u00a0\u202f]/g, "").replace(",", ".").match(/\d+(?:\.\d+)?/);
    return m ? Number(m[0]) : null;
  }
  function canonMake(raw) {
    if (!raw) return null;
    const f = fold(raw).replace(/[-_]/g, " ").trim();
    if (MAKE_ALIASES[f]) return MAKE_ALIASES[f];
    for (const m of MAKES) if (fold(m).replace(/-/g, " ") === f) return MAKE_ALIASES[fold(m)] || m;
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  /** Detect make and model from a free title like "Audi A6 C7 3.0 tfsi quattro". */
  function makeModelFromTitle(title) {
    const t = fold(title).replace(/[*|/]/g, " ");
    for (const m of MAKES) {
      const fm = fold(m);
      const re = new RegExp("(^|[^a-z])" + fm.replace(/[.*+?^${}()|[\]\\&]/g, "\\$&") + "(?![a-z])");
      const hit = re.exec(t);
      if (hit) {
        const rest = t.slice(hit.index + hit[0].length).trim().split(/\s+/);
        let model = rest[0] || null;
        if (model && /^(klasa|class|seria|series)$/.test(model) && rest[1]) model = model + " " + rest[1];
        if (model && !/[a-z0-9]/.test(model)) model = null;
        return { make: canonMake(m), model: model ? (model.length <= 3 || (/\d/.test(model) && model.length <= 6)) ? model.toUpperCase() : model.charAt(0).toUpperCase() + model.slice(1) : null };
      }
    }
    return { make: null, model: null };
  }

  const FUELS = [
    ["Hybryda plug-in", /plug[- ]?in|phev/],
    ["Elektryczny", /elektry|electric|\bev\b|bev/],
    ["Hybryda", /hybry|hybrid|hev/],
    ["Benzyna+LPG", /lpg|gaz/],
    ["Diesel", /diesel|\btdi\b|\bcdti\b|\bdci\b|\bhdi\b|\bcrdi\b|\btdci\b|\bd4d\b|\bjtd/],
    ["Benzyna", /benzyn|petrol|\btsi\b|\btfsi\b|\bmpi\b|\bvti\b|\btce\b/]
  ];
  function normFuel(s) {
    const f = fold(s);
    if (!f) return null;
    for (const [name, re] of FUELS) if (re.test(f)) return name;
    return null;
  }
  function normGearbox(s) {
    const f = fold(s);
    if (/automat|dsg|cvt|tiptronic|s tronic|steptronic|automatic/.test(f)) return "Automatyczna";
    if (/manual/.test(f)) return "Manualna";
    return null;
  }

  function listingKey(url) {
    try {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
      let id = null;
      let m;
      if ((m = u.pathname.match(/-ID([A-Za-z0-9]+)\.html/))) id = m[1];
      else if ((m = u.pathname.match(/-nr(\d{6,10})/))) id = m[1];
      else if ((m = u.pathname.match(/-ID([A-Za-z0-9]+)\.html|CID\d+-ID([A-Za-z0-9]+)/))) id = m[1] || m[2];
      else if ((m = u.pathname.match(/(\d{6,10})(?!.*\d{6,10})/))) id = m[1];
      return host + ":" + (id || u.pathname.replace(/\/$/, ""));
    } catch (e) { return String(url); }
  }

  function base(source, url) {
    return {
      key: listingKey(url), source, url, title: "", make: null, model: null, version: null, year: null,
      mileageKm: null, price: null, currency: "PLN", negotiable: false, fuel: null, gearbox: null,
      engineCc: null, powerHp: null, body: null, city: null, region: null, photo: null,
      sellerType: null, createdAt: null, damaged: false, origin: null
    };
  }

  const CM = root.CarModels || (typeof require !== "undefined" ? (() => { try { return require("./models.js"); } catch (e) { return null; } })() : null);
  function finish(l) {
    if (!l.make || !l.model) {
      const mm = makeModelFromTitle(l.title);
      l.make = l.make || mm.make;
      l.model = l.model || mm.model;
    }
    if (l.make) l.make = canonMake(l.make);
    if (CM && l.make && l.model) l.model = CM.normalizeModel(l.make, l.model);
    if (!l.fuel) l.fuel = normFuel(l.title);
    if (!l.gearbox) l.gearbox = normGearbox(l.title);
    const t = fold(l.title);
    if (/uszkodz|rozbit|na czesci|po wypadku|zalan|do naprawy|nie odpala|damaged/.test(t)) l.damaged = true;
    return l;
  }

  // ---------- Otomoto (Next.js __NEXT_DATA__) ----------
  function extractScriptJson(html, id) {
    const re = new RegExp('<script[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)</script>');
    const m = html.match(re);
    if (!m) return null;
    try { return JSON.parse(m[1]); } catch (e) { return null; }
  }
  /** Walk any JSON tree; JSON strings that look like objects are parsed too (urqlState). */
  function walk(node, visit, depth) {
    depth = depth || 0;
    if (depth > 40 || node == null) return;
    if (typeof node === "string") {
      if (node.length > 50 && (node[0] === "{" || node[0] === "[") && /oferta|"price"/.test(node)) {
        try { walk(JSON.parse(node), visit, depth + 1); } catch (e) { /* not JSON */ }
      }
      return;
    }
    if (typeof node !== "object") return;
    if (!Array.isArray(node)) visit(node);
    for (const k in node) walk(node[k], visit, depth + 1);
  }
  function paramMap(params) {
    const out = {};
    if (!Array.isArray(params)) return out;
    for (const p of params) {
      if (!p || !p.key) continue;
      out[p.key] = p.value != null && typeof p.value !== "object" ? p.value : (p.displayValue || (p.value && (p.value.key || p.value.label || p.value.value)) || p.normalizedValue);
      if (p.displayValue) out[p.key + "_label"] = p.displayValue;
    }
    return out;
  }
  function otomotoNode(n) {
    const url = n.url;
    const l = base("otomoto", url);
    l.title = n.title || "";
    const pr = n.price || {};
    const amount = pr.amount || pr;
    l.price = num(amount.units != null ? amount.units : amount.value);
    l.currency = amount.currencyCode || pr.currency || "PLN";
    const p = paramMap(n.parameters);
    l.make = p.make_label || p.make || null;
    l.model = p.model_label || p.model || null;
    l.version = p.version_label || null;
    l.year = num(p.year);
    l.mileageKm = num(p.mileage);
    l.fuel = normFuel(p.fuel_type_label || p.fuel_type);
    l.gearbox = normGearbox(p.gearbox_label || p.gearbox);
    l.engineCc = num(p.engine_capacity);
    l.powerHp = num(p.engine_power);
    l.body = p.body_type_label || null;
    if (p.damaged === "1" || p.damaged === 1 || /^tak$/i.test(p.damaged_label || "")) l.damaged = true;
    if (p.no_accident === "1" || /^tak$/i.test(p.no_accident_label || "")) l.noAccident = true;
    const loc = n.location || {};
    l.city = (loc.city && loc.city.name) || null;
    l.region = (loc.region && loc.region.name) || null;
    const th = n.thumbnail || {};
    l.photo = th.x2 || th.x1 || th.url || null;
    l.createdAt = n.createdAt || null;
    if (n.sellerLink || n.dealer) l.sellerType = "dealer";
    if (n.priceEvaluation && n.priceEvaluation.indicator) l.portalPriceRating = n.priceEvaluation.indicator;
    return finish(l);
  }
  function parseOtomoto(html) {
    const data = extractScriptJson(html, "__NEXT_DATA__");
    const out = [];
    const seen = new Set();
    if (data) {
      walk(data, (n) => {
        if (typeof n.url === "string" && /otomoto\.pl\/.*oferta\/.+-ID[A-Za-z0-9]+\.html/.test(n.url) && (n.price || n.parameters)) {
          const k = listingKey(n.url);
          if (!seen.has(k)) { seen.add(k); out.push(otomotoNode(n)); }
        }
      });
    }
    return out.length ? out : parseGeneric(html, "otomoto");
  }

  // ---------- OLX (allowed JSON API /api/v1/offers/ and __PRERENDERED_STATE__) ----------
  function olxItem(a) {
    const l = base("olx", a.url);
    l.title = a.title || "";
    const p = {};
    for (const x of a.params || []) p[x.key] = x;
    const priceP = p.price && p.price.value;
    if (priceP) { l.price = num(priceP.value); l.currency = priceP.currency || "PLN"; l.negotiable = !!priceP.negotiable; }
    if (a.price && a.price.regularPrice) { l.price = num(a.price.regularPrice.value); l.currency = a.price.regularPrice.currencyCode || "PLN"; l.negotiable = !!a.price.regularPrice.negotiable; }
    const v = (k) => { const x = p[k]; if (!x) return null; const val = x.value; return x.normalizedValue || (val && typeof val === "object" ? (val.key || val.label) : val); };
    const lbl = (k) => { const x = p[k]; if (!x) return null; return (x.value && x.value.label) || x.value || x.normalizedValue; };
    l.year = num(v("year"));
    l.mileageKm = num(v("milage") || v("mileage"));
    l.fuel = normFuel(lbl("petrol") || lbl("fuel"));
    l.gearbox = normGearbox(lbl("transmission") || lbl("gearbox"));
    l.engineCc = num(v("enginesize"));
    l.powerHp = num(v("enginepower"));
    l.model = lbl("model") || null;
    l.body = lbl("car_body") || null;
    const loc = a.location || {};
    l.city = (loc.city && loc.city.name) || loc.cityName || null;
    l.region = (loc.region && loc.region.name) || loc.regionName || null;
    const ph = (a.photos || [])[0];
    if (ph) l.photo = typeof ph === "string" ? ph : (ph.link || "").replace("{width}", "400").replace("{height}", "300");
    l.createdAt = a.created_time || a.createdTime || null;
    if (a.business != null) l.sellerType = a.business || a.isBusiness ? "dealer" : "private";
    if (a.isBusiness != null) l.sellerType = a.isBusiness ? "dealer" : "private";
    if (p.state && /uszkodz|damaged/.test(fold(lbl("state")))) l.damaged = true;
    // OLX cross-posts Otomoto ads; keep the OLX link but note it
    if (/otomoto\.pl/.test(a.url || "")) l.source = "otomoto";
    return finish(l);
  }
  function parseOlxApi(jsonText) {
    let j;
    try { j = typeof jsonText === "string" ? JSON.parse(jsonText) : jsonText; } catch (e) { return []; }
    const arr = (j && j.data) || [];
    return arr.filter((a) => a && a.url).map(olxItem);
  }
  function parseOlxHtml(html) {
    const m = html.match(/window\.__PRERENDERED_STATE__\s*=\s*("(?:\\.|[^"\\])*")/);
    if (m) {
      try {
        const state = JSON.parse(JSON.parse(m[1]));
        const ads = (state.listing && state.listing.listing && state.listing.listing.ads) || [];
        if (ads.length) return ads.filter((a) => a && a.url).map(olxItem);
      } catch (e) { /* fall back */ }
    }
    return parseGeneric(html, "olx");
  }

  // ---------- Generic link-chunk parser (HTML or r.jina.ai markdown) ----------
  const LINK_PATTERNS = {
    otomoto: [{ re: /(?:https?:\/\/(?:www\.)?otomoto\.pl)?\/osobowe\/oferta\/[a-z0-9-]+-ID[A-Za-z0-9]+\.html/g, base: "https://www.otomoto.pl" }],
    olx: [{ re: /(?:https?:\/\/(?:www\.)?olx\.pl)?\/d\/oferta\/[a-z0-9-]+-CID5-ID[A-Za-z0-9]+\.html/g, base: "https://www.olx.pl" }],
    sprzedajemy: [{ re: /(?:https?:\/\/(?:www\.)?sprzedajemy\.pl)?\/[a-z0-9-]+-nr\d{6,10}/g, base: "https://sprzedajemy.pl" }]
  };
  function stripTags(s) {
    return s.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
      .replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ");
  }
  function firstImg(chunk) {
    const re = /(?:data-src|src|srcset)="(https:\/\/[^"\s]+?\.(?:jpe?g|webp|png)[^"\s]*)"|!\[[^\]]*\]\((https:\/\/[^)\s]+)\)/gi;
    let m;
    while ((m = re.exec(chunk))) {
      const u = m[1] || m[2];
      if (!/logo|icon|\.svg|sprite|placeholder|avatar/i.test(u)) return u;
    }
    return null;
  }
  function chunkFacts(text) {
    const t = text;
    const f = {};
    const pm = t.match(/(?<![\d.,])(\d{1,3}(?:[ \u00a0.]\d{3})+|\d{4,7})(?:[,.]\d{2})?\s*(?:zł|PLN)/i);
    if (pm) f.price = num(pm[1].replace(/[ .\u00a0]/g, ""));
    const em = t.match(/(?:€|EUR)\s*(\d{1,3}(?:[ \u00a0.]\d{3})+|\d{3,6})|(\d{1,3}(?:[ \u00a0.]\d{3})+|\d{3,6})\s*(?:€|EUR)/);
    if (!f.price && em) { f.price = num((em[1] || em[2]).replace(/[ .\u00a0]/g, "")); f.currency = "EUR"; }
    // lowercase "km" = kilometres; uppercase "KM" = horsepower in Polish
    const km = t.match(/(?<![\d.,])(\d{1,3}(?:[ \u00a0.]\d{3})+|\d{1,7})\s*km(?![a-zA-Z\/])/);
    if (km) f.mileageKm = num(km[1].replace(/[ .\u00a0]/g, ""));
    const ym = t.match(/(?:rok produkcji|rocznik|\b)((?:19[89]|20[0-2])\d)(?:\s*r\.?|\b)/i);
    if (ym) f.year = Number(ym[1]);
    const cc = t.match(/(\d[ \u00a0]?\d{3})\s*cm3/i);
    if (cc) f.engineCc = num(cc[1].replace(/[ \u00a0]/g, ""));
    const hp = t.match(/(\d{2,4})\s*(?:KM|HP|PS)\b/);
    if (hp) f.powerHp = Number(hp[1]);
    f.fuel = normFuel(t);
    f.gearbox = normGearbox(t);
    if (/do negocjacji/i.test(t)) f.negotiable = true;
    return f;
  }
  function parseGeneric(text, source) {
    const pats = LINK_PATTERNS[source] || [].concat(...Object.values(LINK_PATTERNS));
    const hits = [];
    for (const p of pats) {
      p.re.lastIndex = 0;
      let m;
      while ((m = p.re.exec(text))) {
        const raw = m[0];
        if (!/^https?:/.test(raw)) {
          const before = text.slice(Math.max(0, m.index - 6), m.index);
          if (!/href="$|\]\($/.test(before)) continue;
        }
        hits.push({ idx: m.index, url: /^https?:/.test(raw) ? raw : p.base + raw });
      }
    }
    hits.sort((a, b) => a.idx - b.idx);
    const out = [];
    const seen = new Set();
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      const k = listingKey(h.url);
      if (seen.has(k)) continue;
      let end = text.length;
      for (let j = i + 1; j < hits.length; j++) if (listingKey(hits[j].url) !== k) { end = hits[j].idx; break; }
      const chunkRaw = text.slice(Math.max(0, h.idx - 400), Math.min(end, h.idx + 2500));
      const chunk = stripTags(text.slice(h.idx, Math.min(end, h.idx + 2500)));
      const f = chunkFacts(chunk);
      if (!f.price) continue;
      seen.add(k);
      const l = base(source || hostSource(h.url), h.url);
      const tm = text.slice(h.idx, Math.min(end, h.idx + 800)).match(/title="([^"]{4,160})"|>\s*([^<>]{6,160}?)\s*<\/(?:h\d|a|p)>|\[([^\]]{4,160})\]\(/);
      l.title = (tm && (tm[1] || tm[2] || tm[3]) || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/^(?:zobacz szczeg[oó][lł]y og[lł]oszenia|zobacz og[lł]oszenie)\s*/i, "").trim();
      if (!l.title) l.title = decodeURIComponent(new URL(h.url).pathname.split("/").pop()).replace(/-nr\d+|-ID\w+\.html|-CID5/g, "").replace(/-/g, " ");
      Object.assign(l, f);
      l.photo = firstImg(chunkRaw);
      out.push(finish(l));
    }
    return out;
  }
  function hostSource(url) {
    if (/otomoto\.pl/.test(url)) return "otomoto";
    if (/olx\.pl/.test(url)) return "olx";
    if (/sprzedajemy\.pl/.test(url)) return "sprzedajemy";
    return "other";
  }

  /** Dispatch by source and body type. */
  function parseResults(source, body, url) {
    if (!body) return [];
    const trimmed = body.trim();
    if (source === "olx" && (trimmed[0] === "{" || /\/api\/v1\/offers/.test(url || ""))) return parseOlxApi(trimmed);
    if (source === "olx") return parseOlxHtml(body);
    if (source === "otomoto") return parseOtomoto(body);
    return parseGeneric(body, source);
  }

  /** Details of one listing page (used by the "Check a listing" tab). */
  function parseDetails(html, url) {
    const source = hostSource(url);
    let l = null;
    const nd = extractScriptJson(html, "__NEXT_DATA__");
    if (nd) {
      walk(nd, (n) => {
        if (l) return;
        if (n.price && (n.parameters || n.details || n.mainFeatures) && (n.title || n.url)) {
          l = otomotoNode(Object.assign({ url: url }, n));
          const d = paramMap(n.details || []);
          if (!l.year && d.year) l.year = num(d.year);
          if (!l.mileageKm && d.mileage) l.mileageKm = num(d.mileage);
          l.description = stripTags(n.description || "").slice(0, 4000);
        }
      });
    }
    if (!l && source === "olx") {
      const list = parseOlxHtml(html);
      const k = listingKey(url);
      l = list.find((x) => x.key === k) || null;
    }
    const text = stripTags(html);
    if (!l) {
      l = base(source, url);
      const og = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i) || html.match(/<title>([^<]+)<\/title>/i) || text.match(/^#\s*(.+)$/m);
      l.title = og ? og[1].trim() : "";
      Object.assign(l, chunkFacts(text.slice(0, 20000)));
      const img = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
      l.photo = img ? img[1] : firstImg(html);
      l = finish(l);
    }
    l.text = (l.description || "") + " " + text.slice(0, 30000);
    return l;
  }

  const api = { parseResults, parseOtomoto, parseOlxApi, parseOlxHtml, parseGeneric, parseDetails, listingKey, makeModelFromTitle, normFuel, normGearbox, fold, num, hostSource, canonMake };
  root.SearchParser = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
