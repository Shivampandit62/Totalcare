import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';

export const metadata: Metadata = {
  title: 'Log in — TOTALCARE',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">Welcome back</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">Log in</h1>
      <p className="mt-2 text-sm text-muted">
        No account?{' '}
        <Link href="/register" className="font-bold text-brand transition hover:underline">
          Register
        </Link>
      </p>
      <AuthForm mode="login" next={next} />
    </main>
  );
}
