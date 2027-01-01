'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
    href: 'https://www.instagram.com/needspire?jplx=MXdibXE4OWswa21pdg==',
    icon: (
      <path d="M12 7.6A4.4 4.4 0 1016.4 12 4.4 4.4 0 0012 7.6zm0 7.2A2.8 2.8 0 1114.8 12 2.8 2.8 0 0112 14.8zM17.6 6a1 1 0 11-1 1 1 1 0 011-1zM12 3.6c2.7 0 3 0 4.1.06a5.6 5.6 0 011.9.35 3.9 3.9 0 012.2 2.2 5.6 5.6 0 01.35 1.9c.05 1.1.06 1.4.06 4.1s0 3-.06 4.1a5.6 5.6 0 01-.35 1.9 3.9 3.9 0 01-2.2 2.2 5.6 5.6 0 01-1.9.35c-1.1.05-1.4.06-4.1.06s-3 0-4.1-.06a5.6 5.6 0 01-1.9-.35 3.9 3.9 0 01-2.2-2.2 5.6 5.6 0 01-.35-1.9C3.6 15 3.6 14.7 3.6 12s0-3 .06-4.1a5.6 5.6 0 01.35-1.9 3.9 3.9 0 012.2-2.2 5.6 5.6 0 011.9-.35C9 3.6 9.3 3.6 12 3.6zm0-1.6c-2.8 0-3.1 0-4.2.06a7.2 7.2 0 00-2.4.46 5.5 5.5 0 00-3.1 3.1 7.2 7.2 0 00-.46 2.4C1.6 8.9 1.6 9.2 1.6 12s0 3.1.06 4.2a7.2 7.2 0 00.46 2.4 5.5 5.5 0 003.1 3.1 7.2 7.2 0 002.4.46c1.1.05 1.4.06 4.2.06s3.1 0 4.2-.06a7.2 7.2 0 002.4-.46 5.5 5.5 0 003.1-3.1 7.2 7.2 0 00.46-2.4c.05-1.1.06-1.4.06-4.2s0-3.1-.06-4.2a7.2 7.2 0 00-.46-2.4 5.5 5.5 0 00-3.1-3.1 7.2 7.2 0 00-2.4-.46C15.1 2 14.8 2 12 2z" />
    ),
  },
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/share/1FAo1dNQbe/',
    icon: (
      <path d="M14 8.5h2.5V5.8c-.4-.06-1.9-.2-3.6-.2-3.5 0-5.4 2-5.4 5.3v2.6H5v3h2.5V22h3.4v-5.5H14l.5-3h-3.6v-2.3c0-1.4.4-2.7 2.6-2.7z" />
    ),
  },
  {
    label: 'X',
    href: 'https://x.com/Needspire',
    icon: <path d="M17.6 3h3l-6.6 7.5L22 21h-6.2l-4.4-5.7L6.3 21H3.2l7-8L2.5 3h6.3l4 5.3L17.6 3zm-1.1 16.2h1.7L7.6 4.7H5.8l10.7 14.5z" />,
  },
  {
    label: 'Reddit',
    href: 'https://www.reddit.com/user/officialNeedspire/',
    icon: (
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    ),
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com/@needspire?si=IVUq7AJizfELMiwg',
    icon: (
      <path d="M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 00.5 6.2 31.2 31.2 0 000 12a31.2 31.2 0 00.5 5.8 3 3 0 002.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 002.1-2.1A31.2 31.2 0 0024 12a31.2 31.2 0 00-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
    ),
  },
];

export function Footer() {
  const pathname = usePathname() || '/';
  const [activeCategories, setActiveCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  // Workspace footers only on their own routes — home/other pages keep the normal footer.
  const adminWorkspace = pathname.startsWith('/admin');
  const providerWorkspace = !adminWorkspace && pathname.startsWith('/provider');

  useEffect(() => {
    if (adminWorkspace || providerWorkspace) return;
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
  }, [adminWorkspace, providerWorkspace]);

  if (pathname.startsWith('/login') || pathname.startsWith('/register')) {
    return null;
  }

  if (adminWorkspace) {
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
      <footer className="mt-auto border-t border-line bg-mist bottom-nav-pad">
        <div className="page-container flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between lg:pr-20">
          <p>© {new Date().getFullYear()} NeedSpire Provider Studio.</p>
          <p>Dedicated workspace for service professionals</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-16 border-t border-line bg-mist bottom-nav-pad">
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
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition hover:border-brand hover:text-brand active:scale-95 lg:h-9 lg:w-9"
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
        <div className="page-container flex flex-col gap-3 py-5 pr-16 text-xs text-muted sm:flex-row sm:items-center sm:justify-between lg:pr-20">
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
