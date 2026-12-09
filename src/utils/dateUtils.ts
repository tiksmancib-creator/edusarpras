/**
 * Utilitas format & manipulasi tanggal lokal (Bahasa Indonesia).
 */

export function toLocalDateTimeInputValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function fromLocalDateTimeInputValue(value: string): string {
  if (!value) {
    return new Date().toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export function formatDateTimeID(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDateID(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeDeadline(isoString: string, nowMs: number = Date.now()): string {
  const targetMs = new Date(isoString).getTime();
  if (Number.isNaN(targetMs)) return 'Tenggat tidak valid';

  const diffMs = targetMs - nowMs;
  const absMinutes = Math.round(Math.abs(diffMs) / 60000);

  if (absMinutes < 60) {
    return diffMs < 0 ? `Terlambat ${absMinutes} mnt` : `${absMinutes} mnt lagi`;
  }

  const absHours = Math.round(absMinutes / 60);
  if (absHours < 24) {
    return diffMs < 0 ? `Terlambat ${absHours} jam` : `${absHours} jam lagi`;
  }

  const absDays = Math.round(absHours / 24);
  return diffMs < 0 ? `Terlambat ${absDays} hari` : `${absDays} hari lagi`;
}

export function shiftIsoByDays(isoString: string, days: number): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + days);
    return fallback.toISOString();
  }
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

export function getTodayLocalDateString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function hoursFromNowIso(hours: number): string {
  return new Date(Date.now() + hours * 3600000).toISOString();
}

export function daysFromNowAtHourIso(days: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}
