import type { Metadata } from 'next';
import { SectionHeading } from '@/components/SectionHeading';
import { SpaceCard } from '@/components/SpaceCard';
import { getSpaces } from '@/lib/queries';

export const metadata: Metadata = {
  title: 'Spaces',
  description: 'Discover bookable venues, studios, offices and banquet halls.',
};

export default async function SpacesPage() {
  const { data, live } = await getSpaces();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-14">
      <SectionHeading
        eyebrow="Discover"
        title="Spaces"
        description={
          live
            ? 'Verified venues, studios and workspaces available to book.'
            : 'Sample spaces — live venues are temporarily unavailable.'
        }
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((s) => (
          <SpaceCard key={s.id} space={s} />
        ))}
      </div>
      {data.items.length === 0 ? <p className="text-muted">No spaces listed yet.</p> : null}
    </main>
  );
}
