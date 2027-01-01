'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { apiGet } from '@/lib/api-client';
import { formatDuration, money } from '@/lib/format';
import { cn } from '@/lib/cn';

type SuggestedService = {
  id: string;
  title: string;
  slug: string;
  basePrice: string | number;
  priceUnit: string;
  durationMinutes: number | null;
};

type ChatMessage = {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  services?: SuggestedService[];
  links?: { label: string; href: string }[];
};

const QUICK_PROMPTS = [
  'How to book?',
  'Check prices',
  'My bookings',
  'Contact support',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  text: 'Hi! I am the NeedSpire Assistant. Ask me about any service, price, booking, or support — e.g. "AC repair", "cleaning", or "how to book".',
  links: [
    { label: 'All Categories', href: '/categories' },
    { label: 'Browse Services', href: '/services' },
  ],
};

export function ChatBot() {
  const pathname = usePathname() || '/';
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  // Hide only on auth screens and dedicated workspaces — never based on user role,
  // so home/other pages keep their normal look for every logged-in user.
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/provider') ||
    pathname.startsWith('/dashboard')
  ) {
    return null;
  }

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || busy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);

    const lower = text.toLowerCase();
    let reply: ChatMessage | null = null;

    if (/^(hi|hello|hey|namaste|hii)\b/.test(lower)) {
      reply = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: 'Hello! Tell me what service you need (for example: electrician, cleaning, salon, AC repair) and I will find the best options and prices for you.',
      };
    } else if (/how to book|book kaise|booking process/.test(lower)) {
      reply = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: 'Booking is super simple: pick any service → view nearby verified professionals within your area → check their ratings & reviews → click Book, pick Date/Time/Address, and confirm!',
        links: [{ label: 'Browse Services', href: '/services' }],
      };
    } else if (/support|help|contact|complaint|issue|email/.test(lower)) {
      reply = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: 'You can reach our support team anytime at support@needspire.io or +91 98765 43210 (Mon–Sun, 8 am – 10 pm).',
        links: user
          ? [{ label: 'Open Support Center', href: '/support' }]
          : [{ label: 'Log in for Support', href: '/login?next=/support' }],
      };
    } else if (/my booking|order status|track/.test(lower)) {
      reply = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: user
          ? 'You can view all your bookings and their live status in My Bookings.'
          : 'Please log in first to view your bookings and order status.',
        links: user
          ? [{ label: 'Go to My Bookings', href: '/dashboard?tab=bookings' }]
          : [{ label: 'Log in', href: '/login?next=/dashboard?tab=bookings' }],
      };
    } else if (/price|cost|rate|charge|cheap|kitna/.test(lower) && text.split(/\s+/).length <= 3) {
      reply = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: 'Our services start at normal, transparent rates — quick fixes from ₹99, cleaning from ₹399, AC servicing at ₹499. Type any service name to see its exact price!',
        links: [{ label: 'Explore Services', href: '/services' }],
      };
    } else if (/cancel|refund/.test(lower)) {
      reply = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: 'You can cancel bookings from your My Bookings page. Check our cancellation policy for full details.',
        links: [{ label: 'Cancellation Policy', href: '/legal/cancellation' }],
      };
    }

    if (!reply) {
      try {
        const res = await apiGet<{ items: SuggestedService[] }>(
          `/services?search=${encodeURIComponent(text)}&limit=4`,
        );
        const found = res.items || [];
        if (found.length > 0) {
          reply = {
            id: `b-${Date.now()}`,
            sender: 'bot',
            text: `Here are the top matches for "${text}":`,
            services: found,
          };
        } else {
          reply = {
            id: `b-${Date.now()}`,
            sender: 'bot',
            text: `I couldn't find an exact match for "${text}". Try a shorter keyword like "AC", "cleaning", "plumbing", or browse our available categories.`,
            links: [
              { label: 'All Categories', href: '/categories' },
              { label: 'Search Page', href: `/search?q=${encodeURIComponent(text)}` },
            ],
          };
        }
      } catch {
        reply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: 'Sorry, search is temporarily unavailable. You can browse all services directly below.',
          links: [{ label: 'Browse Services', href: '/services' }],
        };
      }
    }

    setMessages((prev) => [...prev, reply as ChatMessage]);
    setBusy(false);
  }

  const isServiceDetail = pathname.startsWith('/services/') && pathname.length > '/services/'.length;

  return (
    <div
      className={cn(
        'fixed right-3.5 z-[60] sm:right-6 lg:bottom-5',
        isServiceDetail
          ? 'bottom-[calc(9.75rem+env(safe-area-inset-bottom,0px))]'
          : 'bottom-[calc(5.15rem+env(safe-area-inset-bottom,0px))]',
      )}
    >
      {open ? (
        <div
          role="dialog"
          aria-label="NeedSpire Assistant"
          className="mb-3 flex h-[min(68dvh,28rem)] w-[calc(100vw-1.75rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-float animate-pop-in lg:h-[28rem] lg:w-[calc(100vw-2rem)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-brand px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-extrabold">
                NS
              </span>
              <div>
                <p className="text-sm font-extrabold leading-tight">NeedSpire Assistant</p>
                <p className="text-[11px] text-white/80">Instant service help</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/85 transition hover:bg-white/20 hover:text-white"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-mist p-3.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  'flex flex-col',
                  m.sender === 'user' ? 'items-end' : 'items-start',
                )}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed',
                    m.sender === 'user'
                      ? 'rounded-br-sm bg-brand text-white'
                      : 'rounded-bl-sm border border-line bg-surface text-ink',
                  )}
                >
                  <p>{m.text}</p>

                  {m.services && m.services.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {m.services.map((s) => (
                        <Link
                          key={s.id}
                          href={`/services/${s.slug}`}
                          onClick={() => setOpen(false)}
                          className="block rounded-xl border border-line bg-mist px-3 py-2 transition hover:border-brand"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-bold text-ink">{s.title}</span>
                            <span className="shrink-0 font-extrabold text-brand">
                              {money(Number(s.basePrice))}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-muted">
                            {formatDuration(s.durationMinutes)} · Tap to view providers &amp; book
                          </p>
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {m.links && m.links.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.links.map((l) => (
                        <Link
                          key={l.href}
                          href={l.href}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-brand-line bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand hover:bg-brand hover:text-white transition"
                        >
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {busy ? (
              <div className="text-[11px] font-semibold text-muted">Searching…</div>
            ) : null}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div className="flex flex-wrap gap-1.5 border-t border-line-soft bg-surface px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                className="shrink-0 rounded-full border border-line bg-mist px-2.5 py-1 text-[11px] font-semibold text-ink-soft transition hover:border-brand hover:text-brand"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-line bg-surface p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask or search a service…"
              className="flex-1 rounded-full border border-line bg-mist px-3.5 py-2.5 text-base text-ink placeholder:text-muted outline-none focus:border-brand sm:py-2 sm:text-xs"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-dark disabled:opacity-40 active:scale-95 sm:h-8 sm:w-8"
              aria-label="Send message"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </div>
      ) : null}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close NeedSpire Assistant' : 'Open NeedSpire Assistant'}
        className="ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white shadow-float transition active:scale-95 hover:scale-105 hover:bg-brand-dark lg:h-12 lg:w-12"
      >
        {open ? (
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-5 w-5">
            <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-6 w-6">
            <path
              d="M21 12a8 8 0 01-8 8H7l-4 3v-5a8 8 0 1118-6z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
            <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
            <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
          </svg>
        )}
      </button>
    </div>
  );
}
