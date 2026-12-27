import { cn } from '@/lib/cn';

type StarProps = { filled?: boolean; half?: boolean; className?: string };

function Star({ filled = true, className }: StarProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden
      className={cn('h-4 w-4', className)}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.5}
    >
      <path d="M10 1.6l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.2l-4.94 2.6.94-5.5-4-3.9 5.53-.8L10 1.6z" />
    </svg>
  );
}

export function StarRating({
  rating = 0,
  count,
  size = 'sm',
  className,
}: {
  rating?: number;
  count?: number;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const rounded = Math.round(rating);
  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      aria-label={`${rating.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ''}`}
    >
      <span className="flex text-amber-400">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            filled={i <= rounded}
            className={size === 'md' ? 'h-5 w-5' : 'h-3.5 w-3.5'}
          />
        ))}
      </span>
      <span className={cn('font-bold text-ink', size === 'md' ? 'text-sm' : 'text-xs')}>
        {rating > 0 ? rating.toFixed(1) : 'New'}
      </span>
      {typeof count === 'number' ? (
        <span className={cn('text-muted', size === 'md' ? 'text-sm' : 'text-xs')}>
          ({count})
        </span>
      ) : null}
    </span>
  );
}
