# 10Best.Watch

A watches-focused "10 Best" affiliate site, modeled on 10best.how. Built with
[Astro](https://astro.build) as a fast static site, with product data pulled
from the **Amazon Product Advertising API (PA-API 5)** at build time.

## How it works

```
src/config/guides.js   ──▶  scripts/fetch-products.mjs  ──▶  src/data/products/*.json  ──▶  Astro pages
   (what guides exist)       (PA-API, build time)            (one file per guide)           (static HTML)
```

- Every entry in `src/config/guides.js` becomes a page at `/<slug>` plus a tile on the homepage.
- At build time the fetch script queries Amazon for each guide and writes one JSON file per guide.
- Astro statically generates the homepage, every guide page, legal pages, and `sitemap-index.xml`.
- The **live site makes zero Amazon calls** — it's pure static HTML (fast + cheap to host).

## Quick start

```bash
npm install

# Option A: preview with placeholder data (no Amazon keys needed)
npm run mock
npm run dev            # http://localhost:4321

# Option B: real Amazon data
cp .env.example .env   # then fill in your PA-API keys
npm run fetch          # pulls live products (throttled; takes a few minutes)
npm run dev
```

## Configuration

| File | What to edit |
|------|--------------|
| `src/config/site.js`  | Site name, domain, tagline, affiliate disclosure, `showPrices` toggle |
| `src/config/guides.js`| The list of watch guides (slug, title, Amazon keywords, category) |
| `src/styles/global.css` | Colors and layout |

### Environment variables (`.env`)

```
AMAZON_ACCESS_KEY=...
AMAZON_SECRET_KEY=...
AMAZON_PARTNER_TAG=yourtag-20
AMAZON_HOST=webservices.amazon.com   # US
AMAZON_REGION=us-east-1              # US
AMAZON_MARKETPLACE=www.amazon.com    # US
PRODUCTS_PER_GUIDE=40
```

> PA-API access requires an **approved Amazon Associates account**. Amazon grants
> API keys only after the account makes ~3 qualifying sales within 180 days, and
> can revoke them if sales lapse.

## Build

```bash
npm run build     # = fetch real products, then astro build  ->  dist/
npm run preview   # serve the built dist/ locally
```

Use `npm run build:mock` to build with placeholder data (no keys).

## Deploy to Cloudflare Pages

1. Push this repo to GitHub/GitLab.
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages →** connect your repo.
3. Build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. **Settings → Environment variables:** add `AMAZON_ACCESS_KEY`, `AMAZON_SECRET_KEY`,
   `AMAZON_PARTNER_TAG` (and the host/region/marketplace if non-US).
5. **Custom domains:** add `10best.watch` and follow the DNS instructions.

### Daily rebuild (required for Amazon compliance)

Amazon's PA-API license forbids caching product data (especially prices) for more
than **24 hours**. Keep data fresh by rebuilding daily:

1. Cloudflare Pages project → **Settings → Builds & deployments → Deploy hooks** →
   create a hook; copy its URL.
2. Create a scheduled trigger that calls that URL once a day. Easiest options:
   - A small **Cloudflare Worker** with a Cron Trigger (`0 7 * * *`) that does
     `fetch(DEPLOY_HOOK_URL, { method: 'POST' })`, or
   - Any external cron (GitHub Actions `schedule`, cron-job.org, etc.) POSTing to the hook.

Each triggered build re-runs `npm run fetch`, pulling fresh Amazon data.

## Compliance notes

- **Affiliate disclosure** appears in the footer, on every guide page, and on `/disclaimer` (required by the Amazon Operating Agreement and the FTC).
- **Prices are hidden by default** (`SITE.showPrices = false`) to avoid Amazon's price-display + 24h caching rules. Flip it on only if you also rebuild at least daily.
- All product links use Amazon's `DetailPageURL`, which already carries your partner tag, and are marked `rel="nofollow sponsored"`.

## Project structure

```
scripts/fetch-products.mjs   PA-API SigV4 client (Node built-ins only)
scripts/generate-mock.mjs    placeholder data for local preview
src/config/                  site + guides configuration
src/lib/scoring.js           score / rating / badge logic
src/layouts/BaseLayout.astro SEO <head>, OG tags, JSON-LD
src/components/              Header, Footer, ProductCard
src/pages/index.astro        homepage
src/pages/[slug].astro       one page per guide
src/pages/*.astro            disclaimer, privacy-policy, terms, contact
```
