import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/shops', '/products', '/services', '/videos', '/reels', '/compare', '/offers', '/events', '/explore', '/how-it-works', '/about', '/contact', '/faq'],
        disallow: ['/admin/', '/retailer/', '/provider/', '/api/', '/auth/', '/checkout', '/dashboard/'],
      },
    ],
    sitemap: 'https://needora-theta.vercel.app/sitemap.xml',
  };
}
