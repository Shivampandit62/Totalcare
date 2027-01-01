'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';

type DockItem = {
  href: string;
  label: string;
  match: (path: string, query: string) => boolean;
  icon: React.ReactNode;
};

const icons = {
  dashboard: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" strokeLinejoin="round" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" strokeLinejoin="round" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" strokeLinejoin="round" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" strokeLinejoin="round" />
    </>
  ),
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
  services: (
    <>
      <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
      <circle cx="18" cy="17" r="2.2" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-3.8-3.8" strokeLinecap="round" />
    </>
  ),
  bookings: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" strokeLinejoin="round" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" strokeLinecap="round" />
      <path d="M7.8 14.2l1.9 1.9 3.6-3.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  earnings: (
    <>
      <path d="M6 6h12M6 10h12M10 10c3 0 4 1.5 4 3.5S12.5 17 9 17l5 4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  orders: (
    <>
      <path d="M5 7h14l-1.2 11H6.2L5 7z" strokeLinejoin="round" />
      <path d="M9 7V5.5a3 3 0 016 0V7" strokeLinecap="round" />
    </>
  ),
  schedule: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v4.8l3.2 2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  reviews: (
    <>
      <path
        d="M12 3.8l2.5 5.1 5.6.8-4.1 4 1 5.6L12 16.6l-5 2.7 1-5.6-4.1-4 5.6-.8L12 3.8z"
        strokeLinejoin="round"
      />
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
  alerts: (
    <>
      <path
        d="M18 16v-5a6 6 0 10-12 0v5l-2 2h16l-2-2z"
        strokeLinejoin="round"
      />
      <path d="M10 19a2 2 0 004 0" strokeLinecap="round" />
    </>
  ),
  support: (
    <>
      <path
        d="M21 12a8.5 8.5 0 01-12.4 7.5L4 20.5l1.1-4.3A8.5 8.5 0 1121 12z"
        strokeLinejoin="round"
      />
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

const GUEST_ITEMS: DockItem[] = [
  { href: '/', label: 'Home', match: (p) => p === '/', icon: icons.home },
  { href: '/categories', label: 'Categories', match: (p) => p.startsWith('/categories'), icon: icons.dashboard },
  { href: '/services', label: 'Services', match: (p) => p.startsWith('/services'), icon: icons.services },
  { href: '/offers', label: 'Offers', match: (p) => p.startsWith('/offers'), icon: icons.offers },
  { href: '/search', label: 'Search', match: (p) => p.startsWith('/search'), icon: icons.search },
];

const CUSTOMER_ITEMS: DockItem[] = [
  { href: '/', label: 'Home', match: (p) => p === '/', icon: icons.home },
  { href: '/services', label: 'Services', match: (p) => p.startsWith('/services') || p.startsWith('/categories'), icon: icons.services },
  {
    href: '/dashboard',
    label: 'Dashboard',
    match: (p, q) => p === '/dashboard' && !q.includes('tab='),
    icon: icons.dashboard,
  },
  {
    href: '/dashboard?tab=bookings',
    label: 'Bookings',
    match: (p, q) => p === '/dashboard' && q.includes('tab=bookings'),
    icon: icons.bookings,
  },
  {
    href: '/dashboard?tab=orders',
    label: 'Orders',
    match: (p, q) => p === '/dashboard' && q.includes('tab=orders'),
    icon: icons.orders,
  },
  {
    href: '/dashboard?tab=notifications',
    label: 'Alerts',
    match: (p, q) => p === '/dashboard' && q.includes('tab=notifications'),
    icon: icons.alerts,
  },
  {
    href: '/support',
    label: 'Support',
    match: (p, q) => p.startsWith('/support') || (p === '/dashboard' && q.includes('tab=tickets')),
    icon: icons.support,
  },
  {
    href: '/profile',
    label: 'Profile',
    match: (p) => p.startsWith('/profile'),
    icon: icons.profile,
  },
];

const PROVIDER_ITEMS: DockItem[] = [
  {
    href: '/provider',
    label: 'Dashboard',
    match: (p, q) => p === '/provider' && (!q.includes('tab=') || q.includes('tab=dashboard')),
    icon: icons.dashboard,
  },
  {
    href: '/provider?tab=bookings',
    label: 'Bookings',
    match: (p, q) => p === '/provider' && q.includes('tab=bookings'),
    icon: icons.bookings,
  },
  {
    href: '/provider?tab=services',
    label: 'Services',
    match: (p, q) => p === '/provider' && q.includes('tab=services'),
    icon: icons.services,
  },
  {
    href: '/provider?tab=earnings',
    label: 'Earnings',
    match: (p, q) => p === '/provider' && q.includes('tab=earnings'),
    icon: icons.earnings,
  },
  {
    href: '/provider?tab=schedule',
    label: 'Schedule',
    match: (p, q) => p === '/provider' && q.includes('tab=schedule'),
    icon: icons.schedule,
  },
  {
    href: '/provider?tab=reviews',
    label: 'Reviews',
    match: (p, q) => p === '/provider' && q.includes('tab=reviews'),
    icon: icons.reviews,
  },
  {
    href: '/provider?tab=notifications',
    label: 'Alerts',
    match: (p, q) => p === '/provider' && q.includes('tab=notifications'),
    icon: icons.alerts,
  },
  {
    href: '/provider?tab=profile',
    label: 'Profile',
    match: (p, q) => (p === '/provider' && q.includes('tab=profile')) || p.startsWith('/profile'),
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

  const isPro = !!user && (user.roles.includes('PROVIDER') || user.roles.includes('STAFF'));

  // Hide only on auth screens and admin workspace route — role never changes other pages.
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/admin')
  ) {
    return null;
  }

  const dockItems = !mounted || !user ? GUEST_ITEMS : isPro ? PROVIDER_ITEMS : CUSTOMER_ITEMS;
  const scrollableMobile = dockItems.length > 5;

  return (
    <nav
      aria-label="Primary navigation dock"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center bottom-nav-safe lg:bottom-4 lg:px-4"
    >
      <div className="pointer-events-auto relative w-full lg:w-auto">
        <ul
          className={cn(
            'flex w-full items-stretch border-t border-line bg-surface/95 px-1.5 py-1.5 backdrop-blur-xl no-scrollbar lg:w-auto lg:items-center lg:gap-1 lg:overflow-visible lg:rounded-full lg:border lg:border-line/90 lg:bg-surface/92 lg:px-2 lg:py-1.5 lg:shadow-float',
            scrollableMobile
              ? 'justify-start gap-1 overflow-x-auto snap-x snap-mandatory pr-8 lg:justify-between lg:pr-2'
              : 'justify-between gap-0.5 lg:justify-between',
          )}
        >
          {dockItems.map((item) => {
            const active = mounted ? item.match(pathname, query) : false;

            return (
              <li
                key={item.label}
                className={cn(
                  'shrink-0 lg:shrink-0',
                  scrollableMobile ? 'snap-start' : 'flex-1 lg:flex-none',
                )}
              >
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group relative flex min-h-[3.1rem] min-w-[3.75rem] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 transition-all duration-150 active:scale-95 lg:min-h-0 lg:min-w-0 lg:flex-row lg:gap-1.5 lg:rounded-full lg:px-3.5 lg:py-2 lg:active:scale-100',
                    active
                      ? 'bg-brand text-white shadow-card'
                      : 'text-muted hover:bg-cloud hover:text-ink',
                  )}
                >
                  <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={active ? 2.2 : 1.75}
                      className="h-full w-full"
                      aria-hidden
                    >
                      {item.icon}
                    </svg>
                  </span>
                  <span
                    className={cn(
                      'whitespace-nowrap text-[10px] leading-none lg:text-xs',
                      active ? 'font-extrabold' : 'font-semibold',
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {scrollableMobile ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-9 bg-gradient-to-l from-surface via-surface/80 to-transparent lg:hidden"
          />
        ) : null}
      </div>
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
