// Global site settings. Edit these to rebrand the whole site.
export const SITE = {
  name: '10Best.Watch',
  shortName: '10Best',
  url: 'https://10best.watch',
  tagline: 'Helping you always find the 10 best watches',
  description:
    'Your trusted source for watch rankings and reviews. We help you find the best watches — from everyday wear to luxury, smartwatches, and accessories — with expert research and unbiased recommendations.',

  // Your Amazon Associates partner tag. Product links come straight from the
  // PA-API (DetailPageURL already carries this tag); this value is only used
  // as a fallback/label in the UI and disclosures.
  partnerTag: process.env.AMAZON_PARTNER_TAG || 'yourtag-20',

  // Required affiliate disclosure (Amazon Operating Agreement + FTC).
  disclosure: 'As an Amazon Associate we earn from qualifying purchases.',

  // Keep prices OFF by default: Amazon forbids caching prices >24h and requires
  // a timestamp when shown. The reference site (10best.how) shows no prices.
  showPrices: false,

  contactEmail: 'hello@10best.watch',
  year: new Date().getFullYear(),
};
