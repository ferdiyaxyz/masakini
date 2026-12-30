export type UserRole = 'kasir' | 'chef' | 'bos';

export interface UserAccount {
  id: string;
  username: string;
  nama: string;
  role: UserRole;
  jabatan: string;
}

/** Payload pendaftaran akun baru (password hanya dikirim ke server, tidak disimpan di state). */
export interface NewAccountInput {
  username: string;
  password: string;
  nama: string;
  role: UserRole;
  jabatan: string;
}

export type MenuCategory = 'Makanan' | 'Minuman';

export const LOW_STOCK_THRESHOLD = 5;

export interface MenuItem {
  id: string;
  kode: string;
  nama: string;
  kategori: MenuCategory;
  hargaJual: number;
  hpp: number;
  stok: number;
  deskripsi: string;
  tersedia: boolean;
  foto?: string;
}

export type OrderStatus = 'Diproses' | 'Siap Saji';

export type OrderType = 'Dine-in' | 'Takeaway';

export type PaymentMethod = 'Tunai';

export interface OrderItem {
  menuId: string;
  kode: string;
  nama: string;
  kategori: MenuCategory;
  hargaJual: number;
  hpp: number;
  qty: number;
  catatanItem?: string;
}

export interface Order {
  id: string;
  kodePesanan: string;
  tanggal: string; // YYYY-MM-DD
  waktu: string; // HH:mm
  namaPelanggan: string;
  nomorMeja: string;
  tipe: OrderType;
  metodePembayaran: PaymentMethod;
  catatan: string;
  items: OrderItem[];
  totalHarga: number;
  totalHpp: number;
  status: OrderStatus;
  dibuatOleh: string;
}

export interface OrderDraft {
  step: 1 | 2;
  cartItems: OrderItem[];
  namaPelanggan: string;
  catatanUmum: string;
  uangDiterima: string;
  updatedAt: string;
}

export interface ParkedOrderDraft extends OrderDraft {
  id: string;
  label: string;
}

export type ExpenseCategory = 'Bahan Baku' | 'Bumbu & Rempah' | 'Minuman & Susu' | 'Kemasan & Gas';

export interface IngredientExpense {
  id: string;
  tanggal: string; // YYYY-MM-DD
  namaBahan: string;
  kategori: ExpenseCategory;
  jumlahSatuan: string;
  biaya: number;
  catatan: string;
}

export type NavSection =
  | 'ringkasan'
  | 'pemesanan'
  | 'daftar-pesanan'
  | 'riwayat-pesanan'
  | 'kelola-menu'
  | 'laporan'
  | 'pendaftaran-akun';
