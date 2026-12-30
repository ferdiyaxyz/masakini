'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Edit3,
  Eye,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  UserRole,
} from '../types/masakini';
import { formatDateIndo, formatRupiah } from '../utils/formatters';

interface DataPemesananViewProps {
  role: UserRole;
  orders: Order[];
  menus: MenuItem[];
  onUpdateOrder: (id: string, updated: Partial<Order>) => void;
  onDeleteOrder: (id: string) => void;
}

const STATUS_OPTIONS: OrderStatus[] = ['Diproses', 'Siap Saji'];

export const DataPemesananView: React.FC<DataPemesananViewProps> = ({
  role,
  orders,
  menus,
  onUpdateOrder,
  onDeleteOrder,
}) => {
  const isBos = role === 'bos';
  const isChef = role === 'chef';

  const [statusFilter, setStatusFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Read-only detail modal (Kasir)
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);

  // Edit modal state (Bos only)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editCustomer, setEditCustomer] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<OrderStatus>('Diproses');
  const [editItems, setEditItems] = useState<OrderItem[]>([]);

  // Delete confirm state (Bos only)
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      if (isChef && ord.status !== 'Diproses') return false;
      const matchStatus = isChef || statusFilter === 'Semua' || ord.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchQuery =
        ord.kodePesanan.toLowerCase().includes(q) ||
        ord.namaPelanggan.toLowerCase().includes(q) ||
        ord.items.some((i) => i.nama.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [orders, isChef, statusFilter, searchQuery]);

  const readyToServeCount = useMemo(
    () => orders.filter((o) => o.status === 'Siap Saji').length,
    [orders]
  );

  const openEditModal = (order: Order) => {
    setEditingOrder(order);
    setEditCustomer(order.namaPelanggan);
    setEditNotes(order.catatan === '-' ? '' : order.catatan);
    setEditStatus(order.status);
    setEditItems(order.items.map((i) => ({ ...i })));
  };

  const handleEditItemQty = (menuId: string, delta: number) => {
    setEditItems((prev) =>
      prev
        .map((i) => (i.menuId === menuId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const handleAddMenuToEdit = (menuId: string) => {
    const found = menus.find((m) => m.id === menuId);
    if (!found) return;
    setEditItems((prev) => {
      const exists = prev.find((i) => i.menuId === found.id);
      if (exists) {
        return prev.map((i) =>
          i.menuId === found.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          menuId: found.id,
          kode: found.kode,
          nama: found.nama,
          kategori: found.kategori,
          hargaJual: found.hargaJual,
          hpp: found.hpp,
          qty: 1,
        },
      ];
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder || !editCustomer.trim() || editItems.length === 0) return;

    const totalHarga = editItems.reduce((s, i) => s + i.hargaJual * i.qty, 0);
    const totalHpp = editItems.reduce((s, i) => s + i.hpp * i.qty, 0);

    onUpdateOrder(editingOrder.id, {
      namaPelanggan: editCustomer.trim(),
      catatan: editNotes.trim() || '-',
      status: editStatus,
      items: editItems,
      totalHarga,
      totalHpp,
    });

    setFeedbackMsg(`Daftar pesanan terbaru diperbarui (${editingOrder.kodePesanan})`);
    setEditingOrder(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingOrder) return;
    const code = deletingOrder.kodePesanan;
    onDeleteOrder(deletingOrder.id);
    setDeletingOrder(null);
    setFeedbackMsg(`Pesanan ${code} berhasil dihapus`);
  };

  // Close active dialog when pressing Escape
  useEffect(() => {
    if (!viewingOrder && !editingOrder && !deletingOrder) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setViewingOrder(null);
        setEditingOrder(null);
        setDeletingOrder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewingOrder, editingOrder, deletingOrder]);

  const getStatusTextStyle = (status: OrderStatus) => {
    switch (status) {
      case 'Diproses':
        return 'text-[#B81B18] font-semibold';
      case 'Siap Saji':
        return 'text-[#0F766E] font-semibold';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B81B18] mb-1">
            {isBos
              ? 'Bos · Mengelola Data Pemesanan'
              : isChef
                ? 'Chef · Antrean Dapur'
                : 'Kasir · Data & Status Pemesanan'}
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#1C0A0A]">
            {isBos
              ? 'Kelola Data Pemesanan'
              : isChef
                ? 'Pesanan Sedang Diproses'
                : 'Daftar Data Pemesanan'}
          </h2>
          {!isBos && (
            <p className="text-xs text-[#664848] mt-1">
              {isChef
                ? 'Menampilkan pesanan berstatus Diproses. Tandai Siap Saji setelah selesai dimasak agar kembali tampil di Kasir.'
                : 'Pantau pesanan masuk dan perbarui status penyajian pelanggan. Pesanan Siap Saji dari Chef siap disajikan dan diselesaikan.'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isChef && (
            <div className="flex flex-wrap items-center p-1 bg-[#F5ECEA] border border-[#EBDAD6] rounded-lg">
              {(['Semua', ...STATUS_OPTIONS] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-9 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#B81B18] text-[#FBF8F6]'
                      : 'text-[#664848] hover:text-[#1C0A0A] hover:bg-[#EBDAD6]/60'
                  }`}
                >
                  {st}
                  {st === 'Siap Saji' && readyToServeCount > 0 ? ` (${readyToServeCount})` : ''}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#664848] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              aria-label="Cari kode pesanan atau nama pelanggan"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode atau pelanggan..."
              className="min-h-11 pl-9 pr-3 py-2 w-56 rounded-lg bg-white border border-[#DFC4BE] text-xs text-[#1C0A0A] placeholder:text-[#664848]/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B81B18] focus:border-[#B81B18]"
            />
          </div>
        </div>
      </div>

      {!isBos && !isChef && readyToServeCount > 0 && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/35 text-[#134E4A]"
        >
          <div className="flex items-start gap-2.5">
            <BellRing className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="text-xs font-semibold text-[#0F766E]">
                {readyToServeCount} pesanan sudah Siap Saji dari Chef dan siap diserahkan ke pelanggan
              </p>
              <p className="text-[#115E59] mt-0.5">
                Pesanan yang sudah selesai dimasak oleh Chef otomatis tampil kembali di daftar ini.
              </p>
            </div>
          </div>
          {statusFilter !== 'Siap Saji' && (
            <button
              type="button"
              onClick={() => setStatusFilter('Siap Saji')}
              className="px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-center"
            >
              Tampilkan Siap Saji ({readyToServeCount})
            </button>
          )}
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
            className="text-[#14532D] hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-[#1C0A0A]">
              {isChef
                ? searchQuery
                  ? 'Tidak ada pesanan diproses yang sesuai pencarian'
                  : 'Tidak ada pesanan yang sedang diproses saat ini'
                : 'Tidak ada data pemesanan yang sesuai filter'}
            </p>
            {(!isChef || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('Semua');
                  setSearchQuery('');
                }}
                className="mt-2 text-xs font-semibold text-[#B81B18] hover:underline cursor-pointer"
              >
                {isChef ? 'Reset Pencarian' : 'Tampilkan Semua Pesanan'}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EBDAD6] bg-[#FBF8F6] text-[11px] font-semibold text-[#664848]">
                  <th className="py-3.5 px-5">Kode &amp; Waktu</th>
                  <th className="py-3.5 px-4">Pelanggan</th>
                  <th className="py-3.5 px-4">Rincian Item</th>
                  <th className="py-3.5 px-4">Status Pesanan</th>
                  {!isChef && <th className="py-3.5 px-4 text-right">Total</th>}
                  <th className="py-3.5 px-5 text-right">
                    {isBos ? 'Kelola' : isChef ? 'Aksi' : 'Detail'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBDAD6] text-sm">
                {filteredOrders.map((ord) => (
                  <tr
                    key={ord.id}
                    className={`transition-colors align-top ${
                      !isChef && ord.status === 'Siap Saji'
                        ? 'bg-[#F0FDFA]/80 hover:bg-[#CCFBF1]/40'
                        : 'hover:bg-[#FBF8F6]/60'
                    }`}
                  >
                    <td className="py-4 px-5 whitespace-nowrap">
                      <p className="font-mono-num text-xs font-semibold text-[#B81B18]">
                        {ord.kodePesanan}
                      </p>
                      <p className="font-mono-num text-xs text-[#664848] mt-0.5">
                        {formatDateIndo(ord.tanggal)} · {ord.waktu}
                      </p>
                    </td>

                    <td className="py-4 px-4">
                      <p className="font-semibold text-[#1C0A0A]">{ord.namaPelanggan}</p>
                      <p className="text-xs text-[#664848] mt-0.5">
                        {ord.nomorMeja && ord.nomorMeja !== '-'
                          ? `${ord.nomorMeja} · ${ord.metodePembayaran}`
                          : ord.metodePembayaran}
                      </p>
                      {ord.catatan && ord.catatan !== '-' && (
                        <p className="text-xs text-[#B81B18] mt-1">
                          Catatan: {ord.catatan}
                        </p>
                      )}
                    </td>

                    <td className="py-4 px-4 min-w-[220px]">
                      <ul className="space-y-1 text-xs text-[#1C0A0A]">
                        {ord.items.map((it) => (
                          <li key={it.menuId} className="flex items-start justify-between gap-3">
                            <span>
                              {it.nama}
                              {it.catatanItem && (
                                <span className="block text-[11px] text-[#664848]">
                                  · {it.catatanItem}
                                </span>
                              )}
                            </span>
                            <span className="font-mono-num text-[#664848] shrink-0">
                              {it.qty}×
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      {isChef ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#FDECEB] border border-[#D5211E]/25 text-xs font-semibold text-[#B81B18]">
                          {ord.status}
                        </span>
                      ) : (
                        <select
                          aria-label={`Ubah status pesanan ${ord.kodePesanan}`}
                          value={ord.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as OrderStatus;
                            onUpdateOrder(ord.id, { status: nextStatus });
                            setFeedbackMsg(
                              `Status ${ord.kodePesanan} diperbarui ke ${nextStatus}`
                            );
                          }}
                          className={`min-h-9 px-2.5 py-1.5 rounded-lg border border-[#DFC4BE] hover:border-[#B81B18] bg-[#FBF8F6] text-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B81B18] focus:border-[#B81B18] ${getStatusTextStyle(
                            ord.status
                          )}`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st} className="text-[#1C0A0A]">
                              {st}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    {!isChef && (
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <p className="font-mono-num font-semibold text-[#1C0A0A]">
                          {formatRupiah(ord.totalHarga)}
                        </p>
                        {isBos && (
                          <p className="font-mono-num text-[11px] text-[#664848] mt-0.5">
                            HPP {formatRupiah(ord.totalHpp)}
                          </p>
                        )}
                      </td>
                    )}

                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      {isBos ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(ord)}
                            aria-label={`Ubah pesanan ${ord.kodePesanan}`}
                            className="p-2 rounded-lg border border-[#EBDAD6] hover:border-[#B81B18] text-[#B81B18] hover:bg-[#FBF8F6] transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingOrder(ord)}
                            aria-label={`Hapus pesanan ${ord.kodePesanan}`}
                            className="p-2 rounded-lg border border-[#EBDAD6] hover:border-[#9E2A2B] text-[#9E2A2B] hover:bg-[#FDF2F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : isChef ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrder(ord.id, { status: 'Siap Saji' });
                              setFeedbackMsg(
                                `Pesanan ${ord.kodePesanan} diubah ke Siap Saji dan dikirim ke Kasir`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Siap Saji</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingOrder(ord)}
                            aria-label={`Lihat detail ${ord.kodePesanan}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EBDAD6] hover:border-[#B81B18] text-xs font-semibold text-[#B81B18] hover:bg-[#FBF8F6] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setViewingOrder(ord)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#EBDAD6] hover:border-[#B81B18] text-xs font-semibold text-[#B81B18] hover:bg-[#FBF8F6] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewingOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-order-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C0A0A]/55 backdrop-blur-[2px]"
        >
          <div className="bg-white border border-[#EBDAD6] rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[#26090A] text-[#FBF8F6] flex items-center justify-between">
              <div>
                <h3 id="detail-order-title" className="font-display text-lg font-semibold">
                  Detail Pesanan · {viewingOrder.kodePesanan}
                </h3>
                <p className="text-xs text-[#F5D5D3]">
                  {formatDateIndo(viewingOrder.tanggal)} · {viewingOrder.waktu} WIB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                aria-label="Tutup detail pesanan"
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#EBDAD6] hover:text-white hover:bg-[#B81B18] cursor-pointer"
              >
                <X aria-hidden="true" className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-[#FBF8F6] border border-[#EBDAD6]">
                <div>
                  <p className="text-[#664848]">Pelanggan</p>
                  <p className="font-semibold text-[#1C0A0A] mt-0.5">
                    {viewingOrder.namaPelanggan}
                  </p>
                </div>
                <div>
                  <p className="text-[#664848]">Metode Pembayaran</p>
                  <p className="font-semibold text-[#B81B18] mt-0.5">
                    {viewingOrder.metodePembayaran}
                  </p>
                </div>
                <div>
                  <label htmlFor="detail-order-status" className="block text-[#664848]">
                    Status Pesanan
                  </label>
                  {isChef ? (
                    <p className="mt-1 font-semibold text-[#B81B18]">{viewingOrder.status}</p>
                  ) : (
                    <select
                      id="detail-order-status"
                      value={viewingOrder.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as OrderStatus;
                        setViewingOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
                        onUpdateOrder(viewingOrder.id, { status: nextStatus });
                        setFeedbackMsg(
                          `Status ${viewingOrder.kodePesanan} diperbarui ke ${nextStatus}`
                        );
                      }}
                      className={`mt-1 min-h-9 w-full px-2.5 py-1.5 rounded-lg border border-[#DFC4BE] bg-white text-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B81B18] ${getStatusTextStyle(
                        viewingOrder.status
                      )}`}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st} className="text-[#1C0A0A]">
                          {st}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <p className="text-[#664848]">Dicatat Oleh</p>
                  <p className="font-semibold text-[#1C0A0A] mt-0.5">
                    {viewingOrder.dibuatOleh}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#EBDAD6]">
                {viewingOrder.items.map((it) => (
                  <div key={it.menuId} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#1C0A0A]">
                        {it.qty}× {it.nama}
                      </p>
                      {it.catatanItem && (
                        <p className="text-[11px] text-[#664848]">Catatan: {it.catatanItem}</p>
                      )}
                      {!isChef && (
                        <p className="font-mono-num text-[#664848]">
                          @ {formatRupiah(it.hargaJual)}
                        </p>
                      )}
                    </div>
                    {!isChef && (
                      <span className="font-mono-num font-semibold text-[#1C0A0A]">
                        {formatRupiah(it.hargaJual * it.qty)}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {viewingOrder.catatan && viewingOrder.catatan !== '-' && (
                <div className="p-3 rounded-lg bg-[#FDECEB] border border-[#F5D5D3]/60 text-[#1C0A0A]">
                  <span className="font-semibold text-[#B81B18]">Catatan: </span>
                  {viewingOrder.catatan}
                </div>
              )}

              {isChef ? (
                <div className="pt-3 border-t border-[#EBDAD6] flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const code = viewingOrder.kodePesanan;
                      onUpdateOrder(viewingOrder.id, { status: 'Siap Saji' });
                      setViewingOrder(null);
                      setFeedbackMsg(
                        `Pesanan ${code} diubah ke Siap Saji dan dikirim ke Kasir`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Tandai Siap Saji</span>
                  </button>
                </div>
              ) : (
                <div className="pt-3 border-t border-[#EBDAD6] flex items-center justify-between text-sm font-semibold">
                  <span className="text-[#1C0A0A]">Total Tagihan</span>
                  <span className="font-mono-num text-lg text-[#B81B18]">
                    {formatRupiah(viewingOrder.totalHarga)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Order Modal (Bos only) */}
      {isBos && editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C0A0A]/55 backdrop-blur-[2px]">
          <div className="bg-white border border-[#EBDAD6] rounded-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-[#26090A] text-[#FBF8F6] flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">
                  Ubah Data Pesanan · {editingOrder.kodePesanan}
                </h3>
                <p className="text-xs text-[#F5D5D3]">
                  Perbarui isi pesanan, catatan, atau status penyajian
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                aria-label="Tutup modal ubah pesanan"
                className="p-1 text-[#EBDAD6] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                  Nama Pelanggan
                </label>
                <input
                  type="text"
                  required
                  value={editCustomer}
                  onChange={(e) => setEditCustomer(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                    Status Pesanan
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                    Tambah Item Menu
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddMenuToEdit(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                  >
                    <option value="">+ Pilih menu untuk ditambahkan</option>
                    {menus
                      .filter((m) => m.tersedia)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nama} ({formatRupiah(m.hargaJual)})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C0A0A] mb-1.5">
                  Item Pesanan
                </label>
                <div className="border border-[#EBDAD6] rounded-lg divide-y divide-[#EBDAD6] max-h-48 overflow-y-auto">
                  {editItems.map((item) => (
                    <div
                      key={item.menuId}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1C0A0A] truncate">{item.nama}</p>
                        <p className="font-mono-num text-[#664848]">
                          {formatRupiah(item.hargaJual)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditItemQty(item.menuId, -1)}
                          className="w-6 h-6 rounded border border-[#DFC4BE] flex items-center justify-center hover:bg-[#F5ECEA] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono-num font-semibold w-5 text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEditItemQty(item.menuId, 1)}
                          className="w-6 h-6 rounded border border-[#DFC4BE] flex items-center justify-center hover:bg-[#F5ECEA] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                  Catatan
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Catatan khusus dapur"
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                />
              </div>

              <div className="pt-3 border-t border-[#EBDAD6] flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#664848] block">Total Baru</span>
                  <span className="font-mono-num text-base font-semibold text-[#B81B18]">
                    {formatRupiah(
                      editItems.reduce((s, i) => s + i.hargaJual * i.qty, 0)
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingOrder(null)}
                    className="px-4 py-2 rounded-lg border border-[#DFC4BE] text-xs font-semibold text-[#1C0A0A] hover:bg-[#FBF8F6] cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={editItems.length === 0}
                    className="px-4 py-2 rounded-lg bg-[#B81B18] hover:bg-[#26090A] text-[#FBF8F6] text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (Bos only) */}
      {isBos && deletingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C0A0A]/55 backdrop-blur-[2px]">
          <div className="bg-white border border-[#EBDAD6] rounded-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
              Hapus Pesanan {deletingOrder.kodePesanan}?
            </h3>
            <p className="text-xs text-[#664848] leading-relaxed">
              Pesanan atas nama <strong className="text-[#1C0A0A]">{deletingOrder.namaPelanggan}</strong>{' '}
              senilai <strong className="font-mono-num text-[#1C0A0A]">{formatRupiah(deletingOrder.totalHarga)}</strong>{' '}
              akan dihapus permanen dari daftar dan laporan.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingOrder(null)}
                className="px-4 py-2 rounded-lg border border-[#DFC4BE] text-xs font-semibold text-[#1C0A0A] hover:bg-[#FBF8F6] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-[#9E2A2B] hover:bg-[#7A1C1D] text-white text-xs font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
