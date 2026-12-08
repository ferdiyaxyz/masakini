import { RiwayatPemesananScreen } from '@/components/screens';
import { requireProfile } from '@/lib/data/queries';

export const metadata = { title: 'Riwayat Pemesanan · Masakini' };

export default async function RiwayatPesananPage() {
  await requireProfile('kasir');
  return <RiwayatPemesananScreen />;
}
