export const TIME_SLOTS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'] as const;

export const POPULAR_SLOT = '10:00';

const DEFAULT_DURATION_MINUTES = 120;

export function effectiveDuration(durationMinutes: number | null | undefined): number {
  return durationMinutes && durationMinutes > 0 ? durationMinutes : DEFAULT_DURATION_MINUTES;
}

export function slotEndLabel(start: string, durationMinutes: number | null | undefined): string {
  const [h, m] = start.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '';
  const total = h * 60 + m + effectiveDuration(durationMinutes);
  const endHours = Math.floor(total / 60) % 24;
  const endMinutes = total % 60;
  return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
}

function toIso(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function todayIso(): string {
  return toIso(new Date());
}

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toIso(d);
}

export function nextWeekendIso(): string {
  const d = new Date();
  const delta = (6 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + delta);
  return toIso(d);
}

export function buildSlotStart(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`);
}

export function buildSlotEnd(date: string, time: string, durationMinutes: number | null | undefined): Date {
  return new Date(buildSlotStart(date, time).getTime() + effectiveDuration(durationMinutes) * 60_000);
}
