import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { AuthVisualPanel } from '@/components/AuthVisualPanel';

export const metadata: Metadata = {
  title: 'Register',
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ as?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const defaultType = sp?.as === 'provider' ? 'PROVIDER' : 'CUSTOMER';
  const preselectCategory = typeof sp?.category === 'string' ? sp.category : undefined;

  return (
    <main className="grid min-h-[calc(100dvh-3.5rem-1px)] lg:h-[calc(100vh-4rem-1px)] lg:overflow-hidden lg:grid-cols-[1.05fr_0.95fr]">
      {/* Left: Full-bleed modern photography reel */}
      <AuthVisualPanel />

      {/* Right: Clean elevated registration card */}
      <div className="flex flex-col items-center justify-start overflow-y-auto bg-surface px-4 py-5 sm:px-8 lg:justify-center lg:py-6">
        <div className="w-full max-w-lg rounded-3xl border border-line bg-mist/70 p-6 shadow-raised sm:p-7">
          <span className="inline-flex rounded-full border border-brand-line bg-brand-soft px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-brand">
            Get started
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-muted">
            Already registered?{' '}
            <Link href="/login" className="font-bold text-brand transition hover:underline">
              Log in
            </Link>
          </p>

          <AuthForm
            mode="register"
            initialAccountType={defaultType}
            initialCategorySlug={preselectCategory}
          />
        </div>
      </div>
    </main>
  );
}
