'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

export function CopyButton({
  code,
  className,
  label = 'Copy code',
}: {
  code: string;
  className?: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (!ok) return;
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? `${code} copied` : `Copy code ${code}`}
      className={cn(
        'inline-flex min-h-[40px] items-center rounded-lg px-3 py-2 text-xs font-bold transition active:scale-95 lg:min-h-0 lg:px-2 lg:py-1',
        copied ? 'text-success' : 'text-brand hover:bg-brand/10',
        className,
      )}
    >
      {copied ? 'Copied!' : label}
    </button>
  );
}
