import type { Metadata } from 'next';
import { CartProvider } from '@/components/commerce/cart-provider';
import { CartTools } from '@/components/commerce/cart-tools';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://northstar-supply.muckworm.chatgpt.site',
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
    <html lang="en" data-scroll-behavior="smooth">
      <body className="antialiased">
        <CartProvider><CartTools />{children}</CartProvider>
      </body>
    </html>
  );
}
