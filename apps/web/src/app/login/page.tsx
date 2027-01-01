import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { AuthVisualPanel } from '@/components/AuthVisualPanel';

export const metadata: Metadata = {
  title: 'Log in',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-[calc(100dvh-3.5rem-1px)] lg:h-[calc(100vh-4rem-1px)] lg:overflow-hidden lg:grid-cols-[1.08fr_0.92fr]">
      {/* Left: Full-bleed modern photography reel */}
      <AuthVisualPanel />

      {/* Right: Clean elevated login card */}
      <div className="flex flex-col items-center justify-start bg-surface px-4 py-6 sm:px-8 lg:justify-center lg:py-4">
        <div className="w-full max-w-md rounded-3xl border border-line bg-mist/70 p-6 shadow-raised sm:p-8">
          <span className="inline-flex rounded-full border border-brand-line bg-brand-soft px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-brand">
            Welcome back
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Log in
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            New to NeedSpire?{' '}
            <Link href="/register" className="font-bold text-brand transition hover:underline">
              Create account
            </Link>
          </p>

          <AuthForm mode="login" next={next} />
        </div>
      </div>
    </main>
  );
}
