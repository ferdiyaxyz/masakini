'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { usernameToEmail } from '@/lib/supabase/config';
import { getCurrentProfile } from '@/lib/data/queries';
import { mapProfile, type ProfileRow } from '@/lib/data/mappers';
import type { NewAccountInput, UserAccount } from '@/types/masakini';

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;
const MIN_PASSWORD = 6;

async function assertBos(): Promise<UserAccount | null> {
  const profile = await getCurrentProfile();
  return profile?.role === 'bos' ? profile : null;
}

/** Bos mendaftarkan akun Kasir/Chef/Bos baru (Supabase Auth + profiles). */
export async function createAccount(input: NewAccountInput): Promise<ActionResult<UserAccount>> {
  if (!(await assertBos())) {
    return { ok: false, error: 'Hanya Bos yang dapat mendaftarkan akun' };
  }

  const username = input.username?.trim().toLowerCase() ?? '';
  const nama = input.nama?.trim() ?? '';
  const role = input.role;
  const defaultJabatan = role === 'bos' ? 'Bos' : role === 'chef' ? 'Chef' : 'Kasir';
  const jabatan = input.jabatan?.trim() || defaultJabatan;

  if (!nama || !username || !input.password) {
    return { ok: false, error: 'Lengkapi nama lengkap, username, dan password terlebih dahulu' };
  }
  if (!USERNAME_RE.test(username)) {
    return {
      ok: false,
      error: 'Username 3–32 karakter, hanya huruf kecil, angka, titik, garis bawah, atau strip',
    };
  }
  if (input.password.length < MIN_PASSWORD) {
    return { ok: false, error: `Password minimal ${MIN_PASSWORD} karakter` };
  }
  if (role !== 'kasir' && role !== 'chef' && role !== 'bos') {
    return { ok: false, error: 'Peran akses tidak valid' };
  }

  const admin = createAdminClient();

  const { data: existing } = await admin
    .from('profiles')
    .select('id')
    .eq('username', username)
    .maybeSingle();
  if (existing) {
    return { ok: false, error: `Username "${username}" sudah terdaftar, gunakan username lain` };
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: usernameToEmail(username),
    password: input.password,
    email_confirm: true,
    // app_metadata hanya bisa diisi service role -> dipakai trigger handle_new_user
    app_metadata: { username, nama, role, jabatan },
    user_metadata: { nama },
  });
  if (createError || !created.user) {
    return { ok: false, error: createError?.message ?? 'Gagal membuat akun' };
  }

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .upsert({ id: created.user.id, username, nama, role, jabatan })
    .select('*')
    .single<ProfileRow>();
  if (profileError || !profile) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: profileError?.message ?? 'Gagal menyimpan profil akun' };
  }

  revalidatePath('/pendaftaran-akun');
  return { ok: true, data: mapProfile(profile) };
}

/** Bos menghapus akun (tidak bisa menghapus akunnya sendiri). */
export async function deleteAccount(id: string): Promise<ActionResult> {
  const me = await assertBos();
  if (!me) {
    return { ok: false, error: 'Hanya Bos yang dapat menghapus akun' };
  }
  if (me.id === id) {
    return { ok: false, error: 'Tidak dapat menghapus akun yang sedang aktif' };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/pendaftaran-akun');
  return { ok: true, data: undefined };
}
