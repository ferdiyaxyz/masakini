'use client';

import React, { useMemo, useState } from 'react';
import { Eye, History, Search, X } from 'lucide-react';
import { Order } from '../types/masakini';
import { formatDateIndo, formatRupiah } from '../utils/formatters';

interface RiwayatPemesananViewProps {
  orders: Order[];
}

export const RiwayatPemesananView: React.FC<RiwayatPemesananViewProps> = ({ orders }) => {
  const [filterScope, setFilterScope] = useState<'siap-saji' | 'semua'>('siap-saji');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      if (filterScope === 'siap-saji' && ord.status !== 'Siap Saji') return false;
      if (dateFilter && ord.tanggal !== dateFilter) return false;
      const q = searchQuery.toLowerCase();
      if (!q) return true;
      return (
        ord.kodePesanan.toLowerCase().includes(q) ||
        ord.namaPelanggan.toLowerCase().includes(q) ||
        ord.items.some((it) => it.nama.toLowerCase().includes(q))
      );
    });
  }, [orders, filterScope, dateFilter, searchQuery]);

  const totalNominal = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + o.totalHarga, 0),
    [filteredOrders]
  );

  const avgNominal =
    filteredOrders.length > 0 ? Math.round(totalNominal / filteredOrders.length) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B81B18] mb-1">
            Kasir · Melihat Riwayat Pemesanan
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#1C0A0A]">
            Riwayat Transaksi Pemesanan
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 bg-[#F5ECEA] border border-[#EBDAD6] rounded-lg">
            <button
              type="button"
              onClick={() => setFilterScope('siap-saji')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filterScope === 'siap-saji'
                  ? 'bg-[#B81B18] text-[#FBF8F6]'
                  : 'text-[#664848] hover:text-[#1C0A0A]'
              }`}
            >
              Pesanan Siap Saji
            </button>
            <button
              type="button"
              onClick={() => setFilterScope('semua')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filterScope === 'semua'
                  ? 'bg-[#B81B18] text-[#FBF8F6]'
                  : 'text-[#664848] hover:text-[#1C0A0A]'
              }`}
            >
              Semua Riwayat
            </button>
          </div>

          <input
            type="date"
            aria-label="Filter tanggal riwayat"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#DFC4BE] font-mono-num text-xs text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
          />

          <div className="relative">
            <Search className="w-4 h-4 text-[#664848] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode atau pelanggan..."
              className="pl-9 pr-3 py-1.5 w-48 rounded-lg bg-white border border-[#DFC4BE] text-xs text-[#1C0A0A] placeholder:text-[#664848] focus:outline-none focus:border-[#B81B18]"
            />
          </div>
        </div>
      </div>

      {/* 3-Column Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#EBDAD6] rounded-xl p-5">
          <p className="text-xs font-medium text-[#664848]">Jumlah Riwayat</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-1.5">
            {filteredOrders.length} transaksi
          </p>
        </div>
        <div className="bg-white border border-[#EBDAD6] rounded-xl p-5">
          <p className="text-xs font-medium text-[#664848]">Total Nilai Transaksi</p>
          <p className="font-mono-num text-2xl font-semibold text-[#B81B18] mt-1.5">
            {formatRupiah(totalNominal)}
          </p>
        </div>
        <div className="bg-white border border-[#EBDAD6] rounded-xl p-5">
          <p className="text-xs font-medium text-[#664848]">Rata-Rata per Pesanan</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1C0A0A] mt-1.5">
            {formatRupiah(avgNominal)}
          </p>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <History className="w-8 h-8 text-[#B81B18] mx-auto" />
            <p className="font-display text-lg font-semibold text-[#1C0A0A]">
              Tidak ada riwayat pemesanan ditemukan
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterScope('semua');
                setDateFilter('');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-[#B81B18] hover:underline cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EBDAD6] bg-[#FBF8F6] text-[11px] font-semibold text-[#664848]">
                  <th className="py-3.5 px-5">Kode &amp; Tanggal</th>
                  <th className="py-3.5 px-4">Pelanggan</th>
                  <th className="py-3.5 px-4">Ringkasan Menu</th>
                  <th className="py-3.5 px-4">Pembayaran</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Total</th>
                  <th className="py-3.5 px-5 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBDAD6] text-sm">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FBF8F6]/60 transition-colors">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <p className="font-mono-num text-xs font-semibold text-[#B81B18]">
                        {ord.kodePesanan}
                      </p>
                      <p className="font-mono-num text-xs text-[#664848] mt-0.5">
                        {formatDateIndo(ord.tanggal)} · {ord.waktu}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#1C0A0A]">{ord.namaPelanggan}</p>
                      <p className="text-xs text-[#664848]">Dicatat: {ord.dibuatOleh}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#1C0A0A] max-w-xs">
                      <p className="truncate">
                        {ord.items.map((i) => `${i.qty}× ${i.nama}`).join(', ')}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#664848] whitespace-nowrap">
                      {ord.metodePembayaran}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          ord.status === 'Siap Saji'
                            ? 'text-[#0F766E] font-semibold'
                            : 'text-[#B81B18] font-semibold'
                        }
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#1C0A0A] whitespace-nowrap">
                      {formatRupiah(ord.totalHarga)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EBDAD6] hover:border-[#B81B18] text-xs font-semibold text-[#B81B18] hover:bg-[#FBF8F6] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C0A0A]/55 backdrop-blur-[2px]">
          <div className="bg-white border border-[#EBDAD6] rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[#26090A] text-[#FBF8F6] flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">
                  Detail Riwayat · {selectedOrder.kodePesanan}
                </h3>
                <p className="text-xs text-[#F5D5D3]">
                  {formatDateIndo(selectedOrder.tanggal)} · {selectedOrder.waktu} WIB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Tutup detail riwayat"
                className="p-1 text-[#EBDAD6] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-[#FBF8F6] border border-[#EBDAD6]">
                <div>
                  <p className="text-[#664848]">Pelanggan</p>
                  <p className="font-semibold text-[#1C0A0A] mt-0.5">
                    {selectedOrder.namaPelanggan}
                  </p>
                </div>
                <div>
                  <p className="text-[#664848]">Metode Pembayaran</p>
                  <p className="font-semibold text-[#B81B18] mt-0.5">
                    {selectedOrder.metodePembayaran}
                  </p>
                </div>
                <div>
                  <p className="text-[#664848]">Status</p>
                  <p className="font-semibold text-[#15803D] mt-0.5">
                    {selectedOrder.status}
                  </p>
                </div>
                <div>
                  <p className="text-[#664848]">Kasir</p>
                  <p className="font-semibold text-[#1C0A0A] mt-0.5">
                    {selectedOrder.dibuatOleh}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#EBDAD6]">
                {selectedOrder.items.map((it) => (
                  <div key={it.menuId} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#1C0A0A]">
                        {it.qty}× {it.nama}
                      </p>
                      <p className="font-mono-num text-[#664848]">
                        @ {formatRupiah(it.hargaJual)}
                      </p>
                    </div>
                    <span className="font-mono-num font-semibold text-[#1C0A0A]">
                      {formatRupiah(it.hargaJual * it.qty)}
                    </span>
                  </div>
                ))}
              </div>

              {selectedOrder.catatan && selectedOrder.catatan !== '-' && (
                <div className="p-3 rounded-lg bg-[#FDECEB] border border-[#F5D5D3]/60 text-[#1C0A0A]">
                  <span className="font-semibold text-[#B81B18]">Catatan: </span>
                  {selectedOrder.catatan}
                </div>
              )}

              <div className="pt-3 border-t border-[#EBDAD6] flex items-center justify-between text-sm font-semibold">
                <span className="text-[#1C0A0A]">Total Pembayaran</span>
                <span className="font-mono-num text-lg text-[#B81B18]">
                  {formatRupiah(selectedOrder.totalHarga)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
