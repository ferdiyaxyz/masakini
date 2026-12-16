'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  Banknote,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileWarning,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { addDaysISO, monthRangeISO, todayISO } from '../utils/date';
import {
  ExpenseCategory,
  IngredientExpense,
  MenuCategory,
  MenuItem,
  Order,
  UserRole,
} from '../types/masakini';
import { formatDateIndo, formatRupiah } from '../utils/formatters';
import {
  downloadBukuPengeluaranExcel,
  downloadLaporanExcel,
} from '../utils/exportExcel';
import { BrandWatermark } from './BrandMark';

interface LaporanViewProps {
  role: UserRole;
  orders: Order[];
  menus: MenuItem[];
  expenses: IngredientExpense[];
  onAddExpense: (expense: IngredientExpense) => void;
  onDeleteExpense: (id: string) => void;
}

type PeriodPreset = 'hari-ini' | '7-hari' | 'bulan-ini' | 'kustom';
type ReportTab = 'penjualan' | 'pengeluaran';

export const LaporanView: React.FC<LaporanViewProps> = ({
  role,
  orders,
  menus,
  expenses,
  onAddExpense,
  onDeleteExpense,
}) => {
  const isBos = role === 'bos';
  const today = todayISO();
  const currentMonth = monthRangeISO(today);

  // Kasir shift date
  const [shiftDate, setShiftDate] = useState(today);

  // Bos period & report controls
  const [activeTab, setActiveTab] = useState<ReportTab>('penjualan');
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('bulan-ini');
  const [startDate, setStartDate] = useState(currentMonth.from);
  const [endDate, setEndDate] = useState(today);
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | MenuCategory>('Semua');
  const [menuSort, setMenuSort] = useState<'terlaris' | 'kurang-laku'>('terlaris');

  // Expense form state (Bos)
  const [expTanggal, setExpTanggal] = useState(today);
  const [expNama, setExpNama] = useState('');
  const [expKategori, setExpKategori] = useState<ExpenseCategory>('Bahan Baku');
  const [expJumlah, setExpJumlah] = useState('');
  const [expBiaya, setExpBiaya] = useState('');
  const [expCatatan, setExpCatatan] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportingExpenses, setExportingExpenses] = useState(false);

  // Resolve date range based on role
  const dateRange = useMemo(() => {
    if (!isBos) {
      return { from: shiftDate, to: shiftDate };
    }
    if (periodPreset === 'hari-ini') {
      return { from: today, to: today };
    }
    if (periodPreset === '7-hari') {
      return { from: addDaysISO(today, -6), to: today };
    }
    if (periodPreset === 'bulan-ini') {
      return monthRangeISO(today);
    }
    return { from: startDate, to: endDate };
  }, [isBos, shiftDate, periodPreset, startDate, endDate, today]);

  // Filter orders by period
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (dateRange.from && o.tanggal < dateRange.from) return false;
      if (dateRange.to && o.tanggal > dateRange.to) return false;
      return true;
    });
  }, [orders, dateRange]);

  // Filter expenses by period (Bos)
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (dateRange.from && e.tanggal < dateRange.from) return false;
      if (dateRange.to && e.tanggal > dateRange.to) return false;
      return true;
    });
  }, [expenses, dateRange]);

  // Rekap penerimaan kas tunai
  const paymentBreakdown = useMemo(() => {
    const total = filteredOrders.reduce((sum, ord) => sum + ord.totalHarga, 0);
    return {
      Tunai: { count: filteredOrders.length, total },
    };
  }, [filteredOrders]);

  // Compute category-aware sales & HPP figures
  const summaryStats = useMemo(() => {
    let totalPenjualan = 0;
    let totalHpp = 0;
    let totalPorsi = 0;

    for (const ord of filteredOrders) {
      for (const item of ord.items) {
        if (categoryFilter === 'Semua' || item.kategori === categoryFilter) {
          totalPenjualan += item.hargaJual * item.qty;
          totalHpp += item.hpp * item.qty;
          totalPorsi += item.qty;
        }
      }
    }

    const selisihHpp = totalPenjualan - totalHpp;
    const totalPengeluaranBahan = filteredExpenses.reduce((s, e) => s + e.biaya, 0);
    const labaSetelahBahan = totalPenjualan - totalPengeluaranBahan;

    return {
      jumlahPesanan: filteredOrders.length,
      totalPorsi,
      totalPenjualan,
      totalHpp,
      selisihHpp,
      totalPengeluaranBahan,
      labaSetelahBahan,
    };
  }, [filteredOrders, filteredExpenses, categoryFilter]);

  // Menu performance ranking
  const menuPerformance = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        kode: string;
        nama: string;
        kategori: MenuCategory;
        qty: number;
        omzet: number;
        hpp: number;
        selisih: number;
      }
    >();

    if (isBos) {
      for (const m of menus) {
        if (categoryFilter === 'Semua' || m.kategori === categoryFilter) {
          map.set(m.id, {
            id: m.id,
            kode: m.kode,
            nama: m.nama,
            kategori: m.kategori,
            qty: 0,
            omzet: 0,
            hpp: 0,
            selisih: 0,
          });
        }
      }
    }

    for (const ord of filteredOrders) {
      for (const item of ord.items) {
        if (categoryFilter !== 'Semua' && item.kategori !== categoryFilter) continue;
        const current = map.get(item.menuId) || {
          id: item.menuId,
          kode: item.kode,
          nama: item.nama,
          kategori: item.kategori,
          qty: 0,
          omzet: 0,
          hpp: 0,
          selisih: 0,
        };
        current.qty += item.qty;
        current.omzet += item.hargaJual * item.qty;
        current.hpp += item.hpp * item.qty;
        current.selisih = current.omzet - current.hpp;
        map.set(item.menuId, current);
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) =>
      menuSort === 'terlaris' ? b.qty - a.qty || b.omzet - a.omzet : a.qty - b.qty || a.omzet - b.omzet
    );
    return list;
  }, [isBos, menus, filteredOrders, categoryFilter, menuSort]);

  const maxQty = Math.max(1, ...menuPerformance.map((m) => m.qty));

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numericBiaya = Math.max(0, Number(expBiaya) || 0);
    if (!expNama.trim() || numericBiaya <= 0) return;

    const newExp: IngredientExpense = {
      id: `exp-${Date.now()}`,
      tanggal: expTanggal || today,
      namaBahan: expNama.trim(),
      kategori: expKategori,
      jumlahSatuan: expJumlah.trim() || '1 unit',
      biaya: numericBiaya,
      catatan: expCatatan.trim() || '-',
    };

    onAddExpense(newExp);
    setExpNama('');
    setExpJumlah('');
    setExpBiaya('');
    setExpCatatan('');
    setFeedbackMsg(`Pengeluaran "${newExp.namaBahan}" berhasil dicatat`);
  };

  const handleExportExcel = async () => {
    if (exporting) return;
    setExporting(true);
    setExportError('');
    try {
      await downloadLaporanExcel({
        role,
        dateRange,
        categoryFilter,
        orders: filteredOrders,
        expenses: filteredExpenses,
        menuPerformance,
        paymentBreakdown,
        summaryStats,
      });
    } catch (err) {
      console.error('Gagal mengunduh file Excel', err);
      setExportError('Gagal membuat file Laporan Keuangan Excel. Silakan coba kembali.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportExpensesExcel = async () => {
    if (exportingExpenses) return;
    setExportingExpenses(true);
    setExportError('');
    try {
      await downloadBukuPengeluaranExcel({
        dateRange,
        expenses: filteredExpenses,
        totalPenjualanPeriode: summaryStats.totalPenjualan,
      });
    } catch (err) {
      console.error('Gagal mengunduh Buku Pengeluaran Excel', err);
      setExportError('Gagal membuat file Buku Pengeluaran Excel. Silakan coba kembali.');
    } finally {
      setExportingExpenses(false);
    }
  };

  // Tampilan Kasir: rekap kas & setoran harian tanpa data HPP atau margin
  if (!isBos) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#B81B18] mb-1">
              Kasir · Rekap Kas &amp; Setoran Shift Harian
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#1C0A0A]">
              Rekap Kas Harian
            </h2>
            <p className="text-xs text-[#664848] mt-1">
              Cocokkan uang tunai di laci kasir dengan transaksi tercatat sebelum tutup shift.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="date"
              aria-label="Tanggal shift kasir"
              value={shiftDate}
              onChange={(e) => setShiftDate(e.target.value)}
              className="min-h-10 px-3 py-1.5 rounded-lg bg-white border border-[#DFC4BE] font-mono-num text-xs text-[#1C0A0A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B81B18] focus:border-[#B81B18]"
            />

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredOrders.length === 0 || exporting}
              className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5ECEA] active:bg-[#EBDAD6] border border-[#DFC4BE] text-xs font-semibold text-[#1C0A0A] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              {exporting ? (
                <>
                  <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin text-[#B81B18]" />
                  <span>Menyiapkan Excel...</span>
                </>
              ) : (
                <>
                  <Download aria-hidden="true" className="w-3.5 h-3.5 text-[#B81B18]" />
                  <span>Unduh Rekap Excel (.xlsx)</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="masakini-brand-surface text-white border border-[#D5211E]/35 rounded-xl p-5 relative overflow-hidden shadow-xs">
            <BrandWatermark
              tone="white"
              className="absolute -right-6 -bottom-8 w-28 h-28 opacity-[0.1] -rotate-6"
            />
            <div className="relative z-10 flex items-center justify-between">
              <p className="text-xs font-medium text-[#F5D5D3]">Setoran Tunai Shift</p>
              <Banknote aria-hidden="true" className="w-4 h-4 text-[#F5D5D3]" />
            </div>
            <p className="relative z-10 font-mono-num text-2xl font-semibold text-white mt-2">
              {formatRupiah(paymentBreakdown.Tunai.total)}
            </p>
            <p className="relative z-10 text-xs text-[#F5D5D3]/90 mt-2 tabular-nums">
              {paymentBreakdown.Tunai.count} transaksi tunai tercatat
            </p>
          </div>

          <div className="bg-white border border-[#EBDAD6] rounded-xl p-5">
            <p className="text-xs font-medium text-[#664848]">Total Porsi Terjual</p>
            <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
              {summaryStats.totalPorsi}
            </p>
            <p className="text-xs text-[#664848] mt-2 tabular-nums">
              Akumulasi makanan &amp; minuman shift
            </p>
          </div>

          <div className="bg-white border border-[#EBDAD6] rounded-xl p-5">
            <p className="text-xs font-medium text-[#664848]">Pesanan Selesai Shift</p>
            <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
              {filteredOrders.filter((o) => o.status === 'Selesai').length}
            </p>
            <p className="text-xs text-[#664848] mt-2 tabular-nums">
              Dari {summaryStats.jumlahPesanan} pesanan pada tanggal ini
            </p>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="bg-white border border-[#EBDAD6] rounded-xl p-12 text-center space-y-3">
            <FileWarning className="w-8 h-8 text-[#B81B18] mx-auto" />
            <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
              Tidak ada data pada tanggal ini
            </h3>
            <p className="text-xs text-[#664848]">
              Belum ada transaksi tercatat pada{' '}
              <span className="font-mono-num">{formatDateIndo(shiftDate)}</span>.
            </p>
            <button
              type="button"
              onClick={() => setShiftDate(today)}
              className="px-4 py-2 rounded-lg bg-[#B81B18] text-[#FBF8F6] text-xs font-semibold cursor-pointer"
            >
              Kembali ke Hari Ini
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Menu Porsi Terjual (Shift Ini) */}
            <div className="lg:col-span-5 bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#EBDAD6]">
                <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                  Porsi Terjual Shift Ini
                </h3>
                <p className="text-xs text-[#664848]">
                  Ringkasan item terjual pada {formatDateIndo(shiftDate)}
                </p>
              </div>
              <div className="divide-y divide-[#EBDAD6]">
                {menuPerformance.map((item, idx) => (
                  <div
                    key={item.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C0A0A] truncate">
                        <span className="font-mono-num text-xs text-[#B81B18] mr-2">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {item.nama}
                      </p>
                      <p className="text-xs text-[#664848]">
                        {item.kode} · {item.kategori}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-num text-xs font-semibold text-[#B81B18]">
                        {item.qty} porsi
                      </p>
                      <p className="font-mono-num text-[11px] text-[#664848]">
                        {formatRupiah(item.omzet)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shift Transaction Table */}
            <div className="lg:col-span-7 bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#EBDAD6]">
                <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                  Rincian Transaksi Shift
                </h3>
                <p className="text-xs text-[#664848]">
                  Daftar pembayaran masuk tanggal {formatDateIndo(shiftDate)}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EBDAD6] bg-[#FBF8F6] text-[11px] font-semibold text-[#664848]">
                      <th className="py-3 px-5">Kode &amp; Waktu</th>
                      <th className="py-3 px-4">Pelanggan</th>
                      <th className="py-3 px-4">Metode Bayar</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBDAD6] text-xs">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#FBF8F6]/60">
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-mono-num font-semibold text-[#B81B18]">
                            {ord.kodePesanan}
                          </p>
                          <p className="font-mono-num text-[#664848]">{ord.waktu} WIB</p>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#1C0A0A]">
                          {ord.namaPelanggan}
                        </td>
                        <td className="py-3.5 px-4 text-[#1C0A0A] whitespace-nowrap">
                          {ord.metodePembayaran}
                        </td>
                        <td className="py-3.5 px-4 text-[#664848] whitespace-nowrap">
                          {ord.status}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-num font-semibold text-[#1C0A0A] whitespace-nowrap">
                          {formatRupiah(ord.totalHarga)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // BOS VIEW: LAPORAN KEUANGAN LENGKAP (HPP, MARGIN, BAHAN, METODE BAYAR)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Header & Period Filter */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B81B18] mb-1">
            Bos · Laporan Keuangan, Selisih HPP &amp; Pengeluaran Bahan
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#1C0A0A]">
            Laporan Keuangan &amp; Performa Menu
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center p-1 bg-[#F5ECEA] border border-[#EBDAD6] rounded-lg">
            {(
              [
                { id: 'hari-ini', label: 'Hari Ini' },
                { id: '7-hari', label: '7 Hari' },
                { id: 'bulan-ini', label: 'Bulan Ini' },
                { id: 'kustom', label: 'Pilih Tanggal' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodPreset(p.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  periodPreset === p.id
                    ? 'bg-[#B81B18] text-[#FBF8F6]'
                    : 'text-[#664848] hover:text-[#1C0A0A]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {periodPreset === 'kustom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Dari tanggal"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DFC4BE] font-mono-num text-xs text-[#1C0A0A]"
              />
              <span className="text-xs text-[#664848]">s/d</span>
              <input
                type="date"
                aria-label="Sampai tanggal"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DFC4BE] font-mono-num text-xs text-[#1C0A0A]"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={(filteredOrders.length === 0 && filteredExpenses.length === 0) || exporting}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5ECEA] active:bg-[#EBDAD6] border border-[#DFC4BE] text-xs font-semibold text-[#1C0A0A] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            {exporting ? (
              <>
                <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin text-[#B81B18]" />
                <span>Menyiapkan Laporan...</span>
              </>
            ) : (
              <>
                <Download aria-hidden="true" className="w-3.5 h-3.5 text-[#B81B18]" />
                <span>Unduh Laporan Keuangan (.xlsx)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportExpensesExcel}
            disabled={filteredExpenses.length === 0 || exportingExpenses}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] active:bg-[#EBDAD6] border border-[#D5211E]/65 text-xs font-semibold text-[#B81B18] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            {exportingExpenses ? (
              <>
                <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin text-[#B81B18]" />
                <span>Menyiapkan Buku...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet aria-hidden="true" className="w-3.5 h-3.5 text-[#B81B18]" />
                <span>Unduh Buku Pengeluaran (.xlsx)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 4-Column Financial Profit KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EBDAD6] rounded-xl p-5">
          <p className="text-xs font-medium text-[#664848]">Total Penjualan</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
            {formatRupiah(summaryStats.totalPenjualan)}
          </p>
          <p className="text-xs text-[#664848] mt-2 tabular-nums">
            {summaryStats.jumlahPesanan} pesanan tunai · {summaryStats.totalPorsi} porsi
          </p>
        </div>

        <div className="bg-white border border-[#EBDAD6] rounded-xl p-5">
          <p className="text-xs font-medium text-[#664848]">Total HPP Terjual</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-2">
            {formatRupiah(summaryStats.totalHpp)}
          </p>
          <p className="text-xs text-[#664848] mt-2">Akumulasi modal per menu</p>
        </div>

        <div className="bg-white border border-[#EBDAD6] rounded-xl p-5">
          <p className="text-xs font-medium text-[#664848]">Selisih HPP &amp; Penjualan</p>
          <p className="font-mono-num text-2xl font-semibold text-[#B81B18] mt-2">
            {formatRupiah(summaryStats.selisihHpp)}
          </p>
          <p className="text-xs text-[#B81B18] font-medium mt-2 tabular-nums">
            Margin kotor{' '}
            {summaryStats.totalPenjualan > 0
              ? Math.round((summaryStats.selisihHpp / summaryStats.totalPenjualan) * 100)
              : 0}
            %
          </p>
        </div>

        <div className="masakini-brand-surface text-white border border-[#D5211E]/35 rounded-xl p-5 relative overflow-hidden shadow-xs">
          <BrandWatermark
            tone="white"
            className="absolute -right-6 -bottom-8 w-28 h-28 opacity-[0.1] -rotate-6"
          />
          <p className="relative z-10 text-xs font-medium text-[#F5D5D3]">
            Arus Bersih (Omzet − Belanja Bahan)
          </p>
          <p className="relative z-10 font-mono-num text-2xl font-semibold text-white mt-2">
            {formatRupiah(summaryStats.labaSetelahBahan)}
          </p>
          <p className="relative z-10 text-xs text-[#F5D5D3]/90 mt-2 font-mono-num">
            Belanja bahan: {formatRupiah(summaryStats.totalPengeluaranBahan)}
          </p>
        </div>
      </div>

      {/* Sub-view Switcher: Penjualan & Menu vs Pengeluaran Bahan */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EBDAD6] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('penjualan')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'penjualan'
                ? 'bg-[#B81B18] text-[#FBF8F6]'
                : 'bg-white border border-[#EBDAD6] text-[#664848] hover:text-[#1C0A0A]'
            }`}
          >
            Laporan Penjualan &amp; Menu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pengeluaran')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'pengeluaran'
                ? 'bg-[#B81B18] text-[#FBF8F6]'
                : 'bg-white border border-[#EBDAD6] text-[#664848] hover:text-[#1C0A0A]'
            }`}
          >
            Pencatatan Pengeluaran Bahan ({filteredExpenses.length})
          </button>
        </div>

        {activeTab === 'penjualan' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center p-1 bg-[#F5ECEA] border border-[#EBDAD6] rounded-lg">
              {(['Semua', 'Makanan', 'Minuman'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-white text-[#1C0A0A]'
                      : 'text-[#664848] hover:text-[#1C0A0A]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setMenuSort((prev) => (prev === 'terlaris' ? 'kurang-laku' : 'terlaris'))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DFC4BE] hover:border-[#B81B18] text-xs font-semibold text-[#1C0A0A] cursor-pointer whitespace-nowrap"
            >
              <ArrowDownUp className="w-3.5 h-3.5 text-[#B81B18]" />
              <span>
                Urutkan: {menuSort === 'terlaris' ? 'Menu Terlaris' : 'Menu Kurang Laku'}
              </span>
            </button>
          </div>
        )}
      </div>

      {exportError && (
        <div
          role="alert"
          className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#FDF2F2] border border-[#9E2A2B]/30 text-[#7A1C1D] text-xs font-semibold"
        >
          <span className="flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="w-4 h-4 text-[#9E2A2B]" />
            {exportError}
          </span>
          <button
            type="button"
            onClick={() => setExportError('')}
            aria-label="Tutup pesan kesalahan"
            className="text-[#7A1C1D] cursor-pointer"
          >
            <X aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>
      )}

      {feedbackMsg && (
        <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#F0FDF4] border border-[#15803D]/25 text-[#14532D] text-xs font-semibold">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
            {feedbackMsg}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMsg('')}
            aria-label="Tutup pesan"
            className="text-[#14532D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tab 1: Penjualan & Performa Menu */}
      {activeTab === 'penjualan' && (
        <>
          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#EBDAD6] rounded-xl p-12 text-center space-y-3">
              <FileWarning className="w-8 h-8 text-[#B81B18] mx-auto" />
              <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                Tidak ada data pada periode ini
              </h3>
              <p className="text-xs text-[#664848] max-w-md mx-auto">
                Tidak ditemukan transaksi penjualan antara{' '}
                <span className="font-mono-num">{formatDateIndo(dateRange.from)}</span> hingga{' '}
                <span className="font-mono-num">{formatDateIndo(dateRange.to)}</span>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPeriodPreset('bulan-ini');
                  setCategoryFilter('Semua');
                }}
                className="px-4 py-2 rounded-lg bg-[#B81B18] text-[#FBF8F6] text-xs font-semibold cursor-pointer"
              >
                Tampilkan Periode Bulan Ini
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Menu Performance Ranking */}
              <div className="lg:col-span-6 bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EBDAD6] flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                      {menuSort === 'terlaris' ? 'Peringkat Menu Terlaris' : 'Menu Kurang Laku'}
                    </h3>
                    <p className="text-xs text-[#664848]">
                      Perbandingan porsi terjual, omzet, dan selisih HPP
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#EBDAD6]">
                  {menuPerformance.map((item, idx) => {
                    const widthPct = Math.round((item.qty / maxQty) * 100);
                    return (
                      <div key={item.id} className="px-6 py-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1C0A0A] truncate">
                              <span className="font-mono-num text-xs text-[#B81B18] mr-2">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              {item.nama}
                            </p>
                            <p className="text-xs text-[#664848] mt-0.5">
                              {item.kode} · {item.kategori}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="font-mono-num text-xs font-semibold text-[#B81B18]">
                              {item.qty} porsi
                            </p>
                            <p className="font-mono-num text-[11px] text-[#664848]">
                              Selisih {formatRupiah(item.selisih)}
                            </p>
                          </div>
                        </div>

                        <div className="h-1.5 w-full bg-[#F5ECEA] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#B81B18] rounded-full transition-all duration-300"
                            style={{ width: `${item.qty === 0 ? 0 : Math.max(4, widthPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Period Transaction Table */}
              <div className="lg:col-span-6 bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EBDAD6]">
                  <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                    Rekap Transaksi Periode
                  </h3>
                  <p className="text-xs text-[#664848]">
                    {formatDateIndo(dateRange.from)} s/d {formatDateIndo(dateRange.to)}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#EBDAD6] bg-[#FBF8F6] text-[11px] font-semibold text-[#664848]">
                        <th className="py-3 px-5">Kode &amp; Tanggal</th>
                        <th className="py-3 px-4">Pelanggan</th>
                        <th className="py-3 px-4 text-right">Penjualan</th>
                        <th className="py-3 px-5 text-right">Selisih HPP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBDAD6] text-xs">
                      {filteredOrders.map((ord) => {
                        const selisih = ord.totalHarga - ord.totalHpp;
                        return (
                          <tr key={ord.id} className="hover:bg-[#FBF8F6]/60">
                            <td className="py-3.5 px-5 whitespace-nowrap">
                              <p className="font-mono-num font-semibold text-[#B81B18]">
                                {ord.kodePesanan}
                              </p>
                              <p className="font-mono-num text-[#664848]">
                                {formatDateIndo(ord.tanggal)}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#1C0A0A]">{ord.namaPelanggan}</p>
                              <p className="text-[#664848]">
                                {ord.metodePembayaran} · {ord.status}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num font-medium text-[#1C0A0A] whitespace-nowrap">
                              {formatRupiah(ord.totalHarga)}
                            </td>
                            <td className="py-3.5 px-5 text-right font-mono-num font-semibold text-[#B81B18] whitespace-nowrap">
                              {formatRupiah(selisih)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Tab 2: Pencatatan Pengeluaran Bahan */}
      {activeTab === 'pengeluaran' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Catat Pengeluaran Bahan */}
          <div className="lg:col-span-5 bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
            <div className="px-6 py-4 masakini-brand-surface text-white relative overflow-hidden">
              <BrandWatermark
                tone="white"
                className="absolute -right-6 -bottom-10 w-28 h-28 opacity-[0.11] -rotate-6"
              />
              <h3 className="relative z-10 font-display text-lg font-semibold">
                Catat Pengeluaran Bahan
              </h3>
              <p className="relative z-10 text-xs text-[#F5D5D3]">
                Pembelian bahan baku, bumbu, susu, dan kemasan dapur
              </p>
            </div>

            <form onSubmit={handleAddExpense} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="exp-tanggal"
                    className="block text-xs font-semibold text-[#1C0A0A] mb-1"
                  >
                    Tanggal Belanja
                  </label>
                  <input
                    id="exp-tanggal"
                    type="date"
                    required
                    value={expTanggal}
                    onChange={(e) => setExpTanggal(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] font-mono-num text-xs text-[#1C0A0A] focus:border-[#B81B18]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="exp-kategori"
                    className="block text-xs font-semibold text-[#1C0A0A] mb-1"
                  >
                    Kategori
                  </label>
                  <select
                    id="exp-kategori"
                    value={expKategori}
                    onChange={(e) => setExpKategori(e.target.value as ExpenseCategory)}
                    className="w-full min-h-10 px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-xs text-[#1C0A0A] focus:border-[#B81B18]"
                  >
                    <option value="Bahan Baku">Bahan Baku</option>
                    <option value="Bumbu & Rempah">Bumbu &amp; Rempah</option>
                    <option value="Minuman & Susu">Minuman &amp; Susu</option>
                    <option value="Kemasan & Gas">Kemasan &amp; Gas</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="exp-nama"
                  className="block text-xs font-semibold text-[#1C0A0A] mb-1"
                >
                  Nama Bahan / Item Belanja <span className="text-[#9E2A2B]">*</span>
                </label>
                <input
                  id="exp-nama"
                  type="text"
                  required
                  value={expNama}
                  onChange={(e) => setExpNama(e.target.value)}
                  placeholder="Contoh: Daging Sapi Segar / Gula Aren"
                  className="w-full min-h-10 px-3.5 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="exp-jumlah"
                    className="block text-xs font-semibold text-[#1C0A0A] mb-1"
                  >
                    Jumlah &amp; Satuan
                  </label>
                  <input
                    id="exp-jumlah"
                    type="text"
                    value={expJumlah}
                    onChange={(e) => setExpJumlah(e.target.value)}
                    placeholder="Contoh: 3 kg / 2 liter"
                    className="w-full min-h-10 px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-xs text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="exp-biaya"
                    className="block text-xs font-semibold text-[#1C0A0A] mb-1"
                  >
                    Nominal Biaya (Rp) <span className="text-[#9E2A2B]">*</span>
                  </label>
                  <input
                    id="exp-biaya"
                    type="number"
                    required
                    min={500}
                    step={500}
                    value={expBiaya}
                    onChange={(e) => setExpBiaya(e.target.value)}
                    placeholder="150000"
                    className="w-full min-h-10 px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] font-mono-num text-xs text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="exp-catatan"
                  className="block text-xs font-semibold text-[#1C0A0A] mb-1"
                >
                  Catatan Pemasok / Keterangan
                </label>
                <input
                  id="exp-catatan"
                  type="text"
                  value={expCatatan}
                  onChange={(e) => setExpCatatan(e.target.value)}
                  placeholder="Contoh: Pasar Parigi, tunai"
                  className="w-full min-h-10 px-3.5 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-xs text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-11 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#B81B18] hover:bg-[#26090A] active:bg-[#1C0A0A] text-[#FBF8F6] text-xs font-semibold border border-[#D5211E]/40 cursor-pointer"
              >
                <Plus aria-hidden="true" className="w-4 h-4 text-[#F5D5D3]" />
                <span>Simpan Pengeluaran Bahan</span>
              </button>
            </form>
          </div>

          {/* Ledger Table of Expenses */}
          <div className="lg:col-span-7 bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EBDAD6] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                  Buku Pengeluaran Bahan
                </h3>
                <p className="text-xs text-[#664848]">
                  Total periode terpilih:{' '}
                  <span className="font-mono-num font-semibold text-[#B81B18]">
                    {formatRupiah(summaryStats.totalPengeluaranBahan)}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportExpensesExcel}
                disabled={filteredExpenses.length === 0 || exportingExpenses}
                className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B81B18] hover:bg-[#26090A] active:bg-[#1C0A0A] text-[#FBF8F6] text-xs font-semibold border border-[#D5211E]/40 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                {exportingExpenses ? (
                  <>
                    <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin text-[#F5D5D3]" />
                    <span>Menyiapkan Buku...</span>
                  </>
                ) : (
                  <>
                    <Download aria-hidden="true" className="w-3.5 h-3.5 text-[#F5D5D3]" />
                    <span>Unduh Buku Pengeluaran (.xlsx)</span>
                  </>
                )}
              </button>
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#664848]">
                Belum ada catatan pengeluaran bahan pada periode ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EBDAD6] bg-[#FBF8F6] text-[11px] font-semibold text-[#664848]">
                      <th className="py-3 px-5">Tanggal</th>
                      <th className="py-3 px-4">Bahan &amp; Kategori</th>
                      <th className="py-3 px-4">Jumlah</th>
                      <th className="py-3 px-4 text-right">Biaya</th>
                      <th className="py-3 px-5 text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBDAD6] text-xs">
                    {filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-[#FBF8F6]/60">
                        <td className="py-3.5 px-5 font-mono-num text-[#664848] whitespace-nowrap">
                          {formatDateIndo(exp.tanggal)}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#1C0A0A]">{exp.namaBahan}</p>
                          <p className="text-[#664848]">
                            {exp.kategori}
                            {exp.catatan && exp.catatan !== '-' ? ` · ${exp.catatan}` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-[#1C0A0A] whitespace-nowrap">
                          {exp.jumlahSatuan}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#B81B18] whitespace-nowrap">
                          {formatRupiah(exp.biaya)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteExpense(exp.id);
                              setFeedbackMsg(`Catatan "${exp.namaBahan}" dihapus`);
                            }}
                            aria-label={`Hapus pengeluaran ${exp.namaBahan}`}
                            className="p-1.5 rounded-lg border border-[#EBDAD6] text-[#9E2A2B] hover:bg-[#FDF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
