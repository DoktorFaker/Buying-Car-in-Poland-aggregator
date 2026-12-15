// Cloudflare Worker: static site + server-side reads of allowed car portals.
const ALLOWED = ["otomoto.pl", "olx.pl", "sprzedajemy.pl", "automarket.pl", "superauto.pl", "autoscout24.pl"];
// robots.txt paths that must never be read (checked 2026-12-15)
const BLOCKED_PATHS = [/autoscout24\.pl\/lst(?:-moto)?\/?\?/, /autoscout24\.pl\/oferta\/-/, /superauto\.pl\/.*\?(?!v=)/, /superauto\.pl\/(?:api|acp|rest|konto|o|of|oferta|galeria|iframe)\//, /\/ajax\//, /\/rss\//, /\/adprint\//, /\/drukuj\//, /\/i2\//, /\/konto\//, /\/myaccount\//, /[?&]q=/, /inp_/, /vmode=/, /lista-ofert\.atom/];
const UA = "Mozilla/5.0 (compatible; car-aggregator-pl/1.0; personal use)";

function allowedUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const h = u.hostname.toLowerCase();
  if (!ALLOWED.some((d) => h === d || h.endsWith("." + d))) return null;
  const pq = u.hostname + u.pathname + u.search;
  if (/\/api\//.test(u.pathname) && !/^\/api\/v1\/offers\//.test(u.pathname)) return null;
  if (BLOCKED_PATHS.some((re) => re.test(pq))) return null;
  return u;
}
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" } });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/fetch") {
      const target = allowedUrl(url.searchParams.get("url") || "");
      if (!target) return json({ error: "host or path not allowed" }, 400);
      const cache = caches.default;
      const key = new Request("https://cache.local/fetch?" + encodeURIComponent(target.href));
      const hit = await cache.match(key);
      if (hit) return hit;
      const r = await fetch(target.href, { headers: { "user-agent": UA, "accept-language": "pl-PL,pl;q=0.9" }, redirect: "follow" });
      const body = await r.text();
      const res = new Response(body, { status: r.status, headers: { "content-type": r.headers.get("content-type") || "text/html; charset=utf-8", "cache-control": "public, max-age=600", "access-control-allow-origin": "*" } });
      if (r.ok) ctx.waitUntil(cache.put(key, res.clone()));
      return res;
    }
    if (url.pathname === "/api/status") {
      const target = allowedUrl(url.searchParams.get("url") || "");
      if (!target) return json({ error: "host or path not allowed" }, 400);
      try {
        const r = await fetch(target.href, { headers: { "user-agent": UA }, redirect: "follow" });
        if (r.status === 404 || r.status === 410) return json({ active: false, reason: r.status });
        const finalUrl = r.url || target.href;
        const id = (target.pathname.match(/-ID(\w+)\.html|-nr(\d+)/) || []).slice(1).find(Boolean);
        if (id && !finalUrl.includes(id)) return json({ active: false, reason: "redirected" });
        const t = (await r.text()).slice(0, 200000);
        if (/ogłoszenie (?:jest )?(?:nieaktualne|zakończone|wygasło)|og[łl]oszenie zosta[łl]o usuni[ęe]te|this ad is no longer available/i.test(t)) return json({ active: false, reason: "removed" });
        return json({ active: true });
      } catch (e) { return json({ active: null, error: String(e) }); }
    }
    return env.ASSETS.fetch(request);
  }
};
