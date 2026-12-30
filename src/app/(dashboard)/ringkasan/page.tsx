import { OverviewScreen } from '@/components/screens';
import { requireProfile } from '@/lib/data/queries';

export const metadata = { title: 'Ringkasan · Masakini' };

export default async function RingkasanPage() {
  await requireProfile(['kasir', 'bos']);
  return <OverviewScreen />;
}
