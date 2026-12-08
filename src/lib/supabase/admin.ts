import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl } from './config';

/**
 * Supabase client dengan secret/service role key — melewati RLS.
 * HANYA untuk kode server (Server Actions) setelah otorisasi diperiksa manual.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey) {
    throw new Error('SUPABASE_SECRET_KEY belum diatur di .env.local');
  }
  return createClient(getSupabaseUrl(), secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
