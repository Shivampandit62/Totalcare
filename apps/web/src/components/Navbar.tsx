'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { SearchBar } from '@/components/SearchBar';
import { LocationPicker } from '@/components/LocationPicker';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { initials } from '@/lib/format';
import { cn } from '@/lib/cn';

const adminNavLinks = [
  { href: '/admin', tab: 'overview', label: 'Overview' },
  { href: '/admin?tab=categories', tab: 'categories', label: 'Categories' },
  { href: '/admin?tab=bookings', tab: 'bookings', label: 'Bookings' },
  { href: '/admin?tab=users', tab: 'users', label: 'Users' },
  { href: '/admin?tab=services', tab: 'services', label: 'Services' },
  { href: '/admin?tab=spaces', tab: 'spaces', label: 'Spaces' },
  { href: '/admin?tab=orders', tab: 'orders', label: 'Orders' },
  { href: '/admin?tab=tickets', tab: 'tickets', label: 'Tickets' },
  { href: '/admin?tab=system', tab: 'system', label: 'System' },
];

function AdminHeaderNav() {
  const searchParams = useSearchParams();
  const currentTab = searchParams?.get('tab') || 'overview';
  return (
    <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Admin navigation">
      {adminNavLinks.map((l) => {
        const active = currentTab === l.tab;
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm font-semibold transition',
              active
                ? 'bg-brand text-white shadow-card'
                : 'text-ink-soft hover:bg-cloud hover:text-ink',
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Navbar() {
  const pathname = usePathname() || '/';
  const { user, logout, ready } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const isAdmin =
    !!user && (user.roles.includes('SUPER_ADMIN') || user.roles.includes('ORG_ADMIN'));
  const isPro = !!user && (user.roles.includes('PROVIDER') || user.roles.includes('STAFF'));
  const adminMode = isAdmin || pathname.startsWith('/admin');
  const providerMode = !adminMode && (isPro || pathname.startsWith('/provider'));
  const authPage = pathname.startsWith('/login') || pathname.startsWith('/register');

  // Top header is intentionally minimal (no duplicate nav links) —
  // primary navigation for Customers, Providers & Guests lives exclusively in the Floating Bottom Dock.
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="flex h-16 w-full items-center gap-3 px-4 sm:px-6 lg:px-8">
        <BrandLogo href={adminMode ? '/admin' : providerMode ? '/provider' : '/'} />

        {adminMode ? (
          <span className="hidden shrink-0 whitespace-nowrap rounded-full border border-brand-line bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand sm:inline-flex">
            Admin Console
          </span>
        ) : providerMode ? (
          <span className="hidden shrink-0 whitespace-nowrap rounded-full border border-brand-line bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand sm:inline-flex">
            Provider Studio
          </span>
        ) : null}

        {!adminMode && !providerMode && !authPage ? (
          <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
            <div className="hidden shrink-0 xl:block">
              <LocationPicker />
            </div>
            <SearchBar className="max-w-2xl flex-1" />
          </div>
        ) : null}

        {adminMode ? (
          <Suspense fallback={null}>
            <AdminHeaderNav />
          </Suspense>
        ) : null}

        <div className={cn('ml-auto flex items-center gap-2', adminMode && 'lg:ml-0')}>
          <ThemeToggle />
          {!ready ? (
            <span className="h-9 w-24 animate-pulse rounded-full bg-cloud" aria-hidden />
          ) : user ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 transition hover:border-brand"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand">
                  {initials(user.name)}
                </span>
                <span className="hidden text-sm font-bold text-ink sm:block">
                  {user.name.split(' ')[0]}
                </span>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  className={cn('h-3.5 w-3.5 text-muted transition', profileOpen && 'rotate-180')}
                >
                  <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {profileOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-2xl border border-line bg-surface shadow-float animate-pop-in">
                  <div className="border-b border-line-soft px-4 py-3">
                    <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                    <span className="mt-1.5 inline-flex rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand">
                      {isAdmin ? 'Admin' : isPro ? 'Service Provider' : 'Customer'}
                    </span>
                  </div>
                  <div className="p-1.5">
                    {isAdmin ? (
                      <MenuLink href="/admin" onClick={() => setProfileOpen(false)}>
                        Admin Console
                      </MenuLink>
                    ) : isPro ? (
                      <>
                        <MenuLink href="/provider?tab=profile" onClick={() => setProfileOpen(false)}>
                          Provider Profile
                        </MenuLink>
                        <MenuLink href="/support" onClick={() => setProfileOpen(false)}>
                          Partner Support
                        </MenuLink>
                      </>
                    ) : (
                      <>
                        <MenuLink href="/profile" onClick={() => setProfileOpen(false)}>
                          Account &amp; Profile
                        </MenuLink>
                        <MenuLink href="/become-a-professional" onClick={() => setProfileOpen(false)}>
                          Become a Professional
                        </MenuLink>
                      </>
                    )}
                  </div>
                  <div className="border-t border-line-soft p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-danger transition hover:bg-danger/5"
                    >
                      Log out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-full px-4 py-2 text-sm font-bold text-ink transition hover:bg-cloud sm:block"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-white shadow-card transition hover:bg-brand-dark"
              >
                Sign up
              </Link>
            </>
          )}

          {adminMode ? (
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition hover:bg-cloud lg:hidden"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>

      {!adminMode && !providerMode && !authPage ? (
        <div className="border-t border-line-soft bg-surface px-4 py-2.5 lg:hidden">
          <SearchBar placeholder="Search services…" />
        </div>
      ) : null}

      {adminMode && mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/45 animate-fade-in"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-surface shadow-float animate-fade-in">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <BrandLogo href="/admin" />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <nav className="space-y-1">
                {adminNavLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-3 text-base font-semibold text-ink transition hover:bg-cloud"
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
            </div>
            {user ? (
              <div className="border-t border-line px-5 py-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="w-full rounded-full border border-line px-4 py-2.5 text-sm font-bold text-danger transition hover:border-danger hover:bg-danger/5"
                >
                  Log out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}

function MenuLink({
  href,
  children,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-cloud hover:text-ink"
    >
      {children}
    </Link>
  );
}
