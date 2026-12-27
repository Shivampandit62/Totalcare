import type { Metadata } from 'next';
import Link from 'next/link';
import { ForgotPasswordForm } from '@/components/ForgotPasswordForm';

export const metadata: Metadata = {
  title: 'Forgot password',
  description: 'Reset your Totalcare account password.',
};

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <span className="text-xs font-bold uppercase tracking-[0.25em] text-brand">
        Account recovery
      </span>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">Forgot password?</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Enter your account email and we will generate a 6-digit reset code, then set a new password.
      </p>
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm text-muted">
        Remembered it?{' '}
        <Link href="/login" className="font-bold text-brand hover:underline">
          Back to login
        </Link>
      </p>
    </main>
  );
}
