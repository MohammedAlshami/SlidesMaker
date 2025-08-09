import { ReactNode } from 'react';
import type { Metadata } from 'next';

interface LocaleLayoutProps {
  children: ReactNode;
  params: {
    locale: string;
  };
}

export const metadata: Metadata = {
  title: 'Presly - AI-Powered Presentation Generator',
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

export default function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const isRTL = params.locale === 'ar' || params.locale === 'ur';
  
  return (
    <html lang={params.locale} dir={isRTL ? 'rtl' : 'ltr'}>
      <head>
        <link rel="icon" href="/logo.png" />
        <link rel="shortcut icon" href="/logo.png" />
        <link rel="apple-touch-icon" href="/logo.png" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
} 