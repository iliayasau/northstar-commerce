import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { CartProvider } from '@/components/commerce/cart-provider';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  ),
  title: {
    default: 'Northstar Supply',
    template: '%s · Northstar Supply',
  },
  description:
    'A portfolio commerce application for exploring thoughtful everyday products.',
  openGraph: {
    type: 'website',
    title: 'Northstar Supply',
    description: 'Good tools for thoughtful everyday work.',
    images: [
      {
        url: '/og.png',
        width: 1536,
        height: 1024,
        alt: 'Northstar Supply product collection',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Northstar Supply',
    description: 'Good tools for thoughtful everyday work.',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
