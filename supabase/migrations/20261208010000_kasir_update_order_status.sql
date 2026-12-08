-- Membuka pembaruan kolom status pesanan untuk peran Kasir maupun Bos
-- tanpa mengizinkan Kasir mengubah harga, item, atau menghapus pesanan.

create or replace function public.update_order_status(
  p_order_id uuid,
  p_status   text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.get_my_role() not in ('kasir', 'bos') then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  if p_status not in ('Menunggu', 'Diproses', 'Siap Saji', 'Selesai') then
    raise exception 'Status pesanan tidak valid';
  end if;

  update public.orders
     set status = p_status
   where id = p_order_id;
end;
$$;

revoke all on function public.update_order_status(uuid, text) from public, anon;
grant execute on function public.update_order_status(uuid, text) to authenticated;
