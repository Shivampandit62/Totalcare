import { Reveal } from '@/components/Reveal';

const steps = [
  {
    number: '1',
    title: 'Pick a service',
    body: 'Browse active categories and choose the exact service you need with transparent starting prices.',
  },
  {
    number: '2',
    title: 'Compare nearby pros',
    body: 'See verified professionals within your area, complete with distance, ratings and real feedback.',
  },
  {
    number: '3',
    title: 'Book your slot',
    body: 'Select your preferred date, time and address — your order goes straight to the pro you chose.',
  },
  {
    number: '4',
    title: 'Get it done right',
    body: 'Your verified expert arrives on time, finishes the job cleanly, and you can rate the experience.',
  },
];

export function HowItWorks() {
  return (
    <section className="w-full bg-brand py-16 text-white sm:py-20">
      <div className="page-container">
        <Reveal>
          <h2 className="text-3xl font-extrabold uppercase tracking-wider text-white sm:text-4xl">
            How it works
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {steps.map((step, i) => (
            <Reveal key={step.number} delay={i * 70}>
              <div className="border-t-2 border-white/85 pt-5">
                <p className="text-5xl font-extrabold leading-none tracking-tight text-white sm:text-6xl">
                  {step.number}
                </p>
                <h3 className="mt-5 text-lg font-extrabold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/80">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
