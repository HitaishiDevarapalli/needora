import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { loadPublicListing } from '@/lib/supabase/publicCatalog';
import BusinessDetails from '@/components/BusinessDetails';

export const dynamic = 'force-dynamic';

/** Shops first, then service businesses. */
const loadBusiness = cache(async (id: string) => {
  const shop = await loadPublicListing('business', id);
  if (shop) return { id: shop.id, slug: shop.slug, name: shop.business_name, city: shop.city, address: shop.address_line, phone: shop.contact_phone, description: shop.description };
  const provider = await loadPublicListing('provider', id);
  return provider && { id: provider.id, slug: provider.slug, name: provider.provider_name, city: provider.city, address: undefined, phone: provider.contact_phone, description: provider.description };
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const business = await loadBusiness(id);
  if (!business) return { title: 'Business not found | Needora' };

  const title = `${business.name || 'Local Store'} in ${business.city || 'Vijayawada'} | Needora`;
  const description =
    business.description ||
    `Explore verified products, hours, and direct contact details for ${business.name || 'this local business'} on Needora.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const business = await loadBusiness(id);
  if (!business) notFound();
  if (business.slug && id !== business.slug) {
    permanentRedirect('/businesses/' + business.slug);
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    description: business.description || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address || undefined,
      addressLocality: business.city || 'Vijayawada',
      addressRegion: 'Andhra Pradesh',
      addressCountry: 'IN',
    },
    telephone: business.phone || undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <BusinessDetails businessId={business.id} />
    </>
  );
}
