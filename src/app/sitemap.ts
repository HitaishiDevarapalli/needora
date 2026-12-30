import { cleanSlug } from '@/lib/urls';
import type { MetadataRoute } from 'next';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { DISCOVERY_CATEGORIES } from '@/lib/catalog/taxonomy';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://needora.in').replace(/\/$/, '');
  const now = new Date();

  const staticRoutes = [
    '',
    '/explore',
    '/search',
    '/categories',
    '/shops',
    '/products',
    '/services',
    '/reels',
    '/dora',
    '/locations',
    '/compare',
    '/jobs',
    '/offers',
    '/events',
    '/how-it-works',
    '/get-app',
    '/about',
    '/contact',
    '/faq',
    '/privacy',
    '/terms',
    '/refund-policy',
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === '' || route === '/search' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : route === '/explore' || route === '/search' ? 0.9 : 0.75,
  }));

  for (const cat of DISCOVERY_CATEGORIES) {
    entries.push({
      url: `${baseUrl}/categories/${cat.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  const db = getSupabaseServiceClient();
  if (db) {
    try {
      const [bizRes, prodRes, svcRes] = await Promise.all([
        db.from('retailer_profiles').select('id,slug,updated_at').eq('kyc_status', 'approved').eq('is_active', true).limit(200),
        db.from('products').select('id,slug,updated_at,shop:retailer_profiles!inner(id)').eq('shop.kyc_status', 'approved').eq('shop.is_active', true).eq('is_active', true).in('moderation_status', ['approved', 'published']).eq('is_available', true).limit(200),
        db.from('services').select('id,slug,updated_at,provider:service_provider_profiles!inner(id)').eq('provider.approval_status', 'active').eq('provider.is_active', true).eq('is_active', true).limit(200),
      ]);
      for (const b of (bizRes.data as any[]) || []) {
        entries.push({
          url: `${baseUrl}/shops/${cleanSlug(b.slug || b.id)}`,
          lastModified: b.updated_at ? new Date(b.updated_at) : now,
          changeFrequency: 'daily',
          priority: 0.85,
        });
      }
      for (const p of (prodRes.data as any[]) || []) {
        entries.push({
          url: `${baseUrl}/products/${cleanSlug(p.slug || p.id)}`,
          lastModified: p.updated_at ? new Date(p.updated_at) : now,
          changeFrequency: 'daily',
          priority: 0.8,
        });
      }
      for (const s of (svcRes.data as any[]) || []) {
        entries.push({
          url: `${baseUrl}/services/${cleanSlug(s.slug || s.id)}`,
          lastModified: s.updated_at ? new Date(s.updated_at) : now,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    } catch {
      // Fallback safely to static + taxonomy sitemap when DB is unreachable
    }
  }

  return entries;
}
