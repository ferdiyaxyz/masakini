// =============================================================================
// Seed data awal Masakini ke Supabase.
// Jalankan: npm run seed   (membaca .env.local)
//
// - Membuat 2 akun demo (kasir & bos) bila belum ada.
// - Mengisi menu (upsert berdasarkan kode).
// - Mengisi contoh pesanan & pengeluaran HANYA jika tabelnya masih kosong.
//   Tanggal contoh dibuat relatif terhadap hari ini agar dashboard langsung terisi.
// =============================================================================
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const emailDomain = process.env.NEXT_PUBLIC_AUTH_EMAIL_DOMAIN || 'masakini.local';

if (!url || !secretKey) {
  console.error(
    'NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY wajib diisi di .env.local sebelum menjalankan seed.'
  );
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const USERS = [
  { username: 'kasir', password: 'kasir123', nama: 'Rizal Ilala', role: 'kasir', jabatan: 'Kasir' },
  { username: 'chef', password: 'chef123', nama: 'Chef Masakini', role: 'chef', jabatan: 'Chef (Dapur)' },
  { username: 'bos', password: 'bos123', nama: 'Rizal Ilala', role: 'bos', jabatan: 'Bos (Pemilik UMKM)' },
];

const MENUS = [
  { kode: 'MKN-01', nama: 'Nasi Goreng Rempah Masakini', kategori: 'Makanan', harga_jual: 28000, hpp: 12500, stok: 25, deskripsi: 'Nasi goreng bumbu rempah pilihan dengan telur mata sapi dan acar segar.', tersedia: true, foto: '/images/menu/nasi_goreng_rempah_1794966098770.jpg' },
  { kode: 'MKN-02', nama: 'Ayam Bakar Madu Parigi', kategori: 'Makanan', harga_jual: 34000, hpp: 16000, stok: 20, deskripsi: 'Ayam kampung panggang olesan madu hutan, sambal terasi, dan lalapan.', tersedia: true, foto: '/images/menu/ayam_bakar_madu_1794966099276.jpg' },
  { kode: 'MKN-03', nama: 'Mie Nyemek Jawa Spesial', kategori: 'Makanan', harga_jual: 25000, hpp: 11000, stok: 18, deskripsi: 'Mie kuah kental gurih dengan suwiran ayam, sawi hijau, dan bawang goreng.', tersedia: true, foto: '/images/menu/mie_nyemek_jawa_1794966100023.jpg' },
  { kode: 'MKN-04', nama: 'Soto Betawi Daging Santan', kategori: 'Makanan', harga_jual: 36000, hpp: 18500, stok: 15, deskripsi: 'Kuah santan rempah hangat dengan potongan daging sapi empuk dan emping.', tersedia: true, foto: '/images/menu/soto_betawi_daging_1794966100969.jpg' },
  { kode: 'MKN-05', nama: 'Tahu Cabe Garam Renyah', kategori: 'Makanan', harga_jual: 16000, hpp: 6500, stok: 4, deskripsi: 'Potongan tahu sutra goreng renyah tumis bawang putih dan cabai rawit.', tersedia: true, foto: '/images/menu/tahu_cabe_garam_1794966098965.jpg' },
  { kode: 'MKN-06', nama: 'Pisang Bakar Cokelat Keju', kategori: 'Makanan', harga_jual: 18000, hpp: 7500, stok: 0, deskripsi: 'Pisang kepok panggang mentega dengan taburan cokelat dan keju parut.', tersedia: false, foto: '/images/menu/pisang_bakar_keju_1794966101771.jpg' },
  { kode: 'MNM-01', nama: 'Es Kopi Susu Gula Aren', kategori: 'Minuman', harga_jual: 18000, hpp: 7000, stok: 30, deskripsi: 'Espresso house blend dengan susu segar dan sirup gula aren murni.', tersedia: true, foto: '/images/menu/es_kopi_aren_1794966100917.jpg' },
  { kode: 'MNM-02', nama: 'Wedang Jahe Serai Madu', kategori: 'Minuman', harga_jual: 15000, hpp: 5200, stok: 22, deskripsi: 'Minuman hangat jahe merah bakar, serai geprek, dan madu alami.', tersedia: true, foto: '/images/menu/wedang_jahe_madu_1794966102016.jpg' },
  { kode: 'MNM-03', nama: 'Es Teh Tarik Kayu Manis', kategori: 'Minuman', harga_jual: 14000, hpp: 4800, stok: 28, deskripsi: 'Teh hitam seduh pekat berpadu susu evaporasi dan aroma kayu manis.', tersedia: true, foto: '/images/menu/es_teh_tarik_1794966101976.jpg' },
  { kode: 'MNM-04', nama: 'Jus Jeruk Peras Murni', kategori: 'Minuman', harga_jual: 16000, hpp: 6500, stok: 3, deskripsi: 'Perasan jeruk manis segar tanpa pemanis buatan.', tersedia: true, foto: '/images/menu/jus_jeruk_murni_1794966103035.jpg' },
];

// daysAgo relatif terhadap hari ini (zona waktu Asia/Jakarta)
const ORDERS = [
  { daysAgo: 0, waktu: '10:15', nama_pelanggan: 'Bpk. Darmawan', nomor_meja: 'Meja 02', tipe: 'Dine-in', metode_pembayaran: 'Tunai', catatan: 'Nasi goreng tidak terlalu pedas', status: 'Siap Saji', dibuat_oleh: 'kasir', items: [['MKN-01', 2], ['MNM-01', 2]] },
  { daysAgo: 0, waktu: '11:40', nama_pelanggan: 'Ibu Nadia', nomor_meja: 'Takeaway', tipe: 'Takeaway', metode_pembayaran: 'Tunai', catatan: 'Sambal dipisah dalam wadah kecil', status: 'Siap Saji', dibuat_oleh: 'kasir', items: [['MKN-02', 3], ['MNM-03', 3]] },
  { daysAgo: 0, waktu: '12:18', nama_pelanggan: 'Mas Fajar & Tim', nomor_meja: 'Meja 05', tipe: 'Dine-in', metode_pembayaran: 'Tunai', catatan: 'Mie nyemek kuah agak banyak', status: 'Diproses', dibuat_oleh: 'kasir', items: [['MKN-03', 2], ['MKN-05', 1], ['MNM-01', 3]] },
  { daysAgo: 0, waktu: '12:35', nama_pelanggan: 'Kak Sinta', nomor_meja: 'Meja 01', tipe: 'Dine-in', metode_pembayaran: 'Tunai', catatan: 'Es kopi kurangin es batu', status: 'Diproses', dibuat_oleh: 'kasir', items: [['MKN-04', 1], ['MNM-01', 1]] },
  { daysAgo: 1, waktu: '14:20', nama_pelanggan: 'Bu Ratna', nomor_meja: 'Meja 03', tipe: 'Dine-in', metode_pembayaran: 'Tunai', catatan: '-', status: 'Siap Saji', dibuat_oleh: 'bos', items: [['MKN-01', 3], ['MKN-02', 2], ['MNM-04', 2]] },
  { daysAgo: 2, waktu: '18:05', nama_pelanggan: 'Arisan Ibu RT 03', nomor_meja: 'Takeaway', tipe: 'Takeaway', metode_pembayaran: 'Tunai', catatan: 'Kemasan dus rapi', status: 'Siap Saji', dibuat_oleh: 'kasir', items: [['MKN-02', 5], ['MKN-05', 4], ['MNM-02', 4]] },
  { daysAgo: 5, waktu: '16:45', nama_pelanggan: 'Pak Surya', nomor_meja: 'Meja 04', tipe: 'Dine-in', metode_pembayaran: 'Tunai', catatan: 'Jahe hangat jangan terlalu manis', status: 'Siap Saji', dibuat_oleh: 'bos', items: [['MKN-01', 2], ['MNM-02', 1]] },
];

const EXPENSES = [
  { daysAgo: 0, nama_bahan: 'Ayam Kampung Segar (6 ekor)', kategori: 'Bahan Baku', jumlah_satuan: '6 ekor', biaya: 240000, catatan: 'Pasar Parigi pagi hari' },
  { daysAgo: 0, nama_bahan: 'Biji Kopi House Blend & Susu UHT', kategori: 'Minuman & Susu', jumlah_satuan: '1 kg + 6 liter', biaya: 175000, catatan: 'Stok minuman mingguan' },
  { daysAgo: 1, nama_bahan: 'Bumbu Rempah, Bawang & Cabai', kategori: 'Bumbu & Rempah', jumlah_satuan: '1 paket', biaya: 95000, catatan: 'Belanja bumbu dasar dapur' },
  { daysAgo: 2, nama_bahan: 'Kemasan Kraft Box & Gelas Cup', kategori: 'Kemasan & Gas', jumlah_satuan: '100 pcs', biaya: 110000, catatan: 'Stok kemasan takeaway' },
];

function jakartaDate(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d); // YYYY-MM-DD
}

