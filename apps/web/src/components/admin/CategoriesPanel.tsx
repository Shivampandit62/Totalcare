'use client';

import { useState } from 'react';
import { apiPatch } from '@/lib/api-client';
import { pluralize } from '@/lib/format';
import type { ServiceCategory } from './types';

type Props = {
  categories: ServiceCategory[];
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onRefresh: () => void;
};

export function CategoriesPanel({ categories, onSuccess, onError, onRefresh }: Props) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const q = search.trim().toLowerCase();
  const visible = q
    ? categories.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.children?.some((sub) => sub.name.toLowerCase().includes(q)),
      )
    : categories;

  const totalSubs = categories.reduce((sum, c) => sum + (c.children?.length ?? 0), 0);
  const activeMains = categories.filter((c) => c.isActive).length;

  async function toggleCategory(cat: ServiceCategory, labelPrefix: string) {
    setBusyId(cat.id);
    try {
      await apiPatch(`/services/categories/${cat.id}`, { isActive: !cat.isActive });
      onSuccess(
        `${labelPrefix} "${cat.name}" → ${!cat.isActive ? 'Visible on site' : 'Hidden from site'}`,
      );
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update category');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search main categories or subcategories (e.g. Electrical)…"
          className="w-full max-w-md rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand"
        />
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
          <span className="rounded-full border border-line bg-surface px-3 py-1.5">
            {activeMains}/{categories.length} Main Active
          </span>
          <span className="rounded-full border border-line bg-surface px-3 py-1.5">
            {totalSubs} Subcategories
          </span>
        </div>
      </div>

      <p className="text-xs text-muted">
        Hide any Main Category or Subcategory here — hidden items and their services are
        immediately hidden from customers on Categories, Services, and Search.
      </p>

      <div className="space-y-3">
        {visible.map((cat) => {
          const isOpen = q ? true : !!expanded[cat.id];
          const subs = cat.children || [];
          const subServices = subs.reduce((s, ch) => s + (ch._count?.services ?? 0), 0);

          return (
            <div
              key={cat.id}
              className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-mist text-xs font-extrabold text-ink-soft">
                    {isOpen ? '−' : '+'}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold text-ink">{cat.name}</p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          cat.isActive
                            ? 'border border-success/30 bg-success/10 text-success'
                            : 'border border-danger/30 bg-danger/10 text-danger'
                        }`}
                      >
                        {cat.isActive ? 'Visible' : 'Hidden'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {pluralize(subs.length, 'subcategory')} ·{' '}
                      {pluralize(subServices + (cat._count?.services ?? 0), 'service')}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={busyId === cat.id}
                  onClick={() => toggleCategory(cat, 'Category')}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                    cat.isActive
                      ? 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15'
                      : 'bg-brand text-white hover:bg-brand-dark'
                  }`}
                >
                  {cat.isActive ? 'Hide Category' : 'Show Category'}
                </button>
              </div>

              {isOpen && subs.length > 0 ? (
                <div className="border-t border-line bg-mist/60 px-4 py-3">
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {subs.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink">{sub.name}</p>
                          <p className="text-[11px] text-muted">
                            {pluralize(sub._count?.services ?? 0, 'service')} ·{' '}
                            {sub.isActive ? 'Visible' : 'Hidden'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === sub.id}
                          onClick={() => toggleCategory(sub, 'Subcategory')}
                          className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition disabled:opacity-50 ${
                            sub.isActive
                              ? 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15'
                              : 'bg-brand text-white hover:bg-brand-dark'
                          }`}
                        >
                          {sub.isActive ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
