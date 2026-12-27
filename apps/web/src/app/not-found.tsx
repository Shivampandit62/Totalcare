import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Not found — TOTALCARE' };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">404</p>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-ink">Page not found</h1>
      <p className="mt-3 text-sm text-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Back home
        </Link>
        <Link
          href="/categories"
          className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink-soft transition hover:border-brand hover:text-brand"
        >
          Browse categories
        </Link>
        <Link
          href="/support"
          className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink-soft transition hover:border-brand hover:text-brand"
        >
          Contact support
        </Link>
      </div>
    </main>
  );
}
