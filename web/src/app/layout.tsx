import type { Metadata } from 'next';
import { localDemoWrites } from '@/lib/demoMode';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Smart Soko — Markets, Shops & Matatu Stages in Kenya',
  description:
    'Discover local markets, verified shops, and matatu stages with route fares across 123 cities and towns in Kenya.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-primary overflow-x-hidden">
        {!localDemoWrites && <div className="bg-amber-100 text-amber-950 text-center text-xs sm:text-sm px-4 py-2" role="status">Read-only sample-data demo • Listings, reviews, routes, prices and opening hours are illustrative, not live or verified. No personal data or location is collected.</div>}
        {children}
      </body>
    </html>
  );
}
