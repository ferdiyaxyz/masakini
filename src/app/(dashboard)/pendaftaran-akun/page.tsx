import { PendaftaranAkunScreen } from '@/components/screens';
import { requireProfile } from '@/lib/data/queries';

export const metadata = { title: 'Pendaftaran Akun · Masakini' };

export default async function PendaftaranAkunPage() {
  await requireProfile('bos');
  return <PendaftaranAkunScreen />;
}
