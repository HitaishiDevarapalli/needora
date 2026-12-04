import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://needora-theta.vercel.app';
  const routes = [
    '',
    '/explore',
    '/shops',
    '/products',
    '/services',
    '/videos',
    '/compare',
    '/offers',
    '/events',
    '/how-it-works',
    '/about',
    '/contact',
    '/faq',
    '/privacy',
    '/terms',
    '/refund-policy',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : 0.8,
  }));
}
