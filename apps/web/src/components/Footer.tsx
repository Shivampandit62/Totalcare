'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { apiGet } from '@/lib/api-client';
import { BrandLogo } from '@/components/BrandLogo';

const columns = [
  {
    title: 'About NeedSpire',
    items: [
      { href: '/about', label: 'Who we are' },
      { href: '/about#how-it-works', label: 'How it works' },
      { href: '/about#why-us', label: 'Why choose us' },
      { href: '/categories', label: 'All categories' },
    ],
  },
  {
    title: 'Become a Professional',
    items: [
      { href: '/become-a-professional', label: 'Register as a professional' },
      { href: '/become-a-professional', label: 'Professional panel' },
      { href: '/become-a-professional#earnings', label: 'Earnings & commission' },
      { href: '/support', label: 'Partner support' },
    ],
  },
  {
    title: 'Help & Support',
    items: [
      { href: '/support', label: 'Help centre' },
      { href: '/support', label: 'Raise a complaint' },
      { href: '/dashboard', label: 'My bookings' },
      { href: '/legal/cancellation', label: 'Cancellation policy' },
    ],
  },
];

const legal = [
  { href: '/legal/terms', label: 'Terms & Conditions' },
  { href: '/legal/privacy', label: 'Privacy Policy' },
  { href: '/legal/cancellation', label: 'Cancellation Policy' },
];

const socials = [
  {
    label: 'Instagram',
    href: 'https://instagram.com',
    icon: (
      <path d="M12 7.6A4.4 4.4 0 1016.4 12 4.4 4.4 0 0012 7.6zm0 7.2A2.8 2.8 0 1114.8 12 2.8 2.8 0 0112 14.8zM17.6 6a1 1 0 11-1 1 1 1 0 011-1zM12 3.6c2.7 0 3 0 4.1.06a5.6 5.6 0 011.9.35 3.9 3.9 0 012.2 2.2 5.6 5.6 0 01.35 1.9c.05 1.1.06 1.4.06 4.1s0 3-.06 4.1a5.6 5.6 0 01-.35 1.9 3.9 3.9 0 01-2.2 2.2 5.6 5.6 0 01-1.9.35c-1.1.05-1.4.06-4.1.06s-3 0-4.1-.06a5.6 5.6 0 01-1.9-.35 3.9 3.9 0 01-2.2-2.2 5.6 5.6 0 01-.35-1.9C3.6 15 3.6 14.7 3.6 12s0-3 .06-4.1a5.6 5.6 0 01.35-1.9 3.9 3.9 0 012.2-2.2 5.6 5.6 0 011.9-.35C9 3.6 9.3 3.6 12 3.6zm0-1.6c-2.8 0-3.1 0-4.2.06a7.2 7.2 0 00-2.4.46 5.5 5.5 0 00-3.1 3.1 7.2 7.2 0 00-.46 2.4C1.6 8.9 1.6 9.2 1.6 12s0 3.1.06 4.2a7.2 7.2 0 00.46 2.4 5.5 5.5 0 003.1 3.1 7.2 7.2 0 002.4.46c1.1.05 1.4.06 4.2.06s3.1 0 4.2-.06a7.2 7.2 0 002.4-.46 5.5 5.5 0 003.1-3.1 7.2 7.2 0 00.46-2.4c.05-1.1.06-1.4.06-4.2s0-3.1-.06-4.2a7.2 7.2 0 00-.46-2.4 5.5 5.5 0 00-3.1-3.1 7.2 7.2 0 00-2.4-.46C15.1 2 14.8 2 12 2z" />
    ),
  },
  {
    label: 'Facebook',
    href: 'https://facebook.com',
    icon: (
      <path d="M14 8.5h2.5V5.8c-.4-.06-1.9-.2-3.6-.2-3.5 0-5.4 2-5.4 5.3v2.6H5v3h2.5V22h3.4v-5.5H14l.5-3h-3.6v-2.3c0-1.4.4-2.7 2.6-2.7z" />
    ),
  },
  {
    label: 'X',
    href: 'https://x.com',
    icon: <path d="M17.6 3h3l-6.6 7.5L22 21h-6.2l-4.4-5.7L6.3 21H3.2l7-8L2.5 3h6.3l4 5.3L17.6 3zm-1.1 16.2h1.7L7.6 4.7H5.8l10.7 14.5z" />,
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com',
    icon: (
      <path d="M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 002.4 7.2 26 26 0 002 12a26 26 0 00.4 4.8 2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8A26 26 0 0022 12a26 26 0 00-.4-4.8zM10 15V9l5.2 3L10 15z" />
    ),
  },
];

