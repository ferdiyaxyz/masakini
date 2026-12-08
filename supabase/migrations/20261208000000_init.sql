-- =============================================================================
-- Masakini — Skema database Supabase
-- Jalankan sekali di Supabase Dashboard -> SQL Editor (atau `supabase db push`).
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. PROFIL PENGGUNA (terhubung ke auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique check (username ~ '^[a-z0-9._-]{3,32}$'),
  nama        text not null,
  role        text not null check (role in ('kasir', 'bos')),
  jabatan     text not null default '',
  created_at  timestamptz not null default now()
);

-- Role pengguna yang sedang login (dipakai oleh RLS policy).
-- SECURITY DEFINER agar tidak terkena rekursi RLS saat membaca tabel profiles.
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profil dibuat otomatis saat akun Auth dibuat oleh server (service role).
-- Role diambil dari app_metadata yang HANYA bisa diisi lewat service role,
-- sehingga pendaftaran publik tidak bisa mengangkat dirinya menjadi "bos".
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_app_meta_data ->> 'role' in ('kasir', 'bos') then
    insert into public.profiles (id, username, nama, role, jabatan)
    values (
      new.id,
      lower(new.raw_app_meta_data ->> 'username'),
      coalesce(new.raw_app_meta_data ->> 'nama', new.raw_app_meta_data ->> 'username'),
      new.raw_app_meta_data ->> 'role',
      coalesce(new.raw_app_meta_data ->> 'jabatan', '')
    )
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of raw_app_meta_data on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. MENU
-- -----------------------------------------------------------------------------
create table if not exists public.menus (
  id          uuid primary key default gen_random_uuid(),
  kode        text not null unique,
  nama        text not null,
  kategori    text not null check (kategori in ('Makanan', 'Minuman')),
  harga_jual  integer not null check (harga_jual >= 0),
  hpp         integer not null default 0 check (hpp >= 0),
  deskripsi   text not null default '',
  tersedia    boolean not null default true,
  foto        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. PESANAN & ITEM PESANAN
-- -----------------------------------------------------------------------------
create sequence if not exists public.order_code_seq;

create table if not exists public.orders (
  id                 uuid primary key default gen_random_uuid(),
  kode_pesanan       text not null unique
                     default ('MSK-' || lpad(nextval('public.order_code_seq')::text, 3, '0')),
  tanggal            date not null default ((now() at time zone 'Asia/Jakarta')::date),
  waktu              time not null default ((now() at time zone 'Asia/Jakarta')::time),
  nama_pelanggan     text not null,
  nomor_meja         text not null default '-',
  tipe               text not null default 'Dine-in' check (tipe in ('Dine-in', 'Takeaway')),
  metode_pembayaran  text not null default 'Tunai'
                     check (metode_pembayaran in ('Tunai', 'QRIS', 'Transfer / EDC')),
  catatan            text not null default '-',
  total_harga        integer not null default 0,
  total_hpp          integer not null default 0,
  status             text not null default 'Menunggu'
                     check (status in ('Menunggu', 'Diproses', 'Siap Saji', 'Selesai')),
  dibuat_oleh        text not null default '',
  created_by         uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists orders_tanggal_idx on public.orders (tanggal desc);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- Item menyimpan "snapshot" nama/harga/HPP saat transaksi terjadi,
-- sehingga perubahan harga menu tidak mengubah laporan masa lalu.
create table if not exists public.order_items (
  id            bigint generated always as identity primary key,
  order_id      uuid not null references public.orders (id) on delete cascade,
  menu_id       uuid references public.menus (id) on delete set null,
  kode          text not null,
  nama          text not null,
  kategori      text not null check (kategori in ('Makanan', 'Minuman')),
  harga_jual    integer not null check (harga_jual >= 0),
  hpp           integer not null default 0 check (hpp >= 0),
  qty           integer not null check (qty > 0),
  catatan_item  text
);

create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_menu_id_idx on public.order_items (menu_id);

-- -----------------------------------------------------------------------------
-- 4. PENGELUARAN BAHAN
-- -----------------------------------------------------------------------------
create table if not exists public.expenses (
  id             uuid primary key default gen_random_uuid(),
  tanggal        date not null default ((now() at time zone 'Asia/Jakarta')::date),
  nama_bahan     text not null,
  kategori       text not null
                 check (kategori in ('Bahan Baku', 'Bumbu & Rempah', 'Minuman & Susu', 'Kemasan & Gas')),
  jumlah_satuan  text not null default '1 unit',
  biaya          integer not null check (biaya >= 0),
  catatan        text not null default '-',
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists expenses_tanggal_idx on public.expenses (tanggal desc);

-- -----------------------------------------------------------------------------
-- 5. updated_at otomatis
-- -----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists menus_touch_updated_at on public.menus;
create trigger menus_touch_updated_at
  before update on public.menus
  for each row execute function public.touch_updated_at();

drop trigger if exists orders_touch_updated_at on public.orders;
create trigger orders_touch_updated_at
  before update on public.orders
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY
-- -----------------------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.menus       enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;
alter table public.expenses    enable row level security;

-- PROFILES: setiap orang melihat profilnya sendiri; Bos melihat semua akun.
-- Insert/hapus akun hanya lewat server (service role) di Server Action.
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.get_my_role()) = 'bos');

-- MENUS: semua staf boleh melihat; hanya Bos yang mengelola.
drop policy if exists "menus_select" on public.menus;
create policy "menus_select" on public.menus
  for select to authenticated
  using ((select public.get_my_role()) is not null);

drop policy if exists "menus_insert_bos" on public.menus;
create policy "menus_insert_bos" on public.menus
  for insert to authenticated
  with check ((select public.get_my_role()) = 'bos');

drop policy if exists "menus_update_bos" on public.menus;
create policy "menus_update_bos" on public.menus
  for update to authenticated
  using ((select public.get_my_role()) = 'bos')
  with check ((select public.get_my_role()) = 'bos');

drop policy if exists "menus_delete_bos" on public.menus;
create policy "menus_delete_bos" on public.menus
  for delete to authenticated
  using ((select public.get_my_role()) = 'bos');

-- ORDERS: semua staf boleh melihat. Pembuatan pesanan lewat RPC create_order.
-- Ubah & hapus hanya Bos.
drop policy if exists "orders_select" on public.orders;
create policy "orders_select" on public.orders
  for select to authenticated
  using ((select public.get_my_role()) is not null);

drop policy if exists "orders_update_bos" on public.orders;
create policy "orders_update_bos" on public.orders
  for update to authenticated
  using ((select public.get_my_role()) = 'bos')
  with check ((select public.get_my_role()) = 'bos');

drop policy if exists "orders_delete_bos" on public.orders;
create policy "orders_delete_bos" on public.orders
  for delete to authenticated
  using ((select public.get_my_role()) = 'bos');

-- ORDER ITEMS
drop policy if exists "order_items_select" on public.order_items;
create policy "order_items_select" on public.order_items
  for select to authenticated
  using ((select public.get_my_role()) is not null);

drop policy if exists "order_items_insert_bos" on public.order_items;
create policy "order_items_insert_bos" on public.order_items
  for insert to authenticated
  with check ((select public.get_my_role()) = 'bos');

drop policy if exists "order_items_update_bos" on public.order_items;
create policy "order_items_update_bos" on public.order_items
  for update to authenticated
  using ((select public.get_my_role()) = 'bos')
  with check ((select public.get_my_role()) = 'bos');

drop policy if exists "order_items_delete_bos" on public.order_items;
create policy "order_items_delete_bos" on public.order_items
  for delete to authenticated
  using ((select public.get_my_role()) = 'bos');

-- EXPENSES: data keuangan internal, hanya Bos.
drop policy if exists "expenses_all_bos" on public.expenses;
create policy "expenses_all_bos" on public.expenses
  for all to authenticated
  using ((select public.get_my_role()) = 'bos')
  with check ((select public.get_my_role()) = 'bos');

-- -----------------------------------------------------------------------------
-- 7. RPC: BUAT PESANAN (Kasir & Bos)
-- Harga & HPP dihitung ulang dari tabel menus di server agar tidak bisa
-- dimanipulasi dari browser.
-- -----------------------------------------------------------------------------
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
    'Menunggu',
    v_nama,
    auth.uid()
  )
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'qty')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Jumlah item tidak valid';
    end if;

    select * into v_menu from public.menus where id = (v_item ->> 'menu_id')::uuid;
    if not found then
      raise exception 'Menu tidak ditemukan';
    end if;
    if not v_menu.tersedia then
      raise exception 'Menu "%" sedang tidak tersedia', v_menu.nama;
    end if;

    insert into public.order_items (
      order_id, menu_id, kode, nama, kategori, harga_jual, hpp, qty, catatan_item
    ) values (
      v_order_id, v_menu.id, v_menu.kode, v_menu.nama, v_menu.kategori,
      v_menu.harga_jual, v_menu.hpp, v_qty, nullif(trim(v_item ->> 'catatan_item'), '')
    );

    v_total     := v_total + v_menu.harga_jual * v_qty;
    v_total_hpp := v_total_hpp + v_menu.hpp * v_qty;
  end loop;

  update public.orders
     set total_harga = v_total, total_hpp = v_total_hpp
   where id = v_order_id;

  return v_order_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 8. RPC: GANTI ITEM PESANAN (Bos) — atomik dalam satu transaksi
