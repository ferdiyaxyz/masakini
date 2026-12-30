'use client';

import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  History,
  PlusCircle,
  UserPlus,
} from 'lucide-react';
import { todayISO } from '../utils/date';
import {
  IngredientExpense,
  LOW_STOCK_THRESHOLD,
  MenuItem,
  NavSection,
  Order,
  UserAccount,
} from '../types/masakini';
import { formatRupiah } from '../utils/formatters';
import { BrandWatermark } from './BrandMark';
import { MenuPhoto } from './MenuPhoto';

interface OverviewViewProps {
  user: UserAccount;
  menus: MenuItem[];
  orders: Order[];
  expenses: IngredientExpense[];
  onNavigate: (section: NavSection) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  user,
  menus,
  orders,
  expenses,
  onNavigate,
}) => {
  const isBos = user.role === 'bos';
  const today = todayISO();
  const todayOrders = orders.filter((o) => o.tanggal === today);
  const todayRevenue = todayOrders.reduce((sum, o) => sum + o.totalHarga, 0);
  const todayHpp = todayOrders.reduce((sum, o) => sum + o.totalHpp, 0);
  const todayGrossProfit = todayRevenue - todayHpp;
  const activeOrders = orders.filter((o) => o.status === 'Diproses');
  const lowStockMenus = menus
    .filter((m) => m.stok <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stok - b.stok);
  const todayExpenses = expenses
    .filter((e) => e.tanggal === today)
    .reduce((sum, e) => sum + e.biaya, 0);

  const todayCompletedCount = todayOrders.filter((o) => o.status === 'Siap Saji').length;
  const todayPortions = todayOrders.reduce(
    (sum, o) => sum + o.items.reduce((itemSum, i) => itemSum + i.qty, 0),
    0
  );

  // Aggregate top items across all orders
  const itemCounts = new Map<
    string,
    {
      menuId: string;
      nama: string;
      kategori: 'Makanan' | 'Minuman';
      qty: number;
      omzet: number;
      foto?: string;
    }
  >();
  for (const ord of orders) {
    for (const it of ord.items) {
      const matchedMenu = menus.find((m) => m.id === it.menuId);
      const existing = itemCounts.get(it.menuId);
      if (existing) {
        existing.qty += it.qty;
        existing.omzet += it.hargaJual * it.qty;
      } else {
        itemCounts.set(it.menuId, {
          menuId: it.menuId,
          nama: it.nama,
          kategori: it.kategori,
          qty: it.qty,
          omzet: it.hargaJual * it.qty,
          foto: matchedMenu?.foto,
        });
      }
    }
  }
  const topMenus = Array.from(itemCounts.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 4);

  return (
    <div className="space-y-8">
      <div className="masakini-brand-surface text-white rounded-2xl p-6 sm:p-8 border border-[#D5211E]/30 shadow-sm relative overflow-hidden flex flex-col md:flex-row md:items-end justify-between gap-5">
        <BrandWatermark
          tone="white"
          className="absolute -right-10 -bottom-14 w-56 h-56 opacity-[0.09] -rotate-6"
        />
        <div className="relative z-10">
          <p className="text-xs font-semibold text-[#F5D5D3] mb-1">
            Ringkasan Meja Kerja · {user.jabatan}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white text-balance">
            Selamat bertugas, {user.nama}
          </h2>
          <p className="text-sm text-[#F5D5D3]/90 mt-1.5 max-w-2xl">
            {isBos
              ? `Kelola ${menus.filter((m) => m.tersedia).length} menu aktif, pantau margin HPP, perbarui pesanan, dan atur akun pengguna Masakini.`
              : `Catat pesanan pelanggan, pantau riwayat transaksi, dan cocokkan rekap kas shift Masakini hari ini.`}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 shrink-0">
          {lowStockMenus.length > 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/40 text-[#78350F]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-semibold">
                Peringatan Stok Menipis ({lowStockMenus.length} menu ≤ {LOW_STOCK_THRESHOLD} porsi)
              </p>
              <p className="text-[#92400E]">
                {lowStockMenus
                  .slice(0, 4)
                  .map((m) => `${m.nama} (${m.stok === 0 ? 'Habis' : `sisa ${m.stok}`})`)
                  .join(' · ')}
                {lowStockMenus.length > 4 ? ` · +${lowStockMenus.length - 4} menu lainnya` : ''}
              </p>
            </div>
          </div>
          {isBos && (
            <button
              type="button"
              onClick={() => onNavigate('kelola-menu')}
              className="px-3 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-center"
            >
              Perbarui Stok
            </button>
          )}
        </div>
      )}

      {isBos ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                className="min-h-10 px-4 py-2 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Laporan Keuangan
              </button>
              <button
                type="button"
                onClick={() => onNavigate('kelola-menu')}
                className="min-h-10 px-4 py-2 rounded-lg bg-[#D5211E] hover:bg-[#B81B18] text-white text-xs font-semibold border border-white/20 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Mengelola Menu
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                className="min-h-10 px-4 py-2 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Rekap Kas Harian
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pemesanan')}
                className="min-h-10 px-4 py-2 rounded-lg bg-[#D5211E] hover:bg-[#B81B18] text-white text-xs font-semibold border border-white/20 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Pendataan Pemesanan
              </button>
            </>
          )}
        </div>
      </div>

      {lowStockMenus.length > 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/40 text-[#78350F]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-semibold">
                Peringatan Stok Menipis ({lowStockMenus.length} menu ≤ {LOW_STOCK_THRESHOLD} porsi)
              </p>
              <p className="text-[#92400E]">
                {lowStockMenus
                  .slice(0, 4)
                  .map((m) => `${m.nama} (${m.stok === 0 ? 'Habis' : `sisa ${m.stok}`})`)
                  .join(' · ')}
                {lowStockMenus.length > 4 ? ` · +${lowStockMenus.length - 4} menu lainnya` : ''}
              </p>
            </div>
          </div>
          {isBos && (
            <button
              type="button"
              onClick={() => onNavigate('kelola-menu')}
              className="px-3 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-center"
            >
              Perbarui Stok
            </button>
          )}
        </div>
      )}

      {isBos ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white/95 border border-[#EBDAD6] rounded-xl p-5 shadow-xs">
            <p className="text-xs font-medium text-[#664848]">Pendapatan Hari Ini</p>
            <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
              {formatRupiah(todayRevenue)}
            </p>
            <p className="text-xs text-[#664848] mt-2">
              {todayOrders.length} transaksi tercatat
            </p>
          </div>

          <div className="bg-white/95 border border-[#EBDAD6] rounded-xl p-5 shadow-xs">
            <p className="text-xs font-medium text-[#664848]">Selisih HPP &amp; Penjualan</p>
            <p className="font-mono-num text-2xl font-semibold text-[#B81B18] mt-2">
              {formatRupiah(todayGrossProfit)}
            </p>
            <p className="text-xs text-[#9E1412] font-medium mt-2 tabular-nums">
              Margin kotor{' '}
              {todayRevenue > 0 ? Math.round((todayGrossProfit / todayRevenue) * 100) : 0}%
            </p>
          </div>

          <div className="bg-white/95 border border-[#EBDAD6] rounded-xl p-5 shadow-xs">
            <p className="text-xs font-medium text-[#664848]">Antrean Pesanan Aktif</p>
            <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
              {activeOrders.length}
            </p>
            <p className="text-xs text-[#664848] mt-2">
              Pesanan berstatus diproses di dapur
            </p>
          </div>

          <div className="bg-white/95 border border-[#EBDAD6] rounded-xl p-5 shadow-xs">
            <p className="text-xs font-medium text-[#664848]">Belanja Bahan Hari Ini</p>
            <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
              {formatRupiah(todayExpenses)}
            </p>
            <p className="text-xs text-[#664848] mt-2">
              Tercatat di buku pengeluaran
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white/95 border border-[#EBDAD6] rounded-xl p-5 shadow-xs">
            <p className="text-xs font-medium text-[#664848]">Uang Tunai Shift Hari Ini</p>
            <p className="font-mono-num text-2xl font-semibold text-[#B81B18] mt-2">
              {formatRupiah(todayRevenue)}
            </p>
            <p className="text-xs text-[#664848] mt-2">
              {todayOrders.length} transaksi tunai · {todayPortions} porsi
            </p>
          </div>

          <div className="bg-white/95 border border-[#EBDAD6] rounded-xl p-5 shadow-xs">
            <p className="text-xs font-medium text-[#664848]">Antrean Pesanan Aktif</p>
            <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
              {activeOrders.length}
            </p>
            <p className="text-xs text-[#664848] mt-2">
              Pesanan yang sedang diproses dapur
            </p>
          </div>

          <div className="bg-white/95 border border-[#EBDAD6] rounded-xl p-5 shadow-xs">
            <p className="text-xs font-medium text-[#664848]">Pesanan Siap Saji Hari Ini</p>
            <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
              {todayCompletedCount}
            </p>
            <p className="text-xs text-[#664848] mt-2">
              Transaksi hari ini yang telah disajikan
            </p>
          </div>
        </div>
      )}

      {/* Main Split Content: Recent Orders + Role Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Recent Orders Table */}
        <div className="lg:col-span-7 bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EBDAD6] flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                Pesanan Terbaru
              </h3>
              <p className="text-xs text-[#664848]">
                Pantauan pesanan masuk dan status penyajian
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('daftar-pesanan')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B81B18] hover:text-[#B81B18] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isBos ? 'Kelola Semua' : 'Lihat Semua'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EBDAD6] bg-[#FBF8F6] text-[11px] font-semibold text-[#664848]">
                  <th className="py-3 px-5">Kode</th>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBDAD6] text-sm">
                {orders.slice(0, 5).map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FBF8F6]/70 transition-colors">
                    <td className="py-3.5 px-5 font-mono-num text-xs font-semibold text-[#B81B18]">
                      {ord.kodePesanan}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#1C0A0A]">{ord.namaPelanggan}</p>
                      <p className="text-xs text-[#664848]">
                        {ord.metodePembayaran} · {ord.waktu} ·{' '}
                        {ord.items.reduce((s, i) => s + i.qty, 0)} item
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      <span
                        className={
                          ord.status === 'Siap Saji' ? 'text-[#0F766E]' : 'text-[#B81B18]'
                        }
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono-num font-medium text-[#1C0A0A]">
                      {formatRupiah(ord.totalHarga)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Role-Specific Modules + Top Menu */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#EBDAD6] rounded-xl p-6">
            <h3 className="font-display text-lg font-semibold text-[#1C0A0A] mb-1">
              {isBos ? 'Akses Manajemen Bos' : 'Akses Operasional Kasir'}
            </h3>
            <p className="text-xs text-[#664848] mb-4">
              {isBos
                ? 'Kontrol pemesanan, menu, laporan keuangan pemilik, dan pendaftaran akun'
                : 'Alur kerja kasir harian untuk pendataan hingga rekap setoran'}
            </p>

            {lowStockMenus.length > 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/40 text-[#78350F]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-semibold">
                Peringatan Stok Menipis ({lowStockMenus.length} menu ≤ {LOW_STOCK_THRESHOLD} porsi)
              </p>
              <p className="text-[#92400E]">
                {lowStockMenus
                  .slice(0, 4)
                  .map((m) => `${m.nama} (${m.stok === 0 ? 'Habis' : `sisa ${m.stok}`})`)
                  .join(' · ')}
                {lowStockMenus.length > 4 ? ` · +${lowStockMenus.length - 4} menu lainnya` : ''}
              </p>
            </div>
          </div>
          {isBos && (
            <button
              type="button"
              onClick={() => onNavigate('kelola-menu')}
              className="px-3 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-center"
            >
              Perbarui Stok
            </button>
          )}
        </div>
      )}

      {isBos ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('daftar-pesanan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#EBDAD6] hover:border-[#D5211E] text-left transition-colors cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4 text-[#B81B18] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C0A0A]">
                      01. Kelola Pesanan
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5">
                      Ubah status, isi &amp; hapus
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('kelola-menu')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#EBDAD6] hover:border-[#D5211E] text-left transition-colors cursor-pointer"
                >
                  <BookOpenCheck className="w-4 h-4 text-[#B81B18] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C0A0A]">
                      02. Mengelola Menu
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5">
                      Menu, foto, harga &amp; HPP
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('laporan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#EBDAD6] hover:border-[#D5211E] text-left transition-colors cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4 text-[#B81B18] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C0A0A]">
                      03. Laporan Keuangan
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5">
                      Laba, HPP &amp; belanja bahan
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('pendaftaran-akun')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#EBDAD6] hover:border-[#D5211E] text-left transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#B81B18] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C0A0A]">
                      04. Pendaftaran Akun
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5">
                      Tambah akun Kasir &amp; Bos
                    </p>
                  </div>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('pemesanan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#EBDAD6] hover:border-[#D5211E] text-left transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-[#B81B18] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C0A0A]">
                      01. Pendataan Pemesanan
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5">
                      Pilih menu, qty &amp; bayar
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('daftar-pesanan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#EBDAD6] hover:border-[#D5211E] text-left transition-colors cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4 text-[#B81B18] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C0A0A]">
                      02. Data Pemesanan
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5">
                      Lihat antrean pesanan
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('riwayat-pesanan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#EBDAD6] hover:border-[#D5211E] text-left transition-colors cursor-pointer"
                >
                  <History className="w-4 h-4 text-[#B81B18] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C0A0A]">
                      03. Riwayat Pemesanan
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5">
                      Lihat transaksi selesai
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('laporan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#EBDAD6] hover:border-[#D5211E] text-left transition-colors cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4 text-[#B81B18] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C0A0A]">
                      04. Rekap Kas Harian
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5">
                      Setoran kas tunai shift
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Menu Terlaris Ringkas */}
          <div className="bg-white border border-[#EBDAD6] rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                Menu Terlaris
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                className="text-xs font-semibold text-[#B81B18] hover:text-[#B81B18] cursor-pointer"
              >
                {isBos ? 'Detail Analisis' : 'Rekap Harian'}
              </button>
            </div>

            <div className="divide-y divide-[#EBDAD6]">
              {topMenus.map((item, idx) => (
                <div
                  key={item.nama}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-xs font-semibold text-[#B81B18] w-5 shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#EBDAD6] shrink-0">
                      <MenuPhoto
                        src={item.foto}
                        alt={item.nama}
                        kategori={item.kategori}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C0A0A] truncate">{item.nama}</p>
                      <p className="text-xs text-[#664848]">{item.kategori}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-xs font-semibold text-[#B81B18]">
                      {item.qty} porsi
                    </p>
                    <p className="font-mono-num text-xs text-[#664848]">
                      {formatRupiah(item.omzet)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
