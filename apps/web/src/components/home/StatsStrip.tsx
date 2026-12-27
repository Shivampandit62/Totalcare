import { Reveal } from '@/components/Reveal';

const stats = [
  { value: '50k+', label: 'Happy customers' },
  { value: '4.8', label: 'Average rating' },
  { value: '120+', label: 'Verified professionals' },
  { value: '12', label: 'Service categories' },
];

export function StatsStrip() {
  return (
    <section className="relative overflow-hidden bg-ink">
      <img
        src="/images/pro-team.jpg"
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
        width={1440}
        height={400}
        loading="lazy"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-ink via-ink/90 to-ink/60" />

      <div className="page-container relative py-10">
        <Reveal>
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="text-center lg:text-left">
                <p className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{s.value}</p>
                <p className="mt-1 text-sm font-semibold text-white/70">{s.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
