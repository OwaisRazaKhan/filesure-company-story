import type { Metadata, Viewport } from 'next';
import { Hanken_Grotesk, Public_Sans } from 'next/font/google';
import { analysis } from '@/lib/company';
import './globals.css';

const hanken = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-hanken', display: 'swap' });
// Hanken Grotesk's rupee sign is too heavy at large sizes, so this face is used for that one character.
const publicSans = Public_Sans({ subsets: ['latin', 'latin-ext'], weight: '300', variable: '--font-public', display: 'swap' });

export const metadata: Metadata = {
  title: `${analysis.data.company}: the story in its filings`,
  description: analysis.summary,
};
export const viewport: Viewport = { themeColor: '#faf9f7' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${hanken.variable} ${publicSans.variable}`}>
      <body className="font-sans text-base leading-relaxed antialiased">{children}</body>
    </html>
  );
}
