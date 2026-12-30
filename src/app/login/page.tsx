import { redirect } from 'next/navigation';
import { LoginView } from '@/components/LoginView';
import { getCurrentProfile } from '@/lib/data/queries';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const metadata = { title: 'Masuk · Masakini' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const configured = isSupabaseConfigured();
  if (configured) {
    const profile = await getCurrentProfile();
    if (profile) redirect(profile.role === 'chef' ? '/daftar-pesanan' : '/ringkasan');
  }

  const { error } = await searchParams;
  const initialError = !configured || error === 'env-missing'
    ? 'Supabase belum dikonfigurasi. Salin .env.example menjadi .env.local lalu isi kredensial Supabase Anda.'
    : error === 'no-profile'
      ? 'Akun ini belum memiliki profil Kasir/Bos. Hubungi Bos untuk didaftarkan.'
      : undefined;

  return <LoginView initialError={initialError} />;
}