function fail(step, error) {
  console.error(`Gagal ${step}:`, error?.message ?? error);
  process.exit(1);
}

async function seedUsers() {
  const { data: existingProfiles, error } = await supabase.from('profiles').select('id, username');
  if (error) fail('membaca profiles (sudah menjalankan migrasi SQL?)', error);

  const profiles = new Map(existingProfiles.map((p) => [p.username, p.id]));

  const { data: authList, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) fail('membaca daftar auth.users', listError);
  const authByEmail = new Map(
    (authList?.users ?? []).map((u) => [(u.email ?? '').toLowerCase(), u])
  );

  for (const u of USERS) {
    const email = `${u.username}@${emailDomain}`.toLowerCase();
    let userId = profiles.get(u.username) ?? authByEmail.get(email)?.id;

    if (!userId) {
      const { data, error: createError } = await supabase.auth.admin.createUser({
        email,
        password: u.password,
        email_confirm: true,
        app_metadata: { username: u.username, nama: u.nama, role: u.role, jabatan: u.jabatan },
        user_metadata: { nama: u.nama },
      });
      if (createError) fail(`membuat akun ${u.username}`, createError);
      userId = data.user.id;
      console.log(`✓ Akun Auth "${u.username}" dibuat (password: ${u.password})`);
    } else {
      console.log(`• Akun Auth "${u.username}" sudah ada, menyinkronkan profil`);
    }

    // Pastikan baris di public.profiles selalu tersedia sebelum mengisi orders/expenses
    const { error: upsertProfileError } = await supabase.from('profiles').upsert(
      {
        id: userId,
        username: u.username,
        nama: u.nama,
        role: u.role,
        jabatan: u.jabatan,
      },
      { onConflict: 'id' }
    );
    if (upsertProfileError) fail(`menyimpan profil ${u.username}`, upsertProfileError);

    profiles.set(u.username, userId);
  }
  return profiles;
}

