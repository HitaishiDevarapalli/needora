import type { Metadata } from 'next';
import './globals.css';
import './premium.css';
import AuthLinkHandler from '@/components/auth/AuthLinkHandler';
import DoraAIWidget from '@/components/DoraAIWidget';
import MapsQuotaBanner from '@/components/maps/MapsQuotaBanner';
import { CmsProvider } from '@/context/CmsContext';
import { LanguageProvider } from '@/context/LanguageContext';

export const metadata: Metadata = {
  title: 'Needora — Discover the Good Nearby',
  description:
    'Discover verified local shops, explore products, book trusted service professionals, watch local reels, and experience everything happening around you.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth dark" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-[#041a12] text-[#f2fbf5] font-sans antialiased selection:bg-[#78edb0] selection:text-[#041a12]">
        <LanguageProvider>
          <CmsProvider>
            <MapsQuotaBanner />
            <AuthLinkHandler />
            {children}
            <DoraAIWidget />
          </CmsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
