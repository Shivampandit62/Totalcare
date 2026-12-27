'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { SearchBar } from '@/components/SearchBar';
import { LocationPicker } from '@/components/LocationPicker';
import { initials } from '@/lib/format';
import { cn } from '@/lib/cn';

const navLinks = [
  { href: '/offers', label: 'Offers' },
  { href: '/become-a-professional', label: 'Become a Professional' },
  { href: '/dashboard', label: 'My Bookings' },
  { href: '/support', label: 'Help & Support' },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex shrink-0 items-center gap-2" aria-label="Totalcare home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand shadow-card transition group-hover:bg-brand-dark">
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-white" aria-hidden>
          <path
            d="M4 11.2L12 4l8 7.2"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6.5 10.5V19a1 1 0 001 1h9a1 1 0 001-1v-8.5"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <path
            d="M9.75 14.5l1.6 1.6 3.2-3.4"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact ? (
        <span className="text-lg font-extrabold tracking-tight text-ink">
          Total<span className="text-brand">care</span>
        </span>
      ) : null}
    </Link>
  );
}

export function Navbar() {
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

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="page-container flex h-16 items-center gap-3">
        <Logo />

        <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
          <div className="hidden shrink-0 xl:block">
            <LocationPicker />
          </div>
          <SearchBar className="max-w-xl flex-1" />
        </div>

        <nav className="ml-auto hidden items-center gap-1 xl:flex">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-2 text-sm font-semibold text-ink-soft transition hover:bg-cloud hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 xl:ml-0">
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
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className={cn('h-3.5 w-3.5 text-muted transition', profileOpen && 'rotate-180')}>
                  <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {profileOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-2xl border border-line bg-surface shadow-float animate-pop-in">
                  <div className="border-b border-line-soft px-4 py-3">
                    <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <div className="p-1.5">
                    <MenuLink href="/dashboard?tab=bookings" onClick={() => setProfileOpen(false)}>
                      My Bookings
                    </MenuLink>
                    <MenuLink href="/dashboard?tab=notifications" onClick={() => setProfileOpen(false)}>
                      Notifications
                    </MenuLink>
                    <MenuLink href="/profile" onClick={() => setProfileOpen(false)}>
                      Profile & Addresses
                    </MenuLink>
                    <MenuLink href="/offers" onClick={() => setProfileOpen(false)}>
                      Offers & Coupons
                    </MenuLink>
                    <MenuLink href="/become-a-professional" onClick={() => setProfileOpen(false)}>
                      Become a Professional
                    </MenuLink>
                    {user && (user.roles.includes('PROVIDER') || user.roles.includes('STAFF')) ? (
                      <MenuLink href="/provider" onClick={() => setProfileOpen(false)}>
                        Professional Dashboard
                      </MenuLink>
                    ) : null}
                    {isAdmin ? (
                      <MenuLink href="/admin" onClick={() => setProfileOpen(false)}>
                        Admin Panel
                      </MenuLink>
                    ) : null}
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
                className="hidden rounded-full px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-cloud sm:block"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-brand px-4 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-dark"
              >
                Sign up
              </Link>
            </>
          )}

          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition hover:bg-cloud lg:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="border-t border-line-soft bg-surface px-4 py-2.5 lg:hidden">
        <SearchBar placeholder="Search services…" />
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/40 animate-fade-in"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 right-0 flex w-80 max-w-[85vw] flex-col bg-surface shadow-float animate-fade-in">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Logo />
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
              <div className="rounded-2xl border border-line bg-mist p-3">
                <LocationPicker compact />
              </div>

              <nav className="mt-5 space-y-1">
                {navLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-3 text-base font-semibold text-ink transition hover:bg-cloud"
                  >
                    {l.label}
                  </Link>
                ))}
                <Link
                  href="/categories"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-3 text-base font-semibold text-ink transition hover:bg-cloud"
                >
                  All Categories
                </Link>
                <Link
                  href="/services"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-3 text-base font-semibold text-ink transition hover:bg-cloud"
                >
                  Browse Services
                </Link>
                {user ? (
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-3 text-base font-semibold text-ink transition hover:bg-cloud"
                  >
                    Dashboard
                  </Link>
                ) : null}
                {isAdmin ? (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-3 text-base font-semibold text-ink transition hover:bg-cloud"
                  >
                    Admin Panel
                  </Link>
                ) : null}
              </nav>
            </div>

            <div className="border-t border-line px-5 py-4">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand">
                      {initials(user.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="w-full rounded-full border border-line px-4 py-2.5 text-sm font-bold text-ink transition hover:border-danger hover:text-danger"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-full bg-brand px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-brand-dark"
                  >
                    Sign up
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-full border border-line px-4 py-3 text-center text-sm font-bold text-ink transition hover:bg-cloud"
                  >
                    Log in
                  </Link>
                </div>
              )}
            </div>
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
