// Fetches watch products from the Amazon CREATORS API (the successor to the
// retired Product Advertising API / PA-API v5) for every guide in
// src/config/guides.js and writes one JSON file per guide to
// src/data/products/<slug>.json. Run at build time (npm run build).
//
// Auth: OAuth2 client-credentials -> bearer token -> JSON search endpoint.
// Uses only Node built-ins (fetch) — no external SDK.
//
// Required env (see .env.example):
//   AMAZON_CLIENT_ID      (Creators API "Credential ID", amzn1.application-oa2-client...)
//   AMAZON_CLIENT_SECRET  (Creators API "Credential Secret", amzn1.oa2-cs.v1...)
//   AMAZON_PARTNER_TAG    (your tracking id, e.g. 10bestwatch-20)
// Optional env (sensible US defaults):
//   AMAZON_TOKEN_URL   (default https://api.amazon.com/auth/o2/token)
//   AMAZON_SEARCH_URL  (default https://creatorsapi.amazon/catalog/v1/searchItems)
//   AMAZON_MARKETPLACE (default www.amazon.com)
//   AMAZON_SCOPE       (default creatorsapi::default)
//   PRODUCTS_PER_GUIDE (default 40)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDES } from '../src/config/guides.js';
import { generateMock } from './generate-mock.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'src', 'data', 'products');

try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch {
  /* no .env — rely on real environment variables (CI / Cloudflare) */
}

const CLIENT_ID = process.env.AMAZON_CLIENT_ID;
const CLIENT_SECRET = process.env.AMAZON_CLIENT_SECRET;
const PARTNER_TAG = process.env.AMAZON_PARTNER_TAG;
const TOKEN_URL = process.env.AMAZON_TOKEN_URL || 'https://api.amazon.com/auth/o2/token';
const SEARCH_URL = process.env.AMAZON_SEARCH_URL || 'https://creatorsapi.amazon/catalog/v1/searchItems';
const MARKETPLACE = process.env.AMAZON_MARKETPLACE || 'www.amazon.com';
const SCOPE = process.env.AMAZON_SCOPE || 'creatorsapi::default';
const PER_GUIDE = Number(process.env.PRODUCTS_PER_GUIDE || 40);

const RESOURCES = [
  'itemInfo.title',
  'itemInfo.byLineInfo',
  'images.primary.large',
  'offersV2.listings.price',
];

if (!CLIENT_ID || !CLIENT_SECRET || !PARTNER_TAG) {
  console.warn(
    '\n[fetch-products] Missing Amazon Creators API config ' +
      '(AMAZON_CLIENT_ID, AMAZON_CLIENT_SECRET, AMAZON_PARTNER_TAG).\n' +
      'Falling back to PLACEHOLDER data so the build can complete.\n' +
      'Add those env vars (locally in .env, or in your host\'s build settings) for real products.\n'
  );
  generateMock();
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- OAuth2 token (cached in memory, refreshed before expiry) ----
let tokenCache = { value: null, expiresAt: 0 };

async function getToken() {
  if (tokenCache.value && Date.now() < tokenCache.expiresAt) return tokenCache.value;

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      scope: SCOPE,
    }),
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Token endpoint returned non-JSON (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
  if (!res.ok || !json.access_token) {
    throw new Error(
      `Token request failed (HTTP ${res.status}): ${json.error || ''} ${json.error_description || text.slice(0, 200)}`
    );
  }

  const ttl = Number(json.expires_in || 3600);
  tokenCache = {
    value: json.access_token,
    expiresAt: Date.now() + (ttl - 60) * 1000, // 60s leeway
  };
  return tokenCache.value;
}

async function searchPage({ keywords, searchIndex, itemPage }) {
  const token = await getToken();
  const res = await fetch(SEARCH_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'x-marketplace': MARKETPLACE,
    },
    body: JSON.stringify({
      partnerTag: PARTNER_TAG,
      keywords,
      searchIndex: searchIndex || 'Watches',
      itemCount: 10,
      itemPage,
      marketplace: MARKETPLACE,
      resources: RESOURCES,
    }),
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Search returned non-JSON (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
  return { status: res.status, json };
}

function normalize(item) {
  const title = item?.itemInfo?.title?.displayValue || null;
  if (!item?.asin || !title) return null;

  const listings = item?.offersV2?.listings || [];
  const chosen = listings.find((l) => l?.isBuyBoxWinner) || listings[0];

  return {
    asin: item.asin,
    title,
    brand:
      item?.itemInfo?.byLineInfo?.brand?.displayValue ||
      item?.itemInfo?.byLineInfo?.manufacturer?.displayValue ||
      '',
    image: item?.images?.primary?.large?.url || item?.images?.primary?.medium?.url || '',
    url: item?.detailPageURL || `https://${MARKETPLACE}/dp/${item.asin}?tag=${PARTNER_TAG}`,
    price: chosen?.price?.money?.displayAmount || null,
  };
}

async function fetchGuide(guide) {
  const seen = new Set();
  const products = [];
  const maxPages = Math.min(10, Math.ceil(PER_GUIDE / 10));

  for (let page = 1; page <= maxPages && products.length < PER_GUIDE; page++) {
    let attempt = 0;
    while (attempt < 3) {
      attempt++;
      try {
        const { status, json } = await searchPage({
          keywords: guide.keywords,
          searchIndex: guide.searchIndex,
          itemPage: page,
        });

        if (status === 429 || status >= 500) {
          const wait = 1500 * attempt;
          console.warn(`   page ${page}: HTTP ${status}, retrying in ${wait}ms`);
          await sleep(wait);
          continue;
        }
        if (json.errors?.length) {
          console.warn(`   page ${page}: ${json.errors[0].code || 'Error'} — ${json.errors[0].message || ''}`);
          page = maxPages;
          break;
        }
        const items = json?.searchResult?.items || [];
        for (const it of items) {
          const n = normalize(it);
          if (n && !seen.has(n.asin)) {
            seen.add(n.asin);
            products.push(n);
          }
        }
        if (items.length === 0) page = maxPages;
        break;
      } catch (err) {
        const wait = 1500 * attempt;
        console.warn(`   page ${page}: ${err.message} — retrying in ${wait}ms`);
        await sleep(wait);
      }
    }
    await sleep(1100); // respect ~1 request/sec Creators API limit
  }

  return products.slice(0, PER_GUIDE);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log(`[fetch-products] Creators API · ${GUIDES.length} guides, up to ${PER_GUIDE} products each\n`);

  // Validate auth up front so we fail fast with a clear message.
  try {
    await getToken();
    console.log('[fetch-products] OAuth token acquired ✓\n');
  } catch (err) {
    console.warn(
      `[fetch-products] Could not authenticate: ${err.message}\n` +
        'Falling back to PLACEHOLDER data so the build can complete. ' +
        'Check your AMAZON_* credentials for real products.\n'
    );
    generateMock();
    process.exit(0);
  }

  let ok = 0;
  let total = 0;
  for (const guide of GUIDES) {
    process.stdout.write(`-> ${guide.slug} ("${guide.keywords}") ... `);
    try {
      const products = await fetchGuide(guide);
      fs.writeFileSync(path.join(OUT_DIR, `${guide.slug}.json`), JSON.stringify(products, null, 2));
      console.log(`${products.length} products`);
      total += products.length;
      if (products.length) ok++;
    } catch (err) {
      console.error(`FAILED: ${err.message}`);
      fs.writeFileSync(path.join(OUT_DIR, `${guide.slug}.json`), '[]');
    }
  }

  console.log(`\n[fetch-products] done: ${ok}/${GUIDES.length} guides populated, ${total} products total.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
