// Generates placeholder product JSON for every guide so you can build and
// preview the site WITHOUT Amazon credentials. Run: npm run mock
// The real data comes from scripts/fetch-products.mjs (npm run fetch).
//
// Also exports generateMock() so fetch-products.mjs can fall back to
// placeholder data when Amazon credentials are missing, keeping CI /
// Cloudflare builds green instead of hard-failing.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDES } from '../src/config/guides.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'src', 'data', 'products');

const BRANDS = ['Casio', 'Seiko', 'Citizen', 'Timex', 'Fossil', 'Orient', 'Bulova', 'Garmin', 'Apple', 'Invicta', 'Tissot', 'Skagen'];
const DESCRIPTORS = ['Classic', 'Automatic', 'Stainless Steel', 'Chronograph', 'Analog', 'Water Resistant', 'Leather Strap', 'Sport', 'Minimalist', 'Luxury', 'Quartz', 'Smart'];
const COUNT = 12;

function pick(arr, i) {
  return arr[i % arr.length];
}

export function generateMock() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let total = 0;
  for (const guide of GUIDES) {
    const products = Array.from({ length: COUNT }, (_, i) => {
      const brand = pick(BRANDS, i + guide.slug.length);
      const d1 = pick(DESCRIPTORS, i);
      const d2 = pick(DESCRIPTORS, i + 3);
      const asin = `MOCK${guide.slug.replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase()}${String(i + 1).padStart(2, '0')}`;
      const label = guide.title.replace(/'/g, '');
      return {
        asin,
        title: `${brand} ${d1} ${label} ${d2} Watch for Everyday Wear, Model ${1000 + i}`,
        brand,
        image: `https://placehold.co/300x300/1e293b/e2e8f0/png?text=${encodeURIComponent(brand)}`,
        url: `https://www.amazon.com/dp/${asin}?tag=${process.env.AMAZON_PARTNER_TAG || 'yourtag-20'}`,
        price: null,
      };
    });
    fs.writeFileSync(path.join(OUT_DIR, `${guide.slug}.json`), JSON.stringify(products, null, 2));
    total += products.length;
  }

  console.log(`[generate-mock] wrote ${GUIDES.length} files, ${total} placeholder products to src/data/products/`);
  console.log('NOTE: placeholder data only. Run `npm run fetch` with Amazon keys for real products.');
  return total;
}

// Run directly (npm run mock) vs. imported as a fallback.
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('generate-mock.mjs')) {
  generateMock();
}
