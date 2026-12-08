import { KelolaMenuScreen } from '@/components/screens';
import { requireProfile } from '@/lib/data/queries';

export const metadata = { title: 'Mengelola Menu · Masakini' };

export default async function KelolaMenuPage() {
  await requireProfile('bos');
  return <KelolaMenuScreen />;
}
