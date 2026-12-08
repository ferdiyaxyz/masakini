import { MenuCategory } from '../types/masakini';

export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
  return isNegative ? `-${formatted}` : formatted;
}

export function formatDateIndo(isoDate: string): string {
  if (!isoDate) return '-';
  const [year, month, day] = isoDate.split('-').map(Number);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  if (!year || !month || !day) return isoDate;
  return `${day} ${months[month - 1]} ${year}`;
}

export function generateOrderCode(index: number): string {
  const num = String(index + 1).padStart(3, '0');
  return `MSK-${num}`;
}

/**
 * Kode menu berikutnya berdasarkan nomor terbesar yang sudah dipakai
 * (aman meskipun ada menu yang pernah dihapus).
 */
export function generateMenuCode(kategori: MenuCategory, existingCodes: string[]): string {
  const prefix = kategori === 'Makanan' ? 'MKN' : 'MNM';
  const maxNumber = existingCodes
    .filter((code) => code.startsWith(`${prefix}-`))
    .map((code) => Number(code.slice(prefix.length + 1)) || 0)
    .reduce((max, n) => Math.max(max, n), 0);
  return `${prefix}-${String(maxNumber + 1).padStart(2, '0')}`;
}
