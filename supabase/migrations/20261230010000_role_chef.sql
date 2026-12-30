-- =============================================================================
-- Tambah role baru 'chef' dan aturan pembaruan status pesanan oleh chef
-- (Chef hanya mengubah pesanan berstatus 'Diproses' menjadi 'Siap Saji')
-- =============================================================================

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check check (role in ('kasir', 'chef', 'bos'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_app_meta_data ->> 'role' in ('kasir', 'chef', 'bos') then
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

  if p_status not in ('Menunggu', 'Diproses', 'Siap Saji', 'Selesai') then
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
