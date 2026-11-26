// The single source of truth for which guide pages the site generates.
// Add or remove an entry here and the homepage + that /[slug] page follow.
//
//   slug        -> URL (/mens-watches) and data filename (mens-watches.json)
//   title       -> used in "10 Best {title} of {Month Year}" + links
//   keywords    -> the Amazon search query used by the PA-API fetch
//   searchIndex -> Amazon search category ("Watches" for most; "All" to broaden)
//   category    -> used to group guides on the homepage

export const CATEGORY_ORDER = [
  'Shop by Person',
  'Shop by Style',
  'Shop by Movement',
  'Smart & Fitness',
  'Budget & Value',
  'Watch Accessories',
];

export const GUIDES = [
  // Shop by Person
  { slug: 'mens-watches', title: "Men's Watches", keywords: 'mens watches', searchIndex: 'Watches', category: 'Shop by Person' },
  { slug: 'womens-watches', title: "Women's Watches", keywords: 'womens watches', searchIndex: 'Watches', category: 'Shop by Person' },
  { slug: 'couple-watches', title: 'Couple Watch Sets', keywords: 'his and hers couple watch set', searchIndex: 'Watches', category: 'Shop by Person' },
  { slug: 'kids-watches', title: "Kids' Watches", keywords: 'kids watches', searchIndex: 'Watches', category: 'Shop by Person' },

  // Shop by Style
  { slug: 'luxury-watches', title: 'Luxury Watches', keywords: 'luxury watches for men', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'minimalist-watches', title: 'Minimalist Watches', keywords: 'minimalist watches', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'dress-watches', title: 'Dress Watches', keywords: 'dress watch men', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'dive-watches', title: 'Dive Watches', keywords: 'dive watch', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'field-watches', title: 'Field Watches', keywords: 'field watch', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'pilot-watches', title: 'Pilot & Aviator Watches', keywords: 'pilot aviator watch', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'chronograph-watches', title: 'Chronograph Watches', keywords: 'chronograph watch', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'skeleton-watches', title: 'Skeleton Watches', keywords: 'skeleton automatic watch', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'gmt-watches', title: 'GMT Watches', keywords: 'gmt watch', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'military-watches', title: 'Military & Tactical Watches', keywords: 'military tactical watch', searchIndex: 'Watches', category: 'Shop by Style' },
  { slug: 'gold-watches', title: 'Gold Watches', keywords: 'gold watch men', searchIndex: 'Watches', category: 'Shop by Style' },

  // Shop by Movement
  { slug: 'automatic-watches', title: 'Automatic Watches', keywords: 'automatic watch men', searchIndex: 'Watches', category: 'Shop by Movement' },
  { slug: 'mechanical-watches', title: 'Mechanical Watches', keywords: 'mechanical hand wind watch', searchIndex: 'Watches', category: 'Shop by Movement' },
  { slug: 'quartz-watches', title: 'Quartz Watches', keywords: 'quartz watch', searchIndex: 'Watches', category: 'Shop by Movement' },
  { slug: 'solar-watches', title: 'Solar Watches', keywords: 'solar powered watch', searchIndex: 'Watches', category: 'Shop by Movement' },
  { slug: 'digital-watches', title: 'Digital Watches', keywords: 'digital watch', searchIndex: 'Watches', category: 'Shop by Movement' },

  // Smart & Fitness
  { slug: 'smart-watches', title: 'Smartwatches', keywords: 'smart watch', searchIndex: 'Watches', category: 'Smart & Fitness' },
  { slug: 'fitness-watches', title: 'Fitness Watches', keywords: 'fitness tracker watch', searchIndex: 'Watches', category: 'Smart & Fitness' },
  { slug: 'gps-watches', title: 'GPS Running Watches', keywords: 'gps running watch', searchIndex: 'Watches', category: 'Smart & Fitness' },

  // Budget & Value
  { slug: 'budget-watches', title: 'Budget Watches', keywords: 'affordable watches for men', searchIndex: 'Watches', category: 'Budget & Value' },
  { slug: 'watches-under-100', title: 'Watches Under $100', keywords: 'watches under 100', searchIndex: 'Watches', category: 'Budget & Value' },

  // Watch Accessories
  { slug: 'watch-bands', title: 'Watch Bands & Straps', keywords: 'watch band strap', searchIndex: 'Watches', category: 'Watch Accessories' },
  { slug: 'apple-watch-bands', title: 'Apple Watch Bands', keywords: 'apple watch band', searchIndex: 'Watches', category: 'Watch Accessories' },
  { slug: 'watch-winders', title: 'Watch Winders', keywords: 'watch winder', searchIndex: 'All', category: 'Watch Accessories' },
  { slug: 'watch-boxes', title: 'Watch Boxes & Cases', keywords: 'watch box organizer', searchIndex: 'All', category: 'Watch Accessories' },
  { slug: 'watch-repair-kits', title: 'Watch Repair Kits', keywords: 'watch repair tool kit', searchIndex: 'All', category: 'Watch Accessories' },
];

export function getGuide(slug) {
  return GUIDES.find((g) => g.slug === slug);
}

export function guidesByCategory() {
  const map = new Map(CATEGORY_ORDER.map((c) => [c, []]));
  for (const g of GUIDES) {
    if (!map.has(g.category)) map.set(g.category, []);
    map.get(g.category).push(g);
  }
  return [...map.entries()].filter(([, items]) => items.length > 0);
}
