import type { Metadata, Viewport } from 'next';
import { Navbar } from '@/components/Navbar';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { ChatBot } from '@/components/ChatBot';
import { AuthProvider } from '@/lib/auth-context';
import { ThemeProvider } from '@/lib/theme-context';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#120e0f' },
  ],
};

export const metadata: Metadata = {
  title: {
    default: 'NeedSpire — Every need. One place.',
    template: '%s | NeedSpire',
  },
  description:
    'Book trusted professionals for home cleaning, repairs, salon, cooking and more — with transparent pricing and easy online booking.',
  appleWebApp: {
    capable: true,
    title: 'NeedSpire',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/images/needspire-logo.jpg',
    apple: '/images/needspire-logo.jpg',
  },
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var saved = localStorage.getItem('ns.theme');
    var dark = saved === 'dark' || (saved !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-surface text-ink antialiased">
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <AppShell>{children}</AppShell>
            <BottomNav />
            <ChatBot />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
