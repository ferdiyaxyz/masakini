'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentProfile } from '@/lib/data/queries';
import { ORDER_SELECT, isUuid, mapOrder, type OrderRow } from '@/lib/data/mappers';
import type { Order, OrderStatus } from '@/types/masakini';

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const VALID_STATUSES: readonly OrderStatus[] = ['Diproses', 'Siap Saji'];

// Memperbarui kolom status saja agar Kasir tetap tidak dapat mengubah harga, item, atau menghapus pesanan.
export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<ActionResult<Order>> {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== 'kasir' && profile.role !== 'chef' && profile.role !== 'bos')) {
    return { ok: false, error: 'Akses ditolak' };
  }
  if (!isUuid(orderId)) {
    return { ok: false, error: 'ID pesanan tidak valid' };
  }
  if (!VALID_STATUSES.includes(status)) {
    return { ok: false, error: 'Status pesanan tidak valid' };
  }
  if (profile.role === 'chef' && status !== 'Siap Saji') {
    return { ok: false, error: 'Chef hanya dapat mengubah pesanan menjadi Siap Saji' };
  }

  const admin = createAdminClient();
  let query = admin.from('orders').update({ status }).eq('id', orderId);
  if (profile.role === 'chef') {
    query = query.eq('status', 'Diproses');
  }

  const { data, error } = await query.select(ORDER_SELECT).maybeSingle<OrderRow>();

  if (error) {
    return { ok: false, error: error.message };
  }
  if (!data) {
    return {
      ok: false,
      error:
        profile.role === 'chef'
          ? 'Pesanan tidak ditemukan atau tidak sedang berstatus Diproses'
          : 'Pesanan tidak ditemukan',
    };
  }

  revalidatePath('/daftar-pesanan');
  revalidatePath('/ringkasan');
  return { ok: true, data: mapOrder(data) };
}
