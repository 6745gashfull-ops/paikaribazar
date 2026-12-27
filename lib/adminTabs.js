export const ADMIN_TAB_SLUGS = {
  overview: 'overview',
  products: 'products',
  categories: 'categories',
  sliders: 'sliders',
  flash_sale: 'flash-sale',
  orders: 'orders',
  coupons: 'coupons',
  reviews: 'reviews',
  referrals: 'referrals',
  social: 'social',
  offers_guide: 'offers-guide',
  privacy: 'privacy',
  settings: 'settings',
  github_image_config: 'github-image-config',
  profile: 'profile',
};

const SLUG_TO_KEY = Object.fromEntries(
  Object.entries(ADMIN_TAB_SLUGS).map(([key, slug]) => [slug, key])
);

export function getAdminTabHref(tabKey) {
  const slug = ADMIN_TAB_SLUGS[tabKey];
  if (!slug || tabKey === 'overview') return '/admin';
  return `/admin/${slug}`;
}

export function resolveAdminTabKey(rawSlug) {
  const clean = String(rawSlug || '').trim().toLowerCase();
  if (!clean) return 'overview';
  if (SLUG_TO_KEY[clean]) return SLUG_TO_KEY[clean];
  if (ADMIN_TAB_SLUGS[clean]) return clean;
  return null;
}
