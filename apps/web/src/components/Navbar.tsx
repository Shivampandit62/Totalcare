'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { SearchBar } from '@/components/SearchBar';
import { LocationPicker } from '@/components/LocationPicker';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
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
    <nav
      className="ml-auto hidden min-w-0 items-center gap-1 overflow-x-auto xl:flex"
      aria-label="Admin navigation"
    >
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

function UserAvatar({
  name,
  avatarUrl,
  size = 32,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: number;
}) {
  const [broken, setBroken] = useState(false);
  const src = avatarUrl?.trim();
  if (src && !broken) {
    return (
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        onError={() => setBroken(true)}
        className="shrink-0 rounded-full border border-line object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        className="h-1/2 w-1/2"
      >
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 19.5c1.5-3.5 4-5 7-5s5.5 1.5 7 5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname() || '/';
  const router = useRouter();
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
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setProfileOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // Close menus on navigation
  useEffect(() => {
    setProfileOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const isAdmin =
    !!user && (user.roles.includes('SUPER_ADMIN') || user.roles.includes('ORG_ADMIN'));
  const isPro = !!user && (user.roles.includes('PROVIDER') || user.roles.includes('STAFF'));
  // Workspace chrome (admin/provider navbar) only on its own route — never on home or other pages.
  const adminMode = pathname.startsWith('/admin');
  const providerMode = !adminMode && pathname.startsWith('/provider');
  const authPage = pathname.startsWith('/login') || pathname.startsWith('/register');
  // Avoid redundant second search bar on mobile pages that already render an inline search input.
  const hasInlineSearch = pathname === '/' || pathname === '/services';

  function handleLogout() {
    setProfileOpen(false);
    setMobileOpen(false);
    logout();
    router.push('/');
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="flex h-14 w-full min-w-0 items-center gap-1.5 px-3 sm:gap-3 sm:px-6 lg:h-16 lg:px-8">
        <BrandLogo href="/" />

        {adminMode ? (
          <Link
            href="/admin"
            className="hidden shrink-0 whitespace-nowrap rounded-full border border-brand-line bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand transition hover:border-brand sm:inline-flex"
          >
            Admin Console
          </Link>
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

        <div className={cn('flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2', adminMode ? 'ml-auto xl:ml-0' : 'ml-auto')}>
          <ThemeToggle />
          {!ready ? (
            <span className="h-9 w-9 animate-pulse rounded-full bg-cloud" aria-hidden />
          ) : user ? (
            <div ref={profileRef} className="relative min-w-0">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Open account menu"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 active:scale-95 lg:h-10 lg:w-10"
              >
                <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={34} />
              </button>

              {profileOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+8px)] z-[60] w-72 overflow-hidden rounded-2xl border border-line bg-surface shadow-float animate-pop-in"
                >
                  <div className="flex items-center gap-3 border-b border-line-soft px-4 py-4">
                    <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={48} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                      <span className="mt-1.5 inline-flex rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand">
                        {isAdmin ? 'Admin' : isPro ? 'Service Provider' : 'Customer'}
                      </span>
                    </div>
                  </div>
                  <div className="max-h-[55vh] overflow-y-auto p-1.5">
                    <MenuLink href="/profile" onClick={() => setProfileOpen(false)}>
                      My Profile
                    </MenuLink>
                    <MenuLink href="/profile" onClick={() => setProfileOpen(false)}>
                      Edit Profile
                    </MenuLink>
                    <MenuLink href="/dashboard?tab=bookings" onClick={() => setProfileOpen(false)}>
                      My Bookings
                    </MenuLink>
                    <MenuLink href="/wishlist" onClick={() => setProfileOpen(false)}>
                      Wishlist
                    </MenuLink>
                    <MenuLink href="/profile" onClick={() => setProfileOpen(false)}>
                      Account Settings
                    </MenuLink>
                    <MenuLink href="/support" onClick={() => setProfileOpen(false)}>
                      Help &amp; Support
                    </MenuLink>
                    {isAdmin ? (
                      <MenuLink href="/admin" onClick={() => setProfileOpen(false)}>
                        Admin Console
                      </MenuLink>
                    ) : isPro ? (
                      <MenuLink href="/provider?tab=profile" onClick={() => setProfileOpen(false)}>
                        Provider Studio
                      </MenuLink>
                    ) : null}
                  </div>
                  <div className="border-t border-line-soft p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-danger transition hover:bg-danger/5"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-bold text-ink transition hover:bg-cloud active:scale-95 sm:px-4 sm:text-sm"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="shrink-0 whitespace-nowrap rounded-full bg-brand px-3 py-2 text-xs font-bold text-white shadow-card transition hover:bg-brand-dark active:scale-95 sm:px-4 sm:text-sm"
              >
                Sign Up
              </Link>
            </>
          )}

          {adminMode ? (
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-ink transition hover:bg-cloud xl:hidden"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>

      {!adminMode && !providerMode && !authPage && !hasInlineSearch ? (
        <div className="flex items-center gap-2 border-t border-line-soft bg-surface px-3 py-2 lg:hidden">
          <div className="max-w-[44%] shrink-0">
            <LocationPicker compact />
          </div>
          <div className="min-w-0 flex-1">
            <SearchBar placeholder="Search…" />
          </div>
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
              <BrandLogo href="/" />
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
                  onClick={handleLogout}
                  className="w-full rounded-full border border-line px-4 py-2.5 text-sm font-bold text-danger transition hover:border-danger hover:bg-danger/5"
                >
                  Logout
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
      role="menuitem"
      onClick={onClick}
      className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-cloud hover:text-ink"
    >
      {children}
    </Link>
  );
}
