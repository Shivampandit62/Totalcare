import Link from 'next/link';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from '@/components/SectionHeading';

const steps = [
  {
    n: '1',
    title: 'Choose Your Service',
    body: 'Browse categories or search for exactly what you need — with clear, upfront pricing on every listing.',
    image: '/images/home-keys.jpg',
    alt: 'House keys ready for a newly serviced home',
  },
  {
    n: '2',
    title: 'Book Your Preferred Time',
    body: 'Pick a date and time slot that works for you, add your address and confirm securely in seconds.',
    image: '/images/booking-pay.jpg',
    alt: 'A customer confirming a booking and paying online',
  },
  {
    n: '3',
    title: 'Relax While We Handle It',
    body: 'Track your booking, chat with support and pay on completion — we take care of the rest.',
    image: '/images/hero-technician.jpg',
    alt: 'A Totalcare professional completing a service at a customer home',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 bg-cloud py-14">
      <div className="page-container">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="How Totalcare works"
            title="Three simple steps"
            description="From choosing a service to sitting back — the whole journey takes minutes, not hours."
          />
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 90}>
              <article className="h-full overflow-hidden rounded-2xl border border-line bg-surface card-hover">
                <div className="relative aspect-[16/10] overflow-hidden bg-mist">
                  <img
                    src={s.image}
                    alt={s.alt}
                    className="h-full w-full object-cover"
                    width={800}
                    height={500}
                    loading="lazy"
                  />
                  <span className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-extrabold text-white shadow-raised">
                    {s.n}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-extrabold text-ink">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/services"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-extrabold text-white shadow-card transition hover:bg-brand-dark"
          >
            Book your first service
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-4 w-4" aria-hidden>
              <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
