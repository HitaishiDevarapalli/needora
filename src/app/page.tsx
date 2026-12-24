import type { Metadata } from 'next';
import PremiumHome from '@/components/PremiumHome';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://needora.in').replace(/\/$/, '');
const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${site}/#organization`, name: 'Needora', url: site, logo: `${site}/icon.png`, email: 'support@needora.in', sameAs: ['https://www.instagram.com/needora.in'] },
    {
      '@type': 'WebSite',
      name: 'Needora',
      url: site,
      publisher: { '@id': `${site}/#organization` },
      inLanguage: ['en-IN', 'te-IN', 'hi-IN'],
      potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${site}/search?q={query}` }, 'query-input': 'required name=query' },
    },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <PremiumHome />
    </>
  );
}
