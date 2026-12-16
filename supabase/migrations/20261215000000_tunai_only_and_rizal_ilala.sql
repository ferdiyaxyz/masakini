-- Batasi metode pembayaran menjadi Tunai saja serta perbarui nama akun Kasir & Bos menjadi Rizal Ilala.

update public.orders
   set metode_pembayaran = 'Tunai'
 where metode_pembayaran <> 'Tunai';

alter table public.orders
  drop constraint if exists orders_metode_pembayaran_check;

alter table public.orders
  add constraint orders_metode_pembayaran_check
  check (metode_pembayaran in ('Tunai'));

update public.profiles
   set nama = 'Rizal Ilala'
 where username in ('kasir', 'bos');

update public.orders
   set dibuat_oleh = 'Rizal Ilala'
 where dibuat_oleh in ('Rina Kusuma', 'Hendra Wijaya');
