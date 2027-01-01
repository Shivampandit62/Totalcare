import Link from 'next/link';

export function BrandLogo({
  compact = false,
  href = '/',
}: {
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link href={href} className="group flex shrink-0 items-center gap-2.5" aria-label="NeedSpire home">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand-line shadow-card transition group-hover:opacity-90">
        <img
          src="/images/needspire-logo.jpg"
          alt="NeedSpire logo"
          className="h-full w-full object-cover"
        />
      </span>
      {!compact ? (
        <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-ink">
          Need<span className="text-brand">Spire</span>
        </span>
      ) : null}
    </Link>
  );
}
