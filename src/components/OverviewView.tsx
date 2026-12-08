'use client';

import React from 'react';
import {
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
  MenuItem,
  NavSection,
  Order,
  UserAccount,
} from '../types/masakini';
import { formatRupiah } from '../utils/formatters';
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
  const activeOrders = orders.filter((o) => o.status !== 'Selesai');
  const todayExpenses = expenses
    .filter((e) => e.tanggal === today)
    .reduce((sum, e) => sum + e.biaya, 0);

  const todayCashRevenue = todayOrders
    .filter((o) => o.metodePembayaran === 'Tunai')
    .reduce((sum, o) => sum + o.totalHarga, 0);
  const todayCashCount = todayOrders.filter((o) => o.metodePembayaran === 'Tunai').length;
  const todayNonCashRevenue = todayRevenue - todayCashRevenue;
  const todayNonCashCount = todayOrders.length - todayCashCount;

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
      {/* Editorial Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E6DDD0]">
        <div>
          <p className="text-xs font-medium text-[#8F6314] mb-1">
            Ringkasan Meja Kerja · {user.jabatan}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B0A11] text-balance">
            Selamat bertugas, {user.nama}
          </h2>
          <p className="text-sm text-[#755057] mt-1.5">
            {isBos
              ? `Kelola ${menus.filter((m) => m.tersedia).length} menu aktif, pantau margin HPP, perbarui pesanan, dan atur akun pengguna Masakini.`
              : `Catat pesanan pelanggan, pantau riwayat transaksi, dan cocokkan rekap kas shift Masakini hari ini.`}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isBos ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                className="px-4 py-2 rounded-lg border border-[#D6C8B4] bg-white hover:bg-[#F3ECE1] text-[#2B0A11] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Laporan Keuangan
              </button>
              <button
                type="button"
                onClick={() => onNavigate('kelola-menu')}
                className="px-4 py-2 rounded-lg bg-[#5C1624] hover:bg-[#47101B] text-[#FAF6F0] text-xs font-semibold border border-[#C99A3E]/40 transition-colors cursor-pointer whitespace-nowrap"
              >
                Mengelola Menu
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                className="px-4 py-2 rounded-lg border border-[#D6C8B4] bg-white hover:bg-[#F3ECE1] text-[#2B0A11] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Rekap Kas Harian
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pemesanan')}
                className="px-4 py-2 rounded-lg bg-[#5C1624] hover:bg-[#47101B] text-[#FAF6F0] text-xs font-semibold border border-[#C99A3E]/40 transition-colors cursor-pointer whitespace-nowrap"
              >
                Pendataan Pemesanan
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4-Column Role-Specific KPI Strip */}
      {isBos ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E6DDD0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#755057]">Pendapatan Hari Ini</p>
            <p className="font-mono-num text-2xl font-semibold text-[#2B0A11] mt-2">
              {formatRupiah(todayRevenue)}
            </p>
            <p className="text-xs text-[#755057] mt-2">
              {todayOrders.length} transaksi tercatat
            </p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#755057]">Selisih HPP &amp; Penjualan</p>
            <p className="font-mono-num text-2xl font-semibold text-[#5C1624] mt-2">
              {formatRupiah(todayGrossProfit)}
            </p>
            <p className="text-xs text-[#8F6314] font-medium mt-2 tabular-nums">
              Margin kotor{' '}
              {todayRevenue > 0 ? Math.round((todayGrossProfit / todayRevenue) * 100) : 0}%
            </p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#755057]">Antrean Pesanan Aktif</p>
            <p className="font-mono-num text-2xl font-semibold text-[#2B0A11] mt-2">
              {activeOrders.length}
            </p>
            <p className="text-xs text-[#755057] mt-2">
              Menunggu, diproses, dan siap saji
            </p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#755057]">Belanja Bahan Hari Ini</p>
            <p className="font-mono-num text-2xl font-semibold text-[#2B0A11] mt-2">
              {formatRupiah(todayExpenses)}
            </p>
            <p className="text-xs text-[#755057] mt-2">
              Tercatat di buku pengeluaran
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E6DDD0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#755057]">Omzet Shift Hari Ini</p>
            <p className="font-mono-num text-2xl font-semibold text-[#5C1624] mt-2">
              {formatRupiah(todayRevenue)}
            </p>
            <p className="text-xs text-[#755057] mt-2">
              {todayOrders.length} transaksi tercatat
            </p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#755057]">Uang Tunai (Laci Kasir)</p>
            <p className="font-mono-num text-2xl font-semibold text-[#2B0A11] mt-2">
              {formatRupiah(todayCashRevenue)}
            </p>
            <p className="text-xs text-[#755057] mt-2">
              {todayCashCount} transaksi tunai
            </p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#755057]">Non-Tunai (QRIS &amp; EDC)</p>
            <p className="font-mono-num text-2xl font-semibold text-[#2B0A11] mt-2">
              {formatRupiah(todayNonCashRevenue)}
            </p>
            <p className="text-xs text-[#755057] mt-2">
              {todayNonCashCount} transaksi digital
            </p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#755057]">Antrean Pesanan Aktif</p>
            <p className="font-mono-num text-2xl font-semibold text-[#2B0A11] mt-2">
              {activeOrders.length}
            </p>
            <p className="text-xs text-[#755057] mt-2">
              Menunggu, diproses, dan siap saji
            </p>
          </div>
        </div>
      )}

      {/* Main Split Content: Recent Orders + Role Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Recent Orders Table */}
        <div className="lg:col-span-7 bg-white border border-[#E6DDD0] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E6DDD0] flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#2B0A11]">
                Pesanan Terbaru
              </h3>
              <p className="text-xs text-[#755057]">
                Pantauan pesanan masuk dan status penyajian
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('daftar-pesanan')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C1624] hover:text-[#8F6314] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isBos ? 'Kelola Semua' : 'Lihat Semua'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6DDD0] bg-[#FAF6F0] text-[11px] font-semibold text-[#755057]">
                  <th className="py-3 px-5">Kode</th>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD0] text-sm">
                {orders.slice(0, 5).map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FAF6F0]/70 transition-colors">
                    <td className="py-3.5 px-5 font-mono-num text-xs font-semibold text-[#5C1624]">
                      {ord.kodePesanan}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#2B0A11]">{ord.namaPelanggan}</p>
                      <p className="text-xs text-[#755057]">
                        {ord.metodePembayaran} · {ord.waktu} ·{' '}
                        {ord.items.reduce((s, i) => s + i.qty, 0)} item
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      <span
                        className={
                          ord.status === 'Selesai'
                            ? 'text-[#15803D]'
                            : ord.status === 'Siap Saji'
                              ? 'text-[#8F6314]'
                              : ord.status === 'Diproses'
                                ? 'text-[#5C1624]'
                                : 'text-[#755057]'
                        }
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono-num font-medium text-[#2B0A11]">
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
          <div className="bg-white border border-[#E6DDD0] rounded-xl p-6">
            <h3 className="font-display text-lg font-semibold text-[#2B0A11] mb-1">
              {isBos ? 'Akses Manajemen Bos' : 'Akses Operasional Kasir'}
            </h3>
            <p className="text-xs text-[#755057] mb-4">
              {isBos
                ? 'Kontrol pemesanan, menu, laporan keuangan pemilik, dan pendaftaran akun'
                : 'Alur kerja kasir harian untuk pendataan hingga rekap setoran'}
            </p>

            {isBos ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('daftar-pesanan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#E6DDD0] hover:border-[#C99A3E] text-left transition-colors cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4 text-[#5C1624] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2B0A11]">
                      01. Kelola Pesanan
                    </p>
                    <p className="text-[11px] text-[#755057] mt-0.5">
                      Ubah status, isi &amp; hapus
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('kelola-menu')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#E6DDD0] hover:border-[#C99A3E] text-left transition-colors cursor-pointer"
                >
                  <BookOpenCheck className="w-4 h-4 text-[#5C1624] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2B0A11]">
                      02. Mengelola Menu
                    </p>
                    <p className="text-[11px] text-[#755057] mt-0.5">
                      Menu, foto, harga &amp; HPP
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('laporan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#E6DDD0] hover:border-[#C99A3E] text-left transition-colors cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4 text-[#5C1624] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2B0A11]">
                      03. Laporan Keuangan
                    </p>
                    <p className="text-[11px] text-[#755057] mt-0.5">
                      Laba, HPP &amp; belanja bahan
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('pendaftaran-akun')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#E6DDD0] hover:border-[#C99A3E] text-left transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#5C1624] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2B0A11]">
                      04. Pendaftaran Akun
                    </p>
                    <p className="text-[11px] text-[#755057] mt-0.5">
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
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#E6DDD0] hover:border-[#C99A3E] text-left transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-[#5C1624] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2B0A11]">
                      01. Pendataan Pemesanan
                    </p>
                    <p className="text-[11px] text-[#755057] mt-0.5">
                      Pilih menu, qty &amp; bayar
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('daftar-pesanan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#E6DDD0] hover:border-[#C99A3E] text-left transition-colors cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4 text-[#5C1624] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2B0A11]">
                      02. Data Pemesanan
                    </p>
                    <p className="text-[11px] text-[#755057] mt-0.5">
                      Lihat antrean pesanan
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('riwayat-pesanan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#E6DDD0] hover:border-[#C99A3E] text-left transition-colors cursor-pointer"
                >
                  <History className="w-4 h-4 text-[#5C1624] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2B0A11]">
                      03. Riwayat Pemesanan
                    </p>
                    <p className="text-[11px] text-[#755057] mt-0.5">
                      Lihat transaksi selesai
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('laporan')}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#E6DDD0] hover:border-[#C99A3E] text-left transition-colors cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4 text-[#5C1624] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2B0A11]">
                      04. Rekap Kas Harian
                    </p>
                    <p className="text-[11px] text-[#755057] mt-0.5">
                      Tunai, QRIS &amp; EDC shift
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Menu Terlaris Ringkas */}
          <div className="bg-white border border-[#E6DDD0] rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-[#2B0A11]">
                Menu Terlaris
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                className="text-xs font-semibold text-[#8F6314] hover:text-[#5C1624] cursor-pointer"
              >
                {isBos ? 'Detail Analisis' : 'Rekap Harian'}
              </button>
            </div>

            <div className="divide-y divide-[#E6DDD0]">
              {topMenus.map((item, idx) => (
                <div
                  key={item.nama}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-xs font-semibold text-[#8F6314] w-5 shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#E6DDD0] shrink-0">
                      <MenuPhoto
                        src={item.foto}
                        alt={item.nama}
                        kategori={item.kategori}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2B0A11] truncate">{item.nama}</p>
                      <p className="text-xs text-[#755057]">{item.kategori}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-xs font-semibold text-[#5C1624]">
                      {item.qty} porsi
                    </p>
                    <p className="font-mono-num text-xs text-[#755057]">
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
