import type { Metadata } from 'next';
import './globals.css';
import './premium.css';
import AuthLinkHandler from '@/components/auth/AuthLinkHandler';
import DoraAIWidget from '@/components/DoraAIWidget';
import { CmsProvider } from '@/context/CmsContext';
import { LanguageProvider } from '@/context/LanguageContext';

export const metadata: Metadata = {
  title: 'Needora — Discover Your City. Shop Local. Live Better.',
  description:
    'Discover verified local shops, explore products, book trusted service professionals, watch local reels, and experience everything happening around you.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-white text-[#151B35] font-sans antialiased selection:bg-[#FF681E] selection:text-white">
        <LanguageProvider>
          <CmsProvider>
            <AuthLinkHandler />
            {children}
            <DoraAIWidget />
          </CmsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
