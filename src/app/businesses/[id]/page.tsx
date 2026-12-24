import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { loadPublicListing } from '@/lib/supabase/publicCatalog';
import BusinessDetails from '@/components/BusinessDetails';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const business = await loadPublicListing('business', id);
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
  const business = await loadPublicListing('business', id);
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
