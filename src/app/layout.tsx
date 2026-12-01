import type { Metadata } from 'next';
import './globals.css';
import RoleBar from '@/components/RoleBar';
import DoraAIWidget from '@/components/DoraAIWidget';

export const metadata: Metadata = {
  title: 'Needora — Find Trusted Local Services Near You',
  description:
    'Connect directly with verified neighborhood shops, technicians, and everyday services near you — 100% free, zero middleman fees.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen bg-white text-slate-900 antialiased selection:bg-brand-600 selection:text-white">
        <RoleBar />
        {children}
        <DoraAIWidget />
      </body>
    </html>
  );
}
