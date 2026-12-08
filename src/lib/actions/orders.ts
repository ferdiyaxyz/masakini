'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentProfile } from '@/lib/data/queries';
import { ORDER_SELECT, isUuid, mapOrder, type OrderRow } from '@/lib/data/mappers';
import type { Order, OrderStatus } from '@/types/masakini';

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const VALID_STATUSES: readonly OrderStatus[] = ['Menunggu', 'Diproses', 'Siap Saji', 'Selesai'];

// Memperbarui kolom status saja agar Kasir tetap tidak dapat mengubah harga, item, atau menghapus pesanan.
export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<ActionResult<Order>> {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== 'kasir' && profile.role !== 'bos')) {
    return { ok: false, error: 'Akses ditolak' };
  }
  if (!isUuid(orderId)) {
    return { ok: false, error: 'ID pesanan tidak valid' };
  }
  if (!VALID_STATUSES.includes(status)) {
    return { ok: false, error: 'Status pesanan tidak valid' };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select(ORDER_SELECT)
    .single<OrderRow>();

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Pesanan tidak ditemukan' };
  }

  revalidatePath('/daftar-pesanan');
  revalidatePath('/ringkasan');
  return { ok: true, data: mapOrder(data) };
}
