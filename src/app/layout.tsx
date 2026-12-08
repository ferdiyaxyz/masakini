import type { Metadata } from 'next';
import { JetBrains_Mono, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const description =
  'Sistem otomatisasi pendataan pesanan, pengelolaan menu, pantauan dapur chef, selisih HPP, dan laporan penjualan UMKM FnB Masakini.';

export const metadata: Metadata = {
  title: 'Masakini · Sistem Pendataan & Operasional FnB',
  description,
  openGraph: {
    title: 'Masakini · Sistem Pendataan & Operasional FnB',
    description,
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${playfair.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body className="bg-[#FAF6F0] text-[#2B0A11] antialiased selection:bg-[#5C1624] selection:text-[#FAF6F0]">
        {children}
      </body>
    </html>
  );
}
