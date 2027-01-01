import type { Metadata } from 'next';
import { SectionHeading } from '@/components/SectionHeading';
import { TicketForm } from '@/components/TicketForm';

export const metadata: Metadata = {
  title: 'Support',
  description: 'Raise a support ticket or reach the NeedSpire team about bookings and accounts.',
};

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const { subject } = await searchParams;
  const initialSubject =
    typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 200) : undefined;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-14">
      <SectionHeading
        eyebrow="Help"
        title="Support"
        description="Raise a ticket or reach us for booking and account issues."
      />
      <div className="mt-8 grid gap-6">
        <TicketForm initialSubject={initialSubject} />
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
          <dl className="space-y-4">
            <div>
              <dt className="text-sm font-bold text-ink">Email</dt>
              <dd className="mt-1 text-sm">
                <a
                  href="mailto:support@needspire.io"
                  className="text-brand transition hover:underline"
                >
                  support@needspire.io
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-bold text-ink">Hours</dt>
              <dd className="mt-1 text-sm text-muted">Mon–Sun, 8 am – 10 pm local time</dd>
            </div>
            <div>
              <dt className="text-sm font-bold text-ink">Ticket portal</dt>
              <dd className="mt-1 text-sm text-muted">
                Signed-in users can open tickets above. Track them in your dashboard.
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </main>
  );
}
