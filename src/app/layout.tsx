import type { Metadata } from 'next';
import './globals.css';
import RoleBar from '@/components/RoleBar';
import DoraAIWidget from '@/components/DoraAIWidget';

export const metadata: Metadata = {
  title: 'Needora — Discover Everything Around You',
  description:
    'Futuristic hyperlocal discovery platform connecting you directly with local shops, trending products, verified service experts, events, and Dora AI.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen bg-white text-navy-900 font-sans antialiased selection:bg-brand-500 selection:text-white">
        <RoleBar />
        {children}
        <DoraAIWidget />
      </body>
    </html>
  );
}
