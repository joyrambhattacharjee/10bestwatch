// Quick diagnostic: confirms your Creators API credentials can obtain an OAuth
// token, and (if a partner tag is set) runs one sample search. Prints NO secrets.
// Run: npm run test:auth

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch {}

const CLIENT_ID = process.env.AMAZON_CLIENT_ID;
const CLIENT_SECRET = process.env.AMAZON_CLIENT_SECRET;
const PARTNER_TAG = process.env.AMAZON_PARTNER_TAG;
const TOKEN_URL = process.env.AMAZON_TOKEN_URL || 'https://api.amazon.com/auth/o2/token';
const SEARCH_URL = process.env.AMAZON_SEARCH_URL || 'https://creatorsapi.amazon/catalog/v1/searchItems';
const MARKETPLACE = process.env.AMAZON_MARKETPLACE || 'www.amazon.com';
const SCOPE = process.env.AMAZON_SCOPE || 'creatorsapi::default';

function mask(v) {
  if (!v) return '(not set)';
  return `${v.slice(0, 10)}…(${v.length} chars)`;
}

console.log('Config:');
console.log('  AMAZON_CLIENT_ID    :', mask(CLIENT_ID));
console.log('  AMAZON_CLIENT_SECRET:', CLIENT_SECRET ? `set (${CLIENT_SECRET.length} chars)` : '(not set)');
console.log('  AMAZON_PARTNER_TAG  :', PARTNER_TAG || '(not set)');
console.log('  TOKEN_URL           :', TOKEN_URL);
console.log('  SEARCH_URL          :', SEARCH_URL);
console.log('');

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('Missing AMAZON_CLIENT_ID / AMAZON_CLIENT_SECRET in .env');
  process.exit(1);
}

// 1) Token
let token;
try {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ grant_type: 'client_credentials', client_id: CLIENT_ID, client_secret: CLIENT_SECRET, scope: SCOPE }),
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = {}; }
  if (!res.ok || !json.access_token) {
    console.error(`❌ Token request failed (HTTP ${res.status}): ${json.error || ''} ${json.error_description || text.slice(0, 300)}`);
    process.exit(1);
  }
  token = json.access_token;
  console.log(`✓ Token acquired: type=${json.token_type}, expires_in=${json.expires_in}s, length=${token.length}`);
} catch (err) {
  console.error(`❌ Could not reach token endpoint: ${err.message}`);
  console.error('   (If this is a DNS/connection error, the TOKEN_URL host may be wrong.)');
  process.exit(1);
}

// 2) Sample search (needs a partner tag)
if (!PARTNER_TAG || PARTNER_TAG === 'yourtag-20') {
  console.log('\nℹ No real AMAZON_PARTNER_TAG set — skipping the sample search.');
  console.log('  Add your tracking id (e.g. 10bestwatch-20) to .env to test a live search.');
  process.exit(0);
}

try {
  const res = await fetch(SEARCH_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-marketplace': MARKETPLACE },
    body: JSON.stringify({
      partnerTag: PARTNER_TAG,
      keywords: 'mens watches',
      searchIndex: 'Watches',
      itemCount: 3,
      marketplace: MARKETPLACE,
      resources: ['itemInfo.title', 'itemInfo.byLineInfo', 'images.primary.large', 'offersV2.listings.price'],
    }),
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  console.log(`\nSearch HTTP ${res.status}`);
  if (!json) { console.error('Non-JSON response:', text.slice(0, 400)); process.exit(1); }
  if (json.errors?.length) console.error('Errors:', JSON.stringify(json.errors, null, 2));
  const items = json?.searchResult?.items || [];
  console.log(`Returned ${items.length} item(s).`);
  items.forEach((it, i) => {
    console.log(`  [${i + 1}] asin=${it.asin}`);
    console.log(`      title : ${it?.itemInfo?.title?.displayValue || '(none)'}`);
    console.log(`      brand : ${it?.itemInfo?.byLineInfo?.brand?.displayValue || '(none)'}`);
    console.log(`      image : ${it?.images?.primary?.large?.url ? 'yes' : 'NO'}`);
    console.log(`      link  : ${it?.detailPageURL ? 'yes (tag in URL)' : 'NO'}`);
  });
  if (items[0]) {
    console.log('\nRaw shape of item[0] (for field verification):');
    console.log(JSON.stringify(items[0], null, 2).slice(0, 1500));
  }
} catch (err) {
  console.error(`❌ Search request error: ${err.message}`);
  console.error('   (If DNS/connection error, the SEARCH_URL host may be wrong.)');
  process.exit(1);
}