-- SECURITY INVOKER: tetap tunduk pada RLS (hanya Bos yang lolos).
-- -----------------------------------------------------------------------------
create or replace function public.replace_order_items(
  p_order_id uuid,
  p_items    jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if public.get_my_role() is distinct from 'bos' then
    raise exception 'Hanya Bos yang dapat mengubah item pesanan' using errcode = '42501';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Pesanan minimal memiliki satu item';
  end if;

  delete from public.order_items where order_id = p_order_id;

  insert into public.order_items (
    order_id, menu_id, kode, nama, kategori, harga_jual, hpp, qty, catatan_item
  )
  select
    p_order_id,
    nullif(x ->> 'menu_id', '')::uuid,
    x ->> 'kode',
    x ->> 'nama',
    x ->> 'kategori',
    (x ->> 'harga_jual')::integer,
    coalesce((x ->> 'hpp')::integer, 0),
    (x ->> 'qty')::integer,
    nullif(trim(x ->> 'catatan_item'), '')
  from jsonb_array_elements(p_items) as x;

  update public.orders o
     set total_harga = s.total_harga,
         total_hpp   = s.total_hpp
    from (
      select coalesce(sum(harga_jual * qty), 0)::integer as total_harga,
             coalesce(sum(hpp * qty), 0)::integer        as total_hpp
        from public.order_items
       where order_id = p_order_id
    ) s
   where o.id = p_order_id;
end;
$$;

revoke all on function public.create_order(text, text, jsonb, text, text, text) from public, anon;
grant execute on function public.create_order(text, text, jsonb, text, text, text) to authenticated;
revoke all on function public.replace_order_items(uuid, jsonb) from public, anon;
grant execute on function public.replace_order_items(uuid, jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- 9. STORAGE: foto menu
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-photos', 'menu-photos', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

drop policy if exists "menu_photos_insert_bos" on storage.objects;
create policy "menu_photos_insert_bos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'menu-photos' and (select public.get_my_role()) = 'bos');

drop policy if exists "menu_photos_update_bos" on storage.objects;
create policy "menu_photos_update_bos" on storage.objects
  for update to authenticated
  using (bucket_id = 'menu-photos' and (select public.get_my_role()) = 'bos');

drop policy if exists "menu_photos_delete_bos" on storage.objects;
create policy "menu_photos_delete_bos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'menu-photos' and (select public.get_my_role()) = 'bos');

-- -----------------------------------------------------------------------------
-- 10. REALTIME: sinkronisasi antar perangkat (kasir <-> bos)
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['orders', 'order_items', 'menus', 'expenses'] loop
    if not exists (
      select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
