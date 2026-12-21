# Auto okazje PL – Polish car listing aggregator

Collects the newest passenger-car listings from Polish portals, scores every car against similar cars on the market and shows them on one mobile-friendly page (PL/EN). Runs on a Cloudflare Worker with static assets; a GitHub Actions job scans the portals daily and commits the results to `data/`.

## Portals (robots.txt checked 2026-12-15)

| Portal | How it is read | Limits respected |
|---|---|---|
| Otomoto | `/osobowe?search[order]=created_at_first:desc…` search pages, `__NEXT_DATA__` JSON | `/api/`, `/ajax/`, `*/rss/`, `/adprint/` not used |
| OLX | `/api/v1/offers/?category_id=84…` (explicitly **allowed** in robots.txt) + make pages | `?q=` search, `/ajax/`, other `/api/` paths not used |
| Sprzedajemy | plain newest list `/motoryzacja/samochody-osobowe?offset=N`, filtered in code | `inp_*` filters, `vmode=`, `.atom` not used |
| Automarket.pl | `/samochody/uzywane/wszystkie?sort_by=popular&page=N`, cards with a cash price ("Zakup") only | robots.txt has no limits |
| Superauto.pl | `/samochody-uzywane/osobowe` and `/pewne-uzywane`, first page only | all query strings, `/oferta/`, `/api/` disallowed |
| AutoScout24.pl | `/lst/{make}` and `/lst/{make}/{model}` path pages, `__NEXT_DATA__` | `/lst?…` (any filter, country or page) disallowed – so these are **EU cars in EUR** (DE, NL, BE, IT…), converted at the NBP rate, with import costs added; filter "Skąd" |

The worker's `/api/fetch` only reads these hosts and refuses disallowed paths.

## Scoring (/100)

- **Price vs market – 45**: median of the same make + model, year ±1 (±2 when few), same fuel when there are enough.
- **Mileage per year – 20**: no penalty up to 8,000 km/year, −1 point per extra 1,000 km/year.
- **Age – 10**.
- **Description – 15**: warnings (damaged, needs repair, flood, right-hand drive, lease transfer `cesja`, not registered `do opłat`, tuning) and pluses (Salon Polska, first owner, service history, VAT invoice, warranty).
- **Data completeness – 10**. Damaged cars are capped at 45.

**Purchase cost** = price + PCC 2% (private seller) + excise for unregistered imports (3.1% ≤ 2000 cm³, 18.6% above, half for hybrids, 0 for EV/PHEV) + registration + pre-purchase inspection. Estimates, marked as such.

## Files

- `index.html` – the app (tabs: Best deals, New today, Check a listing, How it works)
- `lib/search-parser.js` – portal parsers (UMD, used by browser and Node)
- `lib/evaluate.js` – comparables, score, costs, criteria
- `lib/models.js` – every make and its models (dropdowns, brand pages to scan)
- `lib/model-guide.js` – buyer's guide per model: reliability, parts cost, repair frequency, faults, checks (editorial, 1–5)
- `scripts/scan.mjs` – scan → `data/report.json` (all) and `data/new.json` (first seen today, Warsaw time)
- `config/searches.json` – budget, year, mileage, fuels, makes, regions, pages per portal, watched models
- `worker.js`, `wrangler.jsonc`, `.assetsignore` – Cloudflare Worker
- `.github/workflows/scan.yml` – scan, started only on demand (the site's **🔄 Odśwież dane** button or Actions → Run workflow)
- `test/run.mjs` – offline tests with sample pages (`npm test`)

## Setup

1. **Cloudflare**: Workers & Pages → Create → Import a repository → pick this repo. Build command: none; deploy command `npx wrangler deploy`. Every push redeploys.
2. **GitHub Actions**: Settings → Actions → General → Workflow permissions → *Read and write*.
3. **Refresh button**: create a fine-grained GitHub token (github.com/settings/personal-access-tokens → only this repository → Repository permissions → *Actions: Read and write*). In Cloudflare → the worker → Settings → Variables and Secrets add a **Secret** `GH_TOKEN` with it. Optional: a secret `REFRESH_KEY` – the site then asks for it once before starting scans. The worker refuses a new scan while one runs or within 15 minutes of the last one.
4. Edit `config/searches.json` to change the budget and models.

Local: `npm test`, `node scripts/scan.mjs --dry --pages 1`, `npm run dev`.

## Data for the daily digest

`data/new.json` → `{ date, count, listings: [{ title, url, price, year, mileageKm, fuel, city, region, source, eval: { score, priceVsMarket, medianPrice, red, good, totalCost } }] }`
