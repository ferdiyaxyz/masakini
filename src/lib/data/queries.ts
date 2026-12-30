import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { UserAccount, UserRole } from '@/types/masakini';
import {
  ORDER_SELECT,
  mapExpense,
  mapMenu,
  mapOrder,
  mapProfile,
  type ExpenseRow,
  type MenuRow,
  type OrderRow,
  type ProfileRow,
} from './mappers';

/** Profil pengguna yang sedang login (di-cache per request). */
export const getCurrentProfile = cache(async (): Promise<UserAccount | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>();

  return data ? mapProfile(data) : null;
});

/** Wajib login & memiliki profil; opsional batasi role tertentu. */
export async function requireProfile(role?: UserRole | UserRole[]): Promise<UserAccount> {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/logout?reason=no-profile');
  if (role) {
    const allowed = Array.isArray(role) ? role : [role];
    if (!allowed.includes(profile.role)) {
      redirect(profile.role === 'chef' ? '/daftar-pesanan' : '/ringkasan');
    }
  }
  return profile;
}

/** Data awal dashboard, diambil di server lalu diteruskan ke client provider. */
export async function getDashboardData(profile: UserAccount) {
  const supabase = await createClient();
  const isBos = profile.role === 'bos';

  const [menusRes, ordersRes, expensesRes, usersRes] = await Promise.all([
    supabase.from('menus').select('*').order('kode'),
    supabase.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false }),
    isBos
      ? supabase.from('expenses').select('*').order('tanggal', { ascending: false }).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] as ExpenseRow[], error: null }),
    isBos
      ? supabase.from('profiles').select('*').order('created_at')
      : Promise.resolve({ data: [] as ProfileRow[], error: null }),
  ]);

  const firstError = menusRes.error ?? ordersRes.error ?? expensesRes.error ?? usersRes.error;
  if (firstError) {
    throw new Error(`Gagal memuat data dari Supabase: ${firstError.message}`);
  }

  return {
    menus: ((menusRes.data ?? []) as MenuRow[]).map(mapMenu),
    orders: ((ordersRes.data ?? []) as OrderRow[]).map(mapOrder),
    expenses: ((expensesRes.data ?? []) as ExpenseRow[]).map(mapExpense),
    users: isBos ? ((usersRes.data ?? []) as ProfileRow[]).map(mapProfile) : [profile],
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
