import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://needora.in').replace(/\/$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/shops',
          '/products',
          '/services',
          '/search',
          '/categories',
          '/videos',
          '/reels',
          '/experience',
          '/dora',
          '/compare',
          '/offers',
          '/events',
          '/explore',
          '/how-it-works',
          '/about',
          '/contact',
          '/faq',
        ],
        disallow: ['/admin/', '/retailer/', '/provider/', '/service-partner/', '/api/', '/auth/', '/checkout', '/dashboard/', '/profile'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
