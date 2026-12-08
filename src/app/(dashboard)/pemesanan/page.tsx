import { PendataanPemesananScreen } from '@/components/screens';
import { requireProfile } from '@/lib/data/queries';

export const metadata = { title: 'Pendataan Pemesanan · Masakini' };

export default async function PemesananPage() {
  await requireProfile('kasir');
  return <PendataanPemesananScreen />;
}
