'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

const SLIDES = [
  {
    src: '/images/categories/utilities-energy-services.jpg',
    label: 'Solar & Utilities',
    caption: 'Certified experts for energy, solar & water systems.',
  },
  {
    src: '/images/categories/construction-renovation.jpg',
    label: 'Home Renovation',
    caption: 'Modern interiors, tiling & trusted renovation crews.',
  },
  {
    src: '/images/categories/gardening-landscaping.jpg',
    label: 'Gardening & Outdoor',
    caption: 'Lush lawns, terrace gardens & seasonal care.',
  },
  {
    src: '/images/categories/laundry-tailoring-textile-care.jpg',
    label: 'Laundry & Tailoring',
    caption: 'Fresh pressed laundry, dry cleaning & alterations.',
  },
  {
    src: '/images/categories/fitness-sports.jpg',
    label: 'Fitness & Wellness',
    caption: 'Personal trainers, yoga & coaching at your pace.',
  },
];

export function AuthVisualPanel() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  const current = SLIDES[index];

  return (
    <div className="relative hidden h-full w-full overflow-hidden bg-dark-panel lg:flex lg:flex-col lg:justify-between">
      {/* Cross-fading Ken Burns real color photography reel */}
      {SLIDES.map((slide, i) => {
        const active = i === index;
        return (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.label}
            className={cn(
              'absolute inset-0 h-full w-full object-cover transition-opacity duration-1000',
              active ? 'opacity-100' : 'opacity-0',
            )}
            style={active ? { animation: 'ken-burns 5s ease-out forwards' } : undefined}
          />
        );
      })}

      {/* Editorial burgundy-tinted gradient overlay */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-[#16080b]/95 via-[#220b10]/45 to-black/25"
      />

      {/* Top badge only (no duplicate logo since header already has NeedSpire) */}
      <div className="relative z-10 flex items-center justify-end p-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-[#b7d5b0]" />
          Verified Network · 45 Categories
        </span>
      </div>

      {/* Bottom Storytelling & Stats */}
      <div className="relative z-10 px-10 pb-10 pt-4">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.28em] text-[#b7d5b0]">
          {current.label}
        </p>
        <h2 className="mt-2 max-w-lg text-3xl font-extrabold leading-tight tracking-tight text-white">
          {current.caption}
        </h2>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-white/80">
          Compare nearby professionals, read real customer feedback, and book directly with
          transparent pricing.
        </p>

        {/* Stats Row */}
        <div className="mt-6 grid max-w-md grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/15 bg-black/35 px-3.5 py-2.5 backdrop-blur-md">
            <p className="text-lg font-extrabold text-white">45+</p>
            <p className="text-[11px] text-white/75">Categories</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-black/35 px-3.5 py-2.5 backdrop-blur-md">
            <p className="text-lg font-extrabold text-white">540</p>
            <p className="text-[11px] text-white/75">Services</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-black/35 px-3.5 py-2.5 backdrop-blur-md">
            <p className="text-lg font-extrabold text-white">4.8 ★</p>
            <p className="text-[11px] text-white/75">Avg rating</p>
          </div>
        </div>

        {/* Slide Progress Indicators */}
        <div className="mt-6 flex gap-2">
          {SLIDES.map((s, i) => (
            <button
              key={s.src}
              type="button"
              aria-label={`Show ${s.label}`}
              onClick={() => setIndex(i)}
              className={cn(
                'h-1.5 rounded-full transition-all duration-300',
                i === index ? 'w-10 bg-[#b7d5b0]' : 'w-4 bg-white/30 hover:bg-white/55',
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
