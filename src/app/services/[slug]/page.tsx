import { cleanSlug } from '@/lib/urls';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import styles from '@/components/Storefront.module.css';
import AppointmentForm from '@/components/AppointmentForm';
import { loadPublicListing } from '@/lib/supabase/publicCatalog';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await loadPublicListing('service', slug);
  if (!service) return { title: 'Service not found | Needora' };

  const title = `${service.name || 'Local Service'} | Needora`;
  const description =
    service.description ||
    `Book verified local specialists for ${service.name || 'this service'} directly on Needora with zero platform fees.`;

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

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await loadPublicListing('service', slug);
  if (!service) notFound();
  if (service.slug && slug !== cleanSlug(service.slug)) {
    permanentRedirect('/services/' + cleanSlug(service.slug));
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.description || undefined,
    areaServed: service.city || 'Vijayawada',
    provider: service.provider?.name
      ? {
          '@type': 'LocalBusiness',
          name: service.provider.name,
        }
      : undefined,
  };

  return (
    <div className="premium-site min-h-screen bg-white flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <Header />
      <main className={styles.main}>
        <AppointmentForm
          serviceId={service.id}
          initialService={service}
          initialProvider={service.provider}
        />
      </main>
      <Footer />
    </div>
  );
}
