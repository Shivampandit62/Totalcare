'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiGet } from '@/lib/api-client';
import { cn } from '@/lib/cn';

type LiveCategory = { id: string; name: string; slug: string; parentId?: string | null };

type FormState = {
  name: string;
  email: string;
  phone: string;
  category: string;
  experience: string;
  message: string;
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

const EMPTY: FormState = {
  name: '',
  email: '',
  phone: '',
  category: '',
  experience: '',
  message: '',
};

const inputClass =
  'mt-1 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-brand';

function validate(values: FormState): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (name.length < 2 || name.length > 120) {
    errors.name = 'Enter your full name (2–120 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  const phone = values.phone.trim();
  if (phone.length < 8 || phone.length > 20) {
    errors.phone = 'Enter a phone number of 8–20 characters.';
  }
  if (!values.category) errors.category = 'Choose the category you work in.';
  const years = Number(values.experience);
  if (
    values.experience.trim() === '' ||
    !Number.isFinite(years) ||
    years < 0 ||
    years > 50 ||
    !Number.isInteger(years)
  ) {
    errors.experience = 'Enter years of experience as a whole number (0–50).';
  }
  if (values.message.trim().length < 10) {
    errors.message = 'Tell us a little more — at least 10 characters.';
  }
  return errors;
}

export function ApplyForm() {
  const [values, setValues] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [liveCategories, setLiveCategories] = useState<LiveCategory[]>([]);

  useEffect(() => {
    let cancelled = false;
    apiGet<{ items: LiveCategory[] }>('/services/categories')
      .then((res) => {
        if (!cancelled) setLiveCategories((res.items || []).filter((c) => !c.parentId));
      })
      .catch(() => {
        if (!cancelled) setLiveCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function set<K extends keyof FormState>(key: K, value: string) {
    setValues((prev) => {
      const next: FormState = { ...prev };
      next[key] = value;
      return next;
    });
    setErrors((prev) => {
      const next: FieldErrors = { ...prev };
      next[key] = undefined;
      return next;
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    try {
      localStorage.setItem(
        'tc.pro-application',
        JSON.stringify({ ...values, recordedAt: new Date().toISOString() }),
      );
    } catch {
      /* storage unavailable — the success state still shows below */
    }
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-3xl border border-success/30 bg-success/5 p-6 text-center sm:p-8"
      >
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            className="h-6 w-6 text-success"
            aria-hidden
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h3 className="mt-4 text-xl font-extrabold text-ink">Application recorded for review</h3>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted">
          Thanks, {values.name.trim().split(' ')[0] || 'there'} — your details are saved on this
          device and ready for our onboarding team. We do not have an online application endpoint
          yet, so please share them with us on Support to complete the process; we will follow up
          for verification.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/register?as=provider${values.category ? `&category=${encodeURIComponent(values.category)}` : ''}`}
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Create Provider Account
          </Link>
          <Link
            href="/support"
            className="rounded-full border border-line px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Contact Support
          </Link>
          <button
            type="button"
            onClick={() => {
              setValues(EMPTY);
              setErrors({});
              setSubmitted(false);
            }}
            className="rounded-full border border-line px-5 py-2.5 text-sm font-bold text-muted transition hover:border-brand hover:text-brand"
          >
            Submit another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-1">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Full name</span>
          <input
            type="text"
            value={values.name}
            onChange={(e) => set('name', e.target.value)}
            maxLength={120}
            placeholder="Your name"
            aria-invalid={!!errors.name}
            className={cn(inputClass, errors.name && 'border-danger')}
          />
          {errors.name ? (
            <span className="mt-1 block text-xs font-semibold text-danger">{errors.name}</span>
          ) : null}
        </label>

        <label className="block sm:col-span-1">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Email</span>
          <input
            type="email"
            value={values.email}
            onChange={(e) => set('email', e.target.value)}
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
            className={cn(inputClass, errors.email && 'border-danger')}
          />
          {errors.email ? (
            <span className="mt-1 block text-xs font-semibold text-danger">{errors.email}</span>
          ) : null}
        </label>

        <label className="block sm:col-span-1">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Phone</span>
          <input
            type="tel"
            value={values.phone}
            onChange={(e) => set('phone', e.target.value)}
            maxLength={20}
            placeholder="9876543210"
            aria-invalid={!!errors.phone}
            className={cn(inputClass, errors.phone && 'border-danger')}
          />
          {errors.phone ? (
            <span className="mt-1 block text-xs font-semibold text-danger">{errors.phone}</span>
          ) : null}
        </label>

        <label className="block sm:col-span-1">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Category</span>
          <select
            value={values.category}
            onChange={(e) => set('category', e.target.value)}
            aria-invalid={!!errors.category}
            className={cn(inputClass, errors.category && 'border-danger')}
          >
            <option value="">Select a category</option>
            {liveCategories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
            <option value="other">Other / not listed</option>
          </select>
          {errors.category ? (
            <span className="mt-1 block text-xs font-semibold text-danger">{errors.category}</span>
          ) : null}
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">
            Years of experience
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={50}
            value={values.experience}
            onChange={(e) => set('experience', e.target.value)}
            placeholder="e.g. 4"
            aria-invalid={!!errors.experience}
            className={cn(inputClass, errors.experience && 'border-danger')}
          />
          {errors.experience ? (
            <span className="mt-1 block text-xs font-semibold text-danger">
              {errors.experience}
            </span>
          ) : null}
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">
            About your work
          </span>
          <textarea
            value={values.message}
            onChange={(e) => set('message', e.target.value)}
            rows={4}
            maxLength={1000}
            placeholder="Skills, certifications, areas you cover, tools you own…"
            aria-invalid={!!errors.message}
            className={cn(inputClass, errors.message && 'border-danger')}
          />
          {errors.message ? (
            <span className="mt-1 block text-xs font-semibold text-danger">{errors.message}</span>
          ) : null}
        </label>
      </div>

      <button
        type="submit"
        className="mt-6 w-full rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark sm:w-auto"
      >
        Submit application
      </button>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        No payment is involved to apply. We review every application before activating a
        professional profile.
      </p>
    </form>
  );
}
