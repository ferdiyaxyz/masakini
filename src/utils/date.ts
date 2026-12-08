const TIME_ZONE = 'Asia/Jakarta';

/** Tanggal hari ini (YYYY-MM-DD) dalam zona waktu Asia/Jakarta. */
export function todayISO(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date);
}

/** Geser tanggal ISO (YYYY-MM-DD) sebanyak n hari. */
export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** Awal & akhir bulan dari tanggal ISO. */
export function monthRangeISO(iso: string): { from: string; to: string } {
  const [y, m] = iso.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

/** Contoh: "Selasa, 8 Des 2026" */
export function formatLongDateIndo(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
