'use client';

import { useState } from 'react';
import { apiPatch, apiPost } from '@/lib/api-client';
import type { AdminAuditLog, AdminIntegration, AdminSetting } from './types';

type Props = {
  integrations: AdminIntegration[];
  settings: AdminSetting[];
  logs: AdminAuditLog[];
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onRefresh: () => void;
};

export function SystemPanels({
  integrations,
  settings,
  logs,
  onSuccess,
  onError,
  onRefresh,
}: Props) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  async function toggleIntegration(integ: AdminIntegration) {
    try {
      const updated = await apiPatch<AdminIntegration>(`/integrations/${integ.id}`, {
        isActive: !integ.isActive,
      });
      onSuccess(`${updated.label} → ${updated.isActive ? 'enabled' : 'disabled'}`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  async function testIntegration(integ: AdminIntegration) {
    try {
      const res = await apiPost<{ ok: boolean; reason?: string }>(
        `/integrations/${integ.id}/test`,
        {},
      );
      onSuccess(`${integ.provider}: ${res.ok ? 'Connected' : res.reason || 'not configured'}`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Test failed');
    }
  }

  async function saveSetting(key: string, rawVal: string) {
    let parsed: unknown = rawVal;
    try {
      parsed = JSON.parse(rawVal);
    } catch {
      parsed = rawVal;
    }
    try {
      await apiPatch(`/admin/settings/${encodeURIComponent(key)}`, { value: parsed });
      setEditingKey(null);
      setNewKey('');
      setNewValue('');
      onSuccess(`Setting "${key}" saved`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save setting');
    }
  }

  const visibleLogs = entityFilter
    ? logs.filter((l) => l.entity.toLowerCase().includes(entityFilter.toLowerCase()))
    : logs;

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-lg font-extrabold text-ink">Integrations</h2>
        <p className="mt-1 text-xs text-muted">
          Enable or test payment, email, SMS, and calendar providers.
        </p>
        <div className="mt-4 space-y-2.5">
          {integrations.map((i) => (
            <div
              key={i.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card"
            >
              <div>
                <p className="text-sm font-bold text-ink">{i.label}</p>
                <p className="text-xs text-muted">
                  {i.provider} · {i.hasCredentials ? 'credentials stored' : 'no credentials'}
                  {i.isActive ? ' · active' : ' · disabled'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => testIntegration(i)}
                  className="rounded-full border border-line px-4 py-1.5 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
                >
                  Test
                </button>
                <button
                  type="button"
                  onClick={() => toggleIntegration(i)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    i.isActive
                      ? 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15'
                      : 'bg-brand text-white hover:bg-brand-dark'
                  }`}
                >
                  {i.isActive ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-extrabold text-ink">Platform Settings</h2>
        <p className="mt-1 text-xs text-muted">
          Manage key-value configuration stored in the database.
        </p>
        <div className="mt-4 space-y-2">
          {settings.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-brand">{s.key}</p>
                {editingKey === s.key ? (
                  <div className="mt-2 flex gap-2">
                    <input
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="w-full max-w-md rounded-xl border border-line bg-surface px-3 py-1.5 text-sm text-ink outline-none focus:border-brand"
                    />
                    <button
                      type="button"
                      onClick={() => saveSetting(s.key, editValue)}
                      className="rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingKey(null)}
                      className="rounded-full border border-line px-3 py-1.5 text-xs font-bold text-muted"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {typeof s.value === 'string' ? s.value : JSON.stringify(s.value)}
                  </p>
                )}
              </div>
              {editingKey !== s.key ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingKey(s.key);
                    setEditValue(
                      typeof s.value === 'string' ? s.value : JSON.stringify(s.value),
                    );
                  }}
                  className="rounded-full border border-line px-4 py-1.5 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
                >
                  Edit
                </button>
              ) : null}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newKey.trim()) void saveSetting(newKey.trim(), newValue);
          }}
          className="mt-4 flex flex-wrap gap-2"
        >
          <input
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="New key (e.g. support.phone)"
            className="w-56 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-brand"
          />
          <input
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="Value"
            className="flex-1 min-w-[180px] rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-brand"
          />
          <button
            type="submit"
            className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
          >
            Add setting
          </button>
        </form>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-ink">Audit Log</h2>
          <input
            type="search"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            placeholder="Filter by entity…"
            className="w-52 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-ink outline-none focus:border-brand"
          />
        </div>
        <div className="mt-3 space-y-2">
          {visibleLogs.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm"
            >
              <div>
                <span className="font-semibold text-brand">{l.action}</span>{' '}
                <span className="text-muted">
                  {l.entity}
                  {l.entityId ? ` · ${l.entityId.slice(0, 8)}` : ''}
                </span>
              </div>
              <div className="text-xs text-muted">
                {l.actor?.name || 'system'} · {new Date(l.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
