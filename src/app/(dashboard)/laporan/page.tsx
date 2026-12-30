import { LaporanScreen } from '@/components/screens';
import { requireProfile } from '@/lib/data/queries';

export const metadata = { title: 'Laporan · Masakini' };

export default async function LaporanPage() {
  await requireProfile(['kasir', 'bos']);
  return <LaporanScreen />;
}
