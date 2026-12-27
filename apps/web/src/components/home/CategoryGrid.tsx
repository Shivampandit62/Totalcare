import Link from 'next/link';
import { CategoryCard } from '@/components/CategoryCard';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from '@/components/SectionHeading';
import type { ServiceCategoryItem } from '@/lib/types';

type Category = ServiceCategoryItem & { image: string; description: string };

export function CategoryGrid({ categories }: { categories: Category[] }) {
  const shown = categories.slice(0, 12);

  return (
    <section className="page-container py-14">
      <Reveal>
        <SectionHeading
          eyebrow="Service categories"
          title="What are you looking for?"
          description="Pick a category to see services, pricing and available slots near you."
          action={
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
            >
              View all categories
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          }
        />
      </Reveal>

      {shown.length ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 4) * 60}>
              <CategoryCard
                href={`/services?category=${c.slug}`}
                name={c.name}
                description={c.description}
                image={c.image}
                className="h-full"
              />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
          <p className="text-sm font-semibold text-ink">Categories are being updated</p>
          <p className="mt-1 text-sm text-muted">Check back shortly — services are loading.</p>
        </div>
      )}
    </section>
  );
}
