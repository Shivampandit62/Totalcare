'use client';

import { usePathname } from 'next/navigation';
import { Footer } from '@/components/Footer';
import { cn } from '@/lib/cn';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const isAuth = pathname.startsWith('/login') || pathname.startsWith('/register');

  return (
    <div className={cn('flex-1 flex flex-col', !isAuth && 'bottom-nav-pad')}>
      <div className="flex-1 flex flex-col">{children}</div>
      {!isAuth ? <Footer /> : null}
    </div>
  );
}
