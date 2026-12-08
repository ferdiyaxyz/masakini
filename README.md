# Masakini — Sistem Pendataan & Operasional FnB (Next.js + Supabase)

Aplikasi operasional UMKM FnB **Masakini** (Kasir & Bos) yang telah dimigrasikan dari Vite + `localStorage` ke **Next.js App Router** + **Supabase** (Auth, PostgreSQL + RLS, Storage, dan Realtime).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Server Components, Server Actions, Proxy Session Refresh)
- **UI & Styling:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & Database:** Supabase (`@supabase/supabase-js` & `@supabase/ssr`)
  - **Supabase Auth:** Autentikasi berbasis username (`username@masakini.local`) dengan sesi cookie HTTP
  - **PostgreSQL + Row Level Security (RLS):** Hak akses terpisah antara peran `kasir` dan `bos`, ditambah fungsi RPC transaksional (`create_order`, `replace_order_items`)
  - **Supabase Storage:** Bucket publik `menu-photos` untuk unggahan foto menu
  - **Supabase Realtime:** Sinkronisasi otomatis pesanan, menu, dan pengeluaran antar perangkat Kasir & Bos

---

## Panduan Menjalankan Secara Lokal

### 1. Siapkan Project Supabase

1. Buat project baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka menu **SQL Editor** -> **New query**.
3. Salin seluruh isi file [`supabase/migrations/20261208000000_init.sql`](./supabase/migrations/20261208000000_init.sql) lalu klik **Run** untuk membuat tabel (`profiles`, `menus`, `orders`, `order_items`, `expenses`), kebijakan RLS, fungsi RPC, bucket Storage `menu-photos`, dan publikasi Realtime.

### 2. Konfigurasi Environment Variables

Salin `.env.example` menjadi `.env.local`:

```powershell
Copy-Item .env.example .env.local
```

Isi `.env.local` menggunakan nilai dari **Supabase Dashboard -> Project Settings -> API Keys**:

```env
NEXT_PUBLIC_SUPABASE_URL="https://<project-ref>.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."   # atau anon key
SUPABASE_SECRET_KEY="sb_secret_..."                         # atau service_role key
NEXT_PUBLIC_AUTH_EMAIL_DOMAIN="masakini.local"
```

> **Catatan:** `SUPABASE_SECRET_KEY` hanya diakses di server (Server Actions pendaftaran/hapus akun dan script seed), tidak pernah terekspos ke browser.

### 3. Install & Seed Data Awal

```powershell
npm install
npm run seed
```

Script `npm run seed` akan mengisi daftar menu awal, contoh transaksi & pengeluaran bahan, serta membuat 2 akun awal:

| Peran | Username | Password |
| :--- | :--- | :--- |
| **Kasir** | `kasir` | `kasir123` |
| **Bos (Pemilik)** | `bos` | `bos123` |

### 4. Jalankan Server Development

```powershell
npm run dev
```

Buka `http://localhost:3000` di browser.

---

## Struktur Proyek

```text
├── public/images/menu/                 # Foto menu bawaan
├── scripts/seed.mjs                    # Seeder akun, menu, pesanan & pengeluaran ke Supabase
├── supabase/migrations/
│   └── 20261208000000_init.sql         # Skema PostgreSQL, trigger Auth, RLS, RPC, Storage & Realtime
└── src/
    ├── proxy.ts                        # Refresh sesi Supabase & proteksi halaman
    ├── app/
    │   ├── login/page.tsx              # Halaman masuk
    │   ├── logout/route.ts             # Endpoint keluar sesi
    │   └── (dashboard)/                # Route terproteksi (ringkasan, pemesanan, daftar-pesanan,
    │       ├── layout.tsx              #   riwayat-pesanan, kelola-menu, laporan, pendaftaran-akun)
    │       └── ...
    ├── components/                     # Komponen UI & MasakiniProvider (optimistic UI + Realtime)
    ├── lib/
    │   ├── actions/accounts.ts         # Server Actions pendaftaran & penghapusan akun (Bos)
    │   ├── data/                       # Query server & mapper row <-> model aplikasi
    │   └── supabase/                   # Browser client, Server client, Admin client, Proxy helper
    ├── types/masakini.ts
    └── utils/                          # Formatter Rupiah/kode & utilitas tanggal Asia/Jakarta
```
