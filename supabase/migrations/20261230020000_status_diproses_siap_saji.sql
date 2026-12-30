-- =============================================================================
-- Hapus status 'Menunggu' dan 'Selesai': hanya gunakan 'Diproses' dan 'Siap Saji'
-- =============================================================================

update public.orders
   set status = 'Diproses'
 where status = 'Menunggu';

update public.orders
   set status = 'Siap Saji'
 where status = 'Selesai';

alter table public.orders
  drop constraint if exists orders_status_check;

alter table public.orders
  alter column status set default 'Diproses',
  add constraint orders_status_check check (status in ('Diproses', 'Siap Saji'));

create or replace function public.create_order(
  p_nama_pelanggan    text,
  p_metode_pembayaran text,
  p_items             jsonb,
  p_catatan           text default '-',
  p_tipe              text default 'Dine-in',
  p_nomor_meja        text default '-'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role      text;
  v_nama      text;
  v_order_id  uuid;
  v_item      jsonb;
  v_menu      public.menus%rowtype;
  v_qty       integer;
  v_total     integer := 0;
  v_total_hpp integer := 0;
begin
  select role, nama into v_role, v_nama from public.profiles where id = auth.uid();
  if v_role is null then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  if coalesce(trim(p_nama_pelanggan), '') = '' then
    raise exception 'Nama pelanggan wajib diisi';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Pesanan belum memiliki item';
  end if;

  insert into public.orders (
    nama_pelanggan, nomor_meja, tipe, metode_pembayaran, catatan, status, dibuat_oleh, created_by
  ) values (
    trim(p_nama_pelanggan),
    coalesce(nullif(trim(p_nomor_meja), ''), '-'),
    coalesce(p_tipe, 'Dine-in'),
    p_metode_pembayaran,
    coalesce(nullif(trim(p_catatan), ''), '-'),
    'Diproses',
    v_nama,
    auth.uid()
  )
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'qty')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Jumlah item tidak valid';
    end if;

    select * into v_menu
      from public.menus
     where id = (v_item ->> 'menu_id')::uuid
       for update;
    if not found then
      raise exception 'Menu tidak ditemukan';
    end if;
    if not v_menu.tersedia or v_menu.stok <= 0 then
      raise exception 'Menu "%" sedang habis / tidak tersedia', v_menu.nama;
    end if;
    if v_menu.stok < v_qty then
      raise exception 'Stok menu "%" tidak mencukupi (tersisa % porsi)', v_menu.nama, v_menu.stok;
    end if;

    insert into public.order_items (
      order_id, menu_id, kode, nama, kategori, harga_jual, hpp, qty, catatan_item
    ) values (
      v_order_id, v_menu.id, v_menu.kode, v_menu.nama, v_menu.kategori,
      v_menu.harga_jual, v_menu.hpp, v_qty, nullif(trim(v_item ->> 'catatan_item'), '')
    );

    update public.menus
       set stok = stok - v_qty,
           tersedia = case when stok - v_qty <= 0 then false else tersedia end
     where id = v_menu.id;

    v_total     := v_total + v_menu.harga_jual * v_qty;
    v_total_hpp := v_total_hpp + v_menu.hpp * v_qty;
  end loop;

  update public.orders
     set total_harga = v_total, total_hpp = v_total_hpp
   where id = v_order_id;

  return v_order_id;
end;
$$;

create or replace function public.update_order_status(
  p_order_id uuid,
  p_status   text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := public.get_my_role();
  if v_role not in ('kasir', 'chef', 'bos') then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  if p_status not in ('Diproses', 'Siap Saji') then
    raise exception 'Status pesanan tidak valid';
  end if;

  if v_role = 'chef' then
    if p_status <> 'Siap Saji' then
      raise exception 'Chef hanya dapat mengubah status menjadi Siap Saji' using errcode = '42501';
    end if;

    update public.orders
       set status = p_status
     where id = p_order_id
       and status = 'Diproses';

    if not found then
      raise exception 'Pesanan tidak ditemukan atau tidak sedang berstatus Diproses';
    end if;
    return;
  end if;

  update public.orders
     set status = p_status
   where id = p_order_id;
end;
$$;
