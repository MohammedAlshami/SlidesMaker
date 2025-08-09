import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { SubscriptionProvider } from '@/contexts/SubscriptionContext';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Presly - AI-Powered Presentation Generator',
  description: 'Create professional presentations with AI assistance using our intelligent chatbot',
  keywords: ['presentations', 'AI', 'slides', 'reveal.js', 'chatbot'],
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // console.log('🌍 RootLayout rendering');
  
  return (
    <html lang="en">
      <body className={inter.className}>
        <AuthProvider>
          <SubscriptionProvider>
            <div className="min-h-screen bg-white">
              {children}
            </div>
          </SubscriptionProvider>
        </AuthProvider>
      </body>
    </html>
  );
}