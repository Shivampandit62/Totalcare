import Link from 'next/link';
import { cn } from '@/lib/cn';

type Props = {
  href: string;
  name: string;
  description: string;
  image: string;
  className?: string;
  priority?: boolean;
};

export function CategoryCard({ href, name, description, image, className }: Props) {
  return (
    <Link
      href={href}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface card-hover',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-cloud">
        <img
          src={image}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/0 to-transparent" />
        <h3 className="absolute bottom-3 left-4 right-4 text-base font-extrabold text-white drop-shadow-sm">
          {name}
        </h3>
      </div>
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <p className="line-clamp-2 text-xs leading-snug text-muted">{description}</p>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-3.5 w-3.5">
            <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </Link>
  );
}
