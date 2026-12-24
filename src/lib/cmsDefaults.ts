export interface CmsSectionConfig {
  key: string;
  title: string;
  subtitle: string;
  order: number;
  enabled: boolean;
  bgColor: string;
}

export interface CmsPlatformState {
  status: 'published' | 'draft';
  heroHeadline: string;
  heroDescription: string;
  heroCtaLabel: string;
  promoBannerText: string;
  promoBannerHref: string;
  theme: {
    primaryNavy: string;
    secondaryNavy: string;
    brandOrange: string;
    orangeHover: string;
    headingFont: string;
    bodyFont: string;
    buttonRadius: string;
  };
  sections: CmsSectionConfig[];
  footerTagline: string;
  /** Home page wording set by the admin. Anything left out uses the built-in copy. */
  home?: { headline?: string; description?: string; notice?: string; noticeHref?: string };
  updatedAt: string;
}

export const DEFAULT_CMS_STATE: CmsPlatformState = {
  status: 'published',
  heroHeadline: 'Discover Your City. Shop Local. Live Better.',
  heroDescription:
    'Discover verified local shops, explore products, connect with trusted professionals and experience everything happening around you.',
  heroCtaLabel: 'Explore Local Discovery',
  promoBannerText: 'Festive Hyperlocal Deals: Compare Multi-Store Prices & Book Verified Experts Today',
  promoBannerHref: '/offers',
  theme: {
    primaryNavy: '#062B2A',
    secondaryNavy: '#0A3B39',
    brandOrange: '#0B7268',
    orangeHover: '#095A54',
    headingFont: 'Anek',
    bodyFont: 'Anek',
    buttonRadius: '12px',
  },
  sections: [
    { key: 'hero', title: 'Animated Hero', subtitle: 'City-first discovery & smart search', order: 1, enabled: true, bgColor: '#062B2A' },
    { key: 'explore_categories', title: 'Explore Categories', subtitle: 'Shops, Products & Services', order: 2, enabled: true, bgColor: '#F5F8F6' },
    { key: 'local_reels', title: 'Local Reels', subtitle: 'Watch. Discover. Connect.', order: 3, enabled: true, bgColor: '#062B2A' },
    { key: 'trending_businesses', title: 'Trending Local Businesses', subtitle: 'Top-rated verified stores near you', order: 4, enabled: true, bgColor: '#F5F8F6' },
    { key: 'featured_products', title: 'Featured Products', subtitle: 'Direct local stock from nearby sellers', order: 5, enabled: true, bgColor: '#FFFFFF' },
    { key: 'compare_prices', title: 'Compare Local Prices', subtitle: 'Side-by-side store price transparency', order: 6, enabled: true, bgColor: '#E3F1EC' },
    { key: 'popular_services', title: 'Popular Service Professionals', subtitle: 'Verified electricians, plumbers & AC techs', order: 7, enabled: true, bgColor: '#FFFFFF' },
    { key: 'trending_offers', title: 'Trending Offers', subtitle: 'Exclusive deals & in-store discounts', order: 8, enabled: true, bgColor: '#F5F8F6' },
    { key: 'upcoming_events', title: 'Upcoming Local Events', subtitle: 'Pop-up markets, workshops & fairs', order: 9, enabled: true, bgColor: '#FFFFFF' },
    { key: 'recent_shops', title: 'Recently Added Shops', subtitle: 'Freshly verified neighbourhood stores', order: 10, enabled: true, bgColor: '#F5F8F6' },
    { key: 'recommended', title: 'Recommended For You', subtitle: 'Curated local picks & Dora AI suggestions', order: 11, enabled: true, bgColor: '#FFFFFF' },
    { key: 'become_partner', title: 'Become a Needora Partner', subtitle: 'Join as a Retailer or Service Provider', order: 12, enabled: true, bgColor: '#062B2A' },
    { key: 'mobile_promo', title: 'Mobile App Experience', subtitle: 'Fast & responsive on every device', order: 13, enabled: true, bgColor: '#F5F8F6' },
  ],
  footerTagline: 'Discover Your City. Shop Local. Live Better.',
  updatedAt: new Date().toISOString(),
};
