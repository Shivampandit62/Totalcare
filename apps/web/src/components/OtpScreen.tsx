'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  useAuth,
  type AuthUser,
  type OtpPurpose,
  type OtpProfile,
  type OtpRequestResult,
} from '@/lib/auth-context';

type Props = {
  email: string;
  purpose: OtpPurpose;
  /** Result of the OTP request that opened this screen. */
  initial: OtpRequestResult;
  profile?: OtpProfile;
  title?: string;
  hint?: string;
  /** Called after the account/session is established. */
  onSuccess?: (user?: AuthUser) => void;
  /** Return to the email step. */
  onBack: () => void;
};

const BOX =
  'h-14 w-11 rounded-xl border text-center text-xl font-extrabold text-ink outline-none transition sm:h-16 sm:w-13 sm:text-2xl';

export function OtpScreen({
  email,
  purpose,
  initial,
  profile,
  title,
  hint,
  onSuccess,
  onBack,
}: Props) {
  const { requestOtp, verifyOtp } = useAuth();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [expiresAt, setExpiresAt] = useState(initial.expiresAt);
  const [devCode, setDevCode] = useState<string | undefined>(initial.devCode);
  const [remaining, setRemaining] = useState(initial.expiresInSeconds);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const autoSubmitted = useRef(false);

  const code = digits.join('');
  const complete = code.length === 6 && digits.every((d) => d !== '');
  const expired = remaining <= 0;

  // Countdown — derived from the server-issued expiry timestamp.
  useEffect(() => {
    const tick = () => {
      const ms = new Date(expiresAt).getTime() - Date.now();
      setRemaining(Math.max(0, Math.ceil(ms / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  const submit = useCallback(
    async (value: string) => {
      if (value.length !== 6 || verifying || success) return;
      setVerifying(true);
      setError(null);
      setNotice(null);
      try {
        const verifiedUser = await verifyOtp(email, value, purpose, profile);
        setSuccess(true);
        onSuccess?.(verifiedUser);
      } catch (err) {
        const e = err as Error & { code?: string };
        setError(e.message || 'Verification failed');
        if (e.code === 'OTP_EXPIRED' || e.code === 'OTP_MISSING' || e.code === 'OTP_LOCKED') {
          setRemaining(0);
          setDigits(Array(6).fill(''));
          inputs.current[0]?.focus();
        } else {
          setDigits(Array(6).fill(''));
          inputs.current[0]?.focus();
        }
      } finally {
        setVerifying(false);
      }
    },
    [email, profile, purpose, verifyOtp, verifying, success, onSuccess],
  );

  // Auto-submit once all six digits are present.
  useEffect(() => {
    if (complete && !autoSubmitted.current && !verifying && !success) {
      autoSubmitted.current = true;
      void submit(code);
    }
    if (!complete) autoSubmitted.current = false;
  }, [complete, code, submit, verifying, success]);

  function setDigit(index: number, value: string) {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }
    const next = [...digits];
    // Support typing over a filled box and multi-digit pastes.
    clean.split('').forEach((ch, offset) => {
      if (index + offset < 6) next[index + offset] = ch;
    });
    setDigits(next);
    const target = Math.min(5, index + clean.length);
    inputs.current[target]?.focus();
  }

  function onKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputs.current[index + 1]?.focus();
    }
  }

  function onPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!text) return;
    e.preventDefault();
    const next = Array(6).fill('');
    text.split('').forEach((ch, i) => (next[i] = ch));
    setDigits(next);
    inputs.current[Math.min(5, text.length - 1)]?.focus();
  }

  async function resend() {
    if (resending || (!expired && remaining > 0)) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const result = await requestOtp(email, purpose, profile);
      setExpiresAt(result.expiresAt);
      setDevCode(result.devCode);
      setDigits(Array(6).fill(''));
      autoSubmitted.current = false;
      setNotice('A new OTP has been sent. The previous code no longer works.');
      inputs.current[0]?.focus();
    } catch (err) {
      const e = err as Error & { retryInSeconds?: number };
      setError(e.message || 'Could not resend the OTP');
      if (e.retryInSeconds) setExpiresAt(new Date(Date.now() + e.retryInSeconds * 1000).toISOString());
    } finally {
      setResending(false);
    }
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  return (
    <div className="mt-6 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold tracking-tight text-ink sm:text-xl">
            {title ?? 'Enter verification code'}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {hint ?? 'We sent a 6-digit code to'}{' '}
            <span className="break-all font-bold text-ink-soft">{email}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
        >
          Change email
        </button>
      </div>

      {/* Countdown */}
      <div
        className={`mt-5 rounded-2xl border px-4 py-3 ${
          expired ? 'border-danger/40 bg-danger/5' : 'border-brand-line bg-brand-soft/50'
        }`}
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {expired ? 'Code expired' : 'Expires in'}
            </p>
            <p
              className={`text-2xl font-extrabold tabular-nums ${
                expired ? 'text-danger' : 'text-brand'
              }`}
            >
              {expired ? '00' : `${mm}:${ss}`}
            </p>
          </div>
          <div className="h-2 w-28 overflow-hidden rounded-full bg-white sm:w-40">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                expired ? 'bg-danger' : 'bg-brand'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, (remaining / 60) * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Six boxes */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (expired) void resend();
          else void submit(code);
        }}
        className="mt-5"
      >
        <div className="flex justify-between gap-1.5 sm:gap-2.5" onPaste={onPaste}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputs.current[i] = el;
              }}
              value={d}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={`Digit ${i + 1}`}
              maxLength={6}
              disabled={verifying || success}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              onFocus={(e) => e.target.select()}
              className={`${BOX} ${
                d
                  ? 'border-brand bg-brand-soft/40'
                  : expired
                    ? 'border-line bg-mist text-muted'
                    : 'border-line bg-surface focus:border-brand focus:ring-4 focus:ring-brand/10'
              }`}
            />
          ))}
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-sm font-semibold text-danger"
          >
            {error}
          </p>
        ) : null}
        {notice ? (
          <p
            role="status"
            className="mt-3 rounded-xl border border-brand-line bg-brand-soft/50 px-3 py-2 text-sm font-semibold text-brand"
          >
            {notice}
          </p>
        ) : null}
        {success ? (
          <p
            role="status"
            className="mt-3 rounded-xl border border-success/40 bg-success/10 px-3 py-2 text-sm font-bold text-success"
          >
            Verified — taking you in…
          </p>
        ) : null}

        {devCode ? (
          <div className="mt-3 rounded-xl border border-dashed border-warning/60 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-ink-soft">
            <span className="font-bold">Dev mode:</span> no email provider is configured, so your
            code is <span className="font-extrabold text-ink">{devCode}</span>. Configure{' '}
            <code className="rounded bg-white px-1">SMTP_*</code> or{' '}
            <code className="rounded bg-white px-1">RESEND_API_KEY</code> to deliver real emails.
          </div>
        ) : null}

        <button
          type="submit"
          disabled={!complete || verifying || success || expired}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-extrabold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {verifying ? (
            <>
              <span
                aria-hidden
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
              Verifying…
            </>
          ) : success ? (
            'Verified'
          ) : expired ? (
            'Request a new OTP'
          ) : (
            'Verify & continue'
          )}
        </button>
      </form>

      <div className="mt-4 flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-left">
        <button
          type="button"
          onClick={() => void resend()}
          disabled={resending || (!expired && remaining > 0)}
          className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-bold text-ink-soft transition enabled:hover:border-brand enabled:hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          {resending ? 'Sending…' : expired ? 'Resend OTP' : `Resend OTP in ${mm}:${ss}`}
        </button>
        <p className="text-xs text-muted">The code can only be used once.</p>
      </div>
    </div>
  );
}
