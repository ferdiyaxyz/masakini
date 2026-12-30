import type {
  ExpenseCategory,
  IngredientExpense,
  MenuCategory,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  UserAccount,
  UserRole,
} from '@/types/masakini';

// ---------------------------------------------------------------------------
// Bentuk baris tabel Supabase (snake_case)
// ---------------------------------------------------------------------------
export interface ProfileRow {
  id: string;
  username: string;
  nama: string;
  role: UserRole;
  jabatan: string;
  created_at: string;
}

export interface MenuRow {
  id: string;
  kode: string;
  nama: string;
  kategori: MenuCategory;
  harga_jual: number;
  hpp: number;
  stok: number;
  deskripsi: string;
  tersedia: boolean;
  foto: string | null;
  created_at: string;
}

export interface OrderItemRow {
  id: number;
  order_id: string;
  menu_id: string | null;
  kode: string;
  nama: string;
  kategori: MenuCategory;
  harga_jual: number;
  hpp: number;
  qty: number;
  catatan_item: string | null;
}

export interface OrderRow {
  id: string;
  kode_pesanan: string;
  tanggal: string;
  waktu: string;
  nama_pelanggan: string;
  nomor_meja: string;
  tipe: OrderType;
  metode_pembayaran: PaymentMethod;
  catatan: string;
  total_harga: number;
  total_hpp: number;
  status: OrderStatus;
  dibuat_oleh: string;
  created_at: string;
  order_items?: OrderItemRow[];
}

export interface ExpenseRow {
  id: string;
  tanggal: string;
  nama_bahan: string;
  kategori: ExpenseCategory;
  jumlah_satuan: string;
  biaya: number;
  catatan: string;
  created_at: string;
}

export const ORDER_SELECT = '*, order_items(*)';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string | null | undefined): value is string =>
  !!value && UUID_RE.test(value);

// ---------------------------------------------------------------------------
// Row -> model aplikasi
// ---------------------------------------------------------------------------
export function mapProfile(row: ProfileRow): UserAccount {
  return {
    id: row.id,
    username: row.username,
    nama: row.nama,
    role: row.role,
    jabatan: row.jabatan,
  };
}

export function mapMenu(row: MenuRow): MenuItem {
  return {
    id: row.id,
    kode: row.kode,
    nama: row.nama,
    kategori: row.kategori,
    hargaJual: row.harga_jual,
    hpp: row.hpp,
    stok: row.stok ?? 0,
    deskripsi: row.deskripsi,
    tersedia: row.tersedia,
    foto: row.foto ?? undefined,
  };
}

function mapOrderItem(row: OrderItemRow): OrderItem {
  return {
    // Menu yang sudah dihapus tetap butuh kunci unik di UI & laporan
    menuId: row.menu_id ?? `deleted-${row.id}`,
    kode: row.kode,
    nama: row.nama,
    kategori: row.kategori,
    hargaJual: row.harga_jual,
    hpp: row.hpp,
    qty: row.qty,
    catatanItem: row.catatan_item ?? undefined,
  };
}

export function mapOrder(row: OrderRow): Order {
  const items = [...(row.order_items ?? [])].sort((a, b) => a.id - b.id).map(mapOrderItem);
  return {
    id: row.id,
    kodePesanan: row.kode_pesanan,
    tanggal: row.tanggal,
    waktu: row.waktu.slice(0, 5),
    namaPelanggan: row.nama_pelanggan,
    nomorMeja: row.nomor_meja,
    tipe: row.tipe,
    metodePembayaran: 'Tunai',
    catatan: row.catatan,
    items,
    totalHarga: row.total_harga,
    totalHpp: row.total_hpp,
    status: row.status,
    dibuatOleh: row.dibuat_oleh,
  };
}

export function mapExpense(row: ExpenseRow): IngredientExpense {
  return {
    id: row.id,
    tanggal: row.tanggal,
    namaBahan: row.nama_bahan,
    kategori: row.kategori,
    jumlahSatuan: row.jumlah_satuan,
    biaya: row.biaya,
    catatan: row.catatan,
  };
}

// ---------------------------------------------------------------------------
// Model aplikasi -> row (untuk insert/update)
// ---------------------------------------------------------------------------
export function menuToRow(menu: Partial<MenuItem>): Partial<MenuRow> {
  const row: Partial<MenuRow> = {};
  if (menu.kode !== undefined) row.kode = menu.kode;
  if (menu.nama !== undefined) row.nama = menu.nama;
  if (menu.kategori !== undefined) row.kategori = menu.kategori;
  if (menu.hargaJual !== undefined) row.harga_jual = menu.hargaJual;
  if (menu.hpp !== undefined) row.hpp = menu.hpp;
  if (menu.stok !== undefined) row.stok = menu.stok;
  if (menu.deskripsi !== undefined) row.deskripsi = menu.deskripsi;
  if (menu.tersedia !== undefined) row.tersedia = menu.tersedia;
  if ('foto' in menu) row.foto = menu.foto ?? null;
  return row;
}

export function orderPatchToRow(patch: Partial<Order>): Partial<OrderRow> {
  const row: Partial<OrderRow> = {};
  if (patch.namaPelanggan !== undefined) row.nama_pelanggan = patch.namaPelanggan;
  if (patch.nomorMeja !== undefined) row.nomor_meja = patch.nomorMeja;
  if (patch.tipe !== undefined) row.tipe = patch.tipe;
  if (patch.metodePembayaran !== undefined) row.metode_pembayaran = patch.metodePembayaran;
  if (patch.catatan !== undefined) row.catatan = patch.catatan;
  if (patch.status !== undefined) row.status = patch.status;
  return row;
}

export function orderItemsToJson(items: OrderItem[]) {
  return items.map((i) => ({
    menu_id: isUuid(i.menuId) ? i.menuId : null,
    kode: i.kode,
    nama: i.nama,
    kategori: i.kategori,
    harga_jual: i.hargaJual,
    hpp: i.hpp,
    qty: i.qty,
    catatan_item: i.catatanItem ?? null,
  }));
}

export function expenseToRow(exp: IngredientExpense): Omit<ExpenseRow, 'id' | 'created_at'> {
  return {
    tanggal: exp.tanggal,
    nama_bahan: exp.namaBahan,
    kategori: exp.kategori,
    jumlah_satuan: exp.jumlahSatuan,
    biaya: exp.biaya,
    catatan: exp.catatan,
  };
}