async function seedMenus() {
  const { data, error } = await supabase
    .from('menus')
    .upsert(MENUS, { onConflict: 'kode', ignoreDuplicates: true })
    .select('id, kode');
  if (error) fail('mengisi menu', error);

  const { data: all, error: readError } = await supabase.from('menus').select('*');
  if (readError) fail('membaca menu', readError);
  console.log(`✓ Menu siap (${data?.length ?? 0} baru, total ${all.length})`);
  return new Map(all.map((m) => [m.kode, m]));
}

async function seedOrders(menusByKode, profiles, namaByUsername) {
  const { count, error } = await supabase.from('orders').select('id', { count: 'exact', head: true });
  if (error) fail('membaca orders', error);
  if (count > 0) {
    console.log(`• Tabel orders sudah berisi ${count} data, dilewati`);
    return;
  }

  for (const o of ORDERS) {
    const tanggal = jakartaDate(o.daysAgo);
    const items = o.items.map(([kode, qty]) => {
      const m = menusByKode.get(kode);
      return {
        menu_id: m.id,
        kode: m.kode,
        nama: m.nama,
        kategori: m.kategori,
        harga_jual: m.harga_jual,
        hpp: m.hpp,
        qty,
      };
    });
    const total_harga = items.reduce((s, i) => s + i.harga_jual * i.qty, 0);
    const total_hpp = items.reduce((s, i) => s + i.hpp * i.qty, 0);

    const { data: order, error: insertError } = await supabase
      .from('orders')
      .insert({
        tanggal,
        waktu: o.waktu,
        nama_pelanggan: o.nama_pelanggan,
        nomor_meja: o.nomor_meja,
        tipe: o.tipe,
        metode_pembayaran: o.metode_pembayaran,
        catatan: o.catatan,
        status: o.status,
        total_harga,
        total_hpp,
        dibuat_oleh: namaByUsername.get(o.dibuat_oleh),
        created_by: profiles.get(o.dibuat_oleh) ?? null,
        created_at: `${tanggal}T${o.waktu}:00+07:00`,
      })
      .select('id, kode_pesanan')
      .single();
    if (insertError) fail('mengisi orders', insertError);

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(items.map((i) => ({ ...i, order_id: order.id })));
    if (itemsError) fail('mengisi order_items', itemsError);
  }
  console.log(`✓ ${ORDERS.length} contoh pesanan ditambahkan`);
}

async function seedExpenses(profiles) {
  const { count, error } = await supabase.from('expenses').select('id', { count: 'exact', head: true });
  if (error) fail('membaca expenses', error);
  if (count > 0) {
    console.log(`• Tabel expenses sudah berisi ${count} data, dilewati`);
    return;
  }
  const rows = EXPENSES.map(({ daysAgo, ...e }) => ({
    ...e,
    tanggal: jakartaDate(daysAgo),
    created_by: profiles.get('bos') ?? null,
  }));
  const { error: insertError } = await supabase.from('expenses').insert(rows);
  if (insertError) fail('mengisi expenses', insertError);
  console.log(`✓ ${rows.length} contoh pengeluaran ditambahkan`);
}

const profiles = await seedUsers();
const namaByUsername = new Map(USERS.map((u) => [u.username, u.nama]));
const menusByKode = await seedMenus();
await seedOrders(menusByKode, profiles, namaByUsername);
await seedExpenses(profiles);
console.log('\nSeed selesai. Login dengan kasir / kasir123 atau bos / bos123.');
