import { cleanSlug } from '@/lib/urls';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { loadPublicListing } from '@/lib/supabase/publicCatalog';
import ProductDetails from '@/components/ProductDetails';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await loadPublicListing('product', id);
  if (!product) return { title: 'Product not found | Needora' };

  const title = `${product.name || 'Local Product'} | Needora`;
  const description =
    product.description ||
    `Browse local pricing and store availability for ${product.name || 'this item'} on Needora.`;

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
  const product = await loadPublicListing('product', id);
  if (!product) notFound();
  if (product.slug && id !== cleanSlug(product.slug)) {
    permanentRedirect('/products/' + cleanSlug(product.slug));
  }

  const priceVal = Number(product.price);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || undefined,
    ...(Number.isFinite(priceVal) && priceVal > 0
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: priceVal,
            availability:
              product.availabilityStatus === 'available'
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <ProductDetails initialProduct={product} />
    </>
  );
}