export function Footer() {
  const pathname = usePathname() || '/';
  const { user } = useAuth();
  const [activeCategories, setActiveCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  const isAdmin =
    !!user && (user.roles.includes('SUPER_ADMIN') || user.roles.includes('ORG_ADMIN'));
  const isPro = !!user && (user.roles.includes('PROVIDER') || user.roles.includes('STAFF'));
  const providerWorkspace = !isAdmin && (isPro || pathname.startsWith('/provider'));

  useEffect(() => {
    if (isAdmin || providerWorkspace || pathname.startsWith('/admin')) return;
    let cancelled = false;
    apiGet<{ items: { id: string; name: string; slug: string; parentId?: string | null }[] }>(
      '/services/categories',
    )
      .then((res) => {
        if (cancelled) return;
        setActiveCategories((res.items || []).filter((c) => !c.parentId).slice(0, 5));
      })
      .catch(() => {
        if (!cancelled) setActiveCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, providerWorkspace, pathname]);

  if (pathname.startsWith('/login') || pathname.startsWith('/register')) {
    return null;
  }

  if (isAdmin || pathname.startsWith('/admin')) {
    return (
      <footer className="mt-auto border-t border-line bg-mist">
        <div className="page-container flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} NeedSpire Admin Console.</p>
          <p>Restricted administrative workspace</p>
        </div>
      </footer>
    );
  }

  if (providerWorkspace) {
    return (
      <footer className="mt-auto border-t border-line bg-mist">
        <div className="page-container flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between lg:pr-20">
          <p>© {new Date().getFullYear()} NeedSpire Provider Studio.</p>
          <p>Dedicated workspace for service professionals</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-16 border-t border-line bg-mist">
      <div className="page-container py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <BrandLogo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Book trusted professionals for everything your home needs — cleaning, repairs,
              salon, cooking and events, with transparent pricing and one unified account.
            </p>
            <div className="mt-5 flex gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition hover:border-brand hover:text-brand"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden>
                    {s.icon}
                  </svg>
                </a>
              ))}
            </div>
          </div>

          <div key="our-services">
            <p className="text-sm font-extrabold text-ink">Our Services</p>
            <ul className="mt-4 space-y-2.5">
              {activeCategories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/services?category=${encodeURIComponent(c.slug)}`}
                    className="text-sm text-muted transition hover:text-brand"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/services" className="text-sm text-muted transition hover:text-brand">
                  View all services
                </Link>
              </li>
            </ul>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-sm font-extrabold text-ink">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.items.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-sm text-muted transition hover:text-brand"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-line bg-surface p-5 sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">Contact us</p>
            <p className="mt-1 text-sm text-muted">
              support@needspire.io · +91 98765 43210 · Mon–Sun, 8 am – 10 pm
            </p>
          </div>
          <Link
            href="/support"
            className="mt-4 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark sm:mt-0"
          >
            Get support
          </Link>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="page-container flex flex-col gap-3 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between lg:pr-20">
          <p>© {new Date().getFullYear()} NeedSpire. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {legal.map((l) => (
              <Link key={l.label} href={l.href} className="transition hover:text-brand">
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
