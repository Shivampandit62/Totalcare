import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { BottomNav } from '@/components/BottomNav';
import { AuthProvider } from '@/lib/auth-context';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Totalcare — Your Home, Our Care',
    template: '%s | Totalcare',
  },
  description:
    'Book trusted professionals for home cleaning, repairs, salon, cooking and more — with transparent pricing and easy online booking.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-surface text-ink antialiased">
        <AuthProvider>
          <Navbar />
          <div className="flex-1 flex flex-col bottom-nav-pad">
            <div className="flex-1 flex flex-col">{children}</div>
            <Footer />
          </div>
          <BottomNav />
        </AuthProvider>
      </body>
    </html>
  );
}
