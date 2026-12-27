'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';

type Item = {
  href: string;
  label: string;
  match: (path: string, query: string) => boolean;
  icon: React.ReactNode;
};

const icons = {
  home: (
    <>
      <path d="M3.5 10.6L12 3.8l8.5 6.8" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M5.8 9.8V19a1 1 0 001 1h3.4v-4.6a1.8 1.8 0 013.6 0V20h3.4a1 1 0 001-1V9.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  categories: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" strokeLinejoin="round" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" strokeLinejoin="round" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" strokeLinejoin="round" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" strokeLinejoin="round" />
    </>
  ),
  bookings: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" strokeLinejoin="round" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" strokeLinecap="round" />
      <path d="M7.8 14.2l1.9 1.9 3.6-3.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  offers: (
    <>
      <path
        d="M12.6 3.5H6.4A2.4 2.4 0 004 5.9v6.2c0 .6.25 1.2.7 1.65l6.05 6.05a2.4 2.4 0 003.4 0l5.9-5.9a2.4 2.4 0 000-3.4L12.6 3.5z"
        strokeLinejoin="round"
      />
      <circle cx="8.9" cy="8.9" r="1.4" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8.2" r="3.9" strokeLinejoin="round" />
      <path
        d="M4.6 20c.9-3.4 3.9-5.4 7.4-5.4s6.5 2 7.4 5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
};

const items: Item[] = [
  {
    href: '/',
    label: 'Home',
    match: (p) => p === '/',
    icon: icons.home,
  },
  {
    href: '/categories',
    label: 'Categories',
    match: (p) => p.startsWith('/categories') || p.startsWith('/services'),
    icon: icons.categories,
  },
  {
    href: '/dashboard?tab=bookings',
    label: 'Bookings',
    match: (p, q) =>
      p.startsWith('/dashboard') || p.startsWith('/bookings') || q.includes('tab=bookings'),
    icon: icons.bookings,
  },
  {
    href: '/offers',
    label: 'Offers',
    match: (p) => p.startsWith('/offers') || p.startsWith('/promocodes'),
    icon: icons.offers,
  },
  {
    href: '/profile',
    label: 'Profile',
    match: (p) => p.startsWith('/profile') || p.startsWith('/account'),
    icon: icons.profile,
  },
];

function BottomNavInner() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const query = searchParams?.toString() ?? '';
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Hide on auth screens so the form is never covered
  if (pathname.startsWith('/login') || pathname.startsWith('/register')) return null;

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 backdrop-blur-md bottom-nav-safe lg:flex lg:justify-center lg:border-0 lg:bg-transparent lg:backdrop-blur-none"
    >
      <ul className="mx-auto flex w-full max-w-lg items-stretch justify-between gap-1 px-2 lg:my-3 lg:w-auto lg:gap-2 lg:rounded-full lg:border lg:border-line lg:bg-surface/95 lg:px-3 lg:shadow-float lg:backdrop-blur-md">
        {items.map((item) => {
          const active = mounted ? item.match(pathname, query) : false;
          const needsAuth = item.href.startsWith('/dashboard') || item.href.startsWith('/profile');
          const href = needsAuth && !mounted ? '/' : item.href;

          return (
            <li key={item.label} className="flex-1 lg:flex-none">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative flex min-h-[3.25rem] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 transition-all duration-200 lg:min-h-0 lg:w-20 lg:rounded-full lg:py-2.5',
                  active ? 'text-brand' : 'text-muted hover:text-ink',
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 items-center justify-center transition-transform duration-200',
                    active && 'scale-105',
                  )}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={active ? 2.1 : 1.7}
                    className="h-6 w-6"
                    aria-hidden
                  >
                    {item.icon}
                  </svg>
                </span>
                <span
                  className={cn(
                    'text-[10.5px] leading-none transition-all duration-200 lg:text-[11px]',
                    active ? 'font-extrabold' : 'font-semibold',
                  )}
                >
                  {item.label}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'absolute -top-px h-1 w-1 rounded-full bg-brand transition-all duration-300 lg:top-1',
                    active ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
      <span className="sr-only">{user ? `Signed in as ${user.name}` : 'Not signed in'}</span>
    </nav>
  );
}

export function BottomNav() {
  return (
    <Suspense fallback={null}>
      <BottomNavInner />
    </Suspense>
  );
}
