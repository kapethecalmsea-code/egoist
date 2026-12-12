import type { Metadata, Viewport } from 'next';

const site = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: 'Egoist · Protect the Ego',
  description: 'Drop 01 from Lagos. One black tee, printed in yellow front and back.',
  openGraph: {
    title: 'Egoist · Protect the Ego',
    description: 'Drop 01 from Lagos. One black tee, printed in yellow front and back.',
    siteName: 'Egoist',
    type: 'website',
    locale: 'en_NG',
  },
  twitter: { card: 'summary_large_image', title: 'Egoist · Protect the Ego', description: 'Drop 01 from Lagos. One black tee, printed in yellow front and back.' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#000000', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,800;125,900&family=IBM+Plex+Mono:wght@400;500&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
