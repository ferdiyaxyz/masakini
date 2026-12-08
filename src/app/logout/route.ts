import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/** Keluar dari sesi Supabase lalu kembali ke halaman login. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();

  const url = request.nextUrl.clone();
  url.pathname = '/login';
  const reason = request.nextUrl.searchParams.get('reason');
  url.search = reason === 'no-profile' ? '?error=no-profile' : '';
  return NextResponse.redirect(url);
}
