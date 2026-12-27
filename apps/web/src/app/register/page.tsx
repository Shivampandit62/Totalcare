import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';

export const metadata: Metadata = {
  title: 'Register — TOTALCARE',
};

export default function RegisterPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">Get started</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">Create account</h1>
      <p className="mt-2 text-sm text-muted">
        Already registered?{' '}
        <Link href="/login" className="font-bold text-brand transition hover:underline">
          Log in
        </Link>
      </p>
      <AuthForm mode="register" />
    </main>
  );
}
