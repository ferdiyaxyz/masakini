'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowLeft,
  Banknote,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { todayISO } from '../utils/date';
import {
  LOW_STOCK_THRESHOLD,
  MenuCategory,
  MenuItem,
  Order,
  OrderDraft,
  ParkedOrderDraft,
  UserAccount,
} from '../types/masakini';
import { formatRupiah, generateOrderCode } from '../utils/formatters';
import { BrandWatermark } from './BrandMark';
import { MenuPhoto } from './MenuPhoto';

interface PendataanPemesananViewProps {
  user: UserAccount;
  menus: MenuItem[];
  ordersCount: number;
  orderDraft: OrderDraft;
  parkedDrafts: ParkedOrderDraft[];
  isCatalogLoading?: boolean;
  onRefreshCatalog?: () => Promise<void>;
  onUpdateDraft: (updater: Partial<OrderDraft> | ((prev: OrderDraft) => OrderDraft)) => void;
  onClearDraft: () => void;
  onParkDraft: (customLabel?: string) => ParkedOrderDraft | null;
  onRestoreParkedDraft: (draftId: string) => void;
  onDeleteParkedDraft: (draftId: string) => void;
  onSaveOrder: (newOrder: Order) => Promise<Order | null>;
  onGoToOrders: () => void;
}

export const PendataanPemesananView: React.FC<PendataanPemesananViewProps> = ({
  user,
  menus,
  ordersCount,
  orderDraft,
  parkedDrafts,
  isCatalogLoading = false,
  onRefreshCatalog,
  onUpdateDraft,
  onClearDraft,
  onParkDraft,
  onRestoreParkedDraft,
  onDeleteParkedDraft,
  onSaveOrder,
  onGoToOrders,
}) => {
  const [isMounted, setIsMounted] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | MenuCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeModalMenu, setActiveModalMenu] = useState<MenuItem | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [modalNote, setModalNote] = useState('');
  const [showCartDetailModal, setShowCartDetailModal] = useState(false);

  const [checkoutError, setCheckoutError] = useState('');
  const [draftNotice, setDraftNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [completedOrder, setCompletedOrder] = useState<{
    order: Order;
    cashPaid: number;
    change: number;
  } | null>(null);

  const { cartItems, namaPelanggan, catatanUmum, uangDiterima } = orderDraft;
  const activeStep: 1 | 2 | 3 = completedOrder ? 3 : orderDraft.step;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!activeModalMenu && !showCartDetailModal) {
      document.body.style.removeProperty('overflow');
      return;
    }

    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveModalMenu(null);
        setShowCartDetailModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.removeProperty('overflow');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeModalMenu, showCartDetailModal]);

  const setStep = (nextStep: 1 | 2) => {
    setCompletedOrder(null);
    onUpdateDraft({ step: nextStep });
  };

  const filteredMenus = useMemo(() => {
    return menus.filter((m) => {
      const matchCat = categoryFilter === 'Semua' || m.kategori === categoryFilter;
      const matchQuery =
        m.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.kode.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [menus, categoryFilter, searchQuery]);

  const totalHarga = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.hargaJual * item.qty, 0),
    [cartItems]
  );

  const totalHpp = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.hpp * item.qty, 0),
    [cartItems]
  );

  const totalQty = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems]
  );

  const hasActiveDraft =
    cartItems.length > 0 || Boolean(namaPelanggan.trim()) || Boolean(catatanUmum.trim());

  const handleClickMenuCard = (menu: MenuItem) => {
    if (!menu.tersedia || menu.stok <= 0) return;
    const existing = cartItems.find((i) => i.menuId === menu.id);
    setActiveModalMenu(menu);
    setModalQty(existing ? Math.min(existing.qty, menu.stok) : 1);
    setModalNote(existing?.catatanItem || '');
  };

  const handleConfirmModalItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalMenu) return;
    const clampedQty = Math.max(1, Math.min(modalQty, activeModalMenu.stok));

    onUpdateDraft((prev) => {
      const existing = prev.cartItems.find((i) => i.menuId === activeModalMenu.id);
      const nextItems = existing
        ? prev.cartItems.map((i) =>
            i.menuId === activeModalMenu.id
              ? { ...i, qty: clampedQty, catatanItem: modalNote.trim() || undefined }
              : i
          )
        : [
            ...prev.cartItems,
            {
              menuId: activeModalMenu.id,
              kode: activeModalMenu.kode,
              nama: activeModalMenu.nama,
              kategori: activeModalMenu.kategori,
              hargaJual: activeModalMenu.hargaJual,
              hpp: activeModalMenu.hpp,
              qty: clampedQty,
              catatanItem: modalNote.trim() || undefined,
            },
          ];
      return { ...prev, cartItems: nextItems };
    });

    setActiveModalMenu(null);
  };

  const updateCartQty = (menuId: string, delta: number) => {
    const matched = menus.find((m) => m.id === menuId);
    const maxStock = matched ? matched.stok : Infinity;
    onUpdateDraft((prev) => {
      const nextItems = prev.cartItems
        .map((i) =>
          i.menuId === menuId ? { ...i, qty: Math.min(maxStock, i.qty + delta) } : i
        )
        .filter((i) => i.qty > 0);
      return { ...prev, cartItems: nextItems };
    });
  };

  const removeCartItem = (menuId: string) => {
    onUpdateDraft((prev) => ({
      ...prev,
      cartItems: prev.cartItems.filter((i) => i.menuId !== menuId),
    }));
  };

  const handleParkCurrentDraft = () => {
    const parked = onParkDraft();
    if (!parked) return;
    setShowCartDetailModal(false);
    setCheckoutError('');
    setDraftNotice(
      `Draft "${parked.label}" (${parked.cartItems.reduce((s, i) => s + i.qty, 0)} porsi) disimpan sementara.`
    );
  };

  const handleRestoreDraft = (draft: ParkedOrderDraft) => {
    setCompletedOrder(null);
    onRestoreParkedDraft(draft.id);
    setCheckoutError('');
    setDraftNotice(`Draft "${draft.label}" dimuat kembali ke keranjang.`);
  };

  const handleClearActiveDraft = () => {
    onClearDraft();
    setCheckoutError('');
    setDraftNotice('Draft keranjang aktif telah dikosongkan.');
  };

  const numericCashPaid = Number(uangDiterima) || 0;
  const kembalian = Math.max(0, numericCashPaid - totalHarga);

  const handleFinishOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPelanggan.trim() || cartItems.length === 0) {
      setCheckoutError('Data pesanan belum lengkap');
      return;
    }

    if (uangDiterima !== '' && numericCashPaid < totalHarga) {
      setCheckoutError('Nominal uang tunai kurang dari total tagihan');
      return;
    }

    const now = new Date();
    const waktu = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const itemNotesList = cartItems
      .filter((i) => i.catatanItem)
      .map((i) => `${i.nama}: ${i.catatanItem}`);
    const combinedCatatan = [catatanUmum.trim(), ...itemNotesList]
      .filter(Boolean)
      .join(' | ');

    const kodePesanan = generateOrderCode(ordersCount);
    const draftOrder: Order = {
      id: `ord-${Date.now()}`,
      kodePesanan,
      tanggal: todayISO(),
      waktu,
      namaPelanggan: namaPelanggan.trim(),
      nomorMeja: '-',
      tipe: 'Dine-in',
      metodePembayaran: 'Tunai',
      catatan: combinedCatatan || '-',
      items: cartItems,
      totalHarga,
      totalHpp,
      status: 'Diproses',
      dibuatOleh: user.nama,
    };

    const cashUsed = numericCashPaid > 0 ? numericCashPaid : totalHarga;

    setIsSaving(true);
    setCheckoutError('');
    const saved = await onSaveOrder(draftOrder);
    setIsSaving(false);

    if (!saved) {
      setCheckoutError('Gagal menyimpan pesanan ke database. Coba lagi.');
      return;
    }

    setDraftNotice('');
    setCompletedOrder({
      order: saved,
      cashPaid: cashUsed,
      change: Math.max(0, cashUsed - saved.totalHarga),
    });
  };

  const handleStartNewOrder = () => {
    setCompletedOrder(null);
    onClearDraft();
    setCheckoutError('');
    setDraftNotice('');
  };

  return (
    <div className="space-y-6 pb-24 xl:pb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#EBDAD6]">
        <div>
          <p className="text-xs font-medium text-[#B81B18] mb-1">
            Operasional Kasir · Pendataan Pemesanan
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#1C0A0A]">
            Buat Pesanan Baru
          </h2>
        </div>

        {activeStep !== 3 && (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`min-h-9 flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeStep === 1
                  ? 'bg-[#B81B18] text-[#FBF8F6] border border-[#D5211E]/50'
                  : 'bg-[#FDECEB] text-[#B81B18] border border-[#F5D5D3]'
              }`}
            >
              <span className="font-mono-num">01</span>
              <span>Pilih Menu &amp; Qty</span>
            </button>

            <span className="text-[#D5211E] text-xs" aria-hidden="true">
              /
            </span>

            <button
              type="button"
              disabled={cartItems.length === 0}
              onClick={() => cartItems.length > 0 && setStep(2)}
              className={`min-h-9 flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeStep === 2
                  ? 'bg-[#B81B18] text-[#FBF8F6] border border-[#D5211E]/50 cursor-pointer'
                  : cartItems.length > 0
                    ? 'bg-white text-[#1C0A0A] border border-[#EBDAD6] hover:border-[#D5211E] cursor-pointer'
                    : 'bg-[#F5ECEA]/60 text-[#664848] border border-[#EBDAD6] cursor-not-allowed opacity-70'
              }`}
            >
              <span className="font-mono-num">02</span>
              <span>Pembayaran &amp; Selesai</span>
            </button>
          </div>
        )}
      </div>

      {draftNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#F0FDF4] border border-[#15803D]/25 text-[#14532D] text-xs font-semibold"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 aria-hidden="true" className="w-4 h-4 shrink-0 text-[#15803D]" />
            <span>{draftNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setDraftNotice('')}
            aria-label="Tutup pemberitahuan draft"
            className="text-[#14532D] hover:opacity-75 cursor-pointer"
          >
            <X aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Status Draft Aktif Otomatis */}
      {activeStep !== 3 && hasActiveDraft && (
        <div className="bg-[#FDECEB] border border-[#F5D5D3] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookmarkCheck aria-hidden="true" className="w-4 h-4 text-[#B81B18] shrink-0" />
            <p className="text-xs text-[#1C0A0A] leading-relaxed">
              <span className="font-semibold text-[#B81B18]">Draft tersimpan otomatis</span>
              {' · '}
              {cartItems.length > 0
                ? `${cartItems.length} menu (${totalQty} porsi · ${formatRupiah(totalHarga)})`
                : 'Rincian pelanggan tercatat'}
              {namaPelanggan.trim() ? ` · Pelanggan: ${namaPelanggan.trim()}` : ''}
              <span className="hidden sm:inline text-[#664848]">
                {' '}
                (tetap aman meski berpindah menu)
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={handleParkCurrentDraft}
                className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#FBF8F6] border border-[#D5211E] text-xs font-semibold text-[#B81B18] cursor-pointer whitespace-nowrap"
              >
                <Archive aria-hidden="true" className="w-3.5 h-3.5 text-[#B81B18]" />
                <span>Simpan Sementara</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClearActiveDraft}
              className="min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-[#FDF2F2] border border-[#DFC4BE] hover:border-[#9E2A2B]/50 text-xs font-semibold text-[#9E2A2B] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Kosongkan</span>
            </button>
          </div>
        </div>
      )}

      {/* Daftar Draft Pesanan yang Disimpan Sementara */}
      {activeStep !== 3 && parkedDrafts.length > 0 && (
        <div className="bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-[#FBF8F6] border-b border-[#EBDAD6] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Archive aria-hidden="true" className="w-4 h-4 text-[#B81B18]" />
              <h3 className="text-xs font-semibold text-[#1C0A0A]">
                Draft Disimpan Sementara ({parkedDrafts.length})
              </h3>
            </div>
            <span className="text-[11px] text-[#664848]">
              Klik Muat Draft untuk melanjutkan transaksi
            </span>
          </div>

          <div className="divide-y divide-[#EBDAD6]">
            {parkedDrafts.map((draft) => {
              const draftPortions = draft.cartItems.reduce((s, i) => s + i.qty, 0);
              const draftTotal = draft.cartItems.reduce((s, i) => s + i.hargaJual * i.qty, 0);
              return (
                <div
                  key={draft.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FBF8F6]/60"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1C0A0A] truncate">
                      {draft.label}
                      {draft.updatedAt ? (
                        <span className="font-mono-num font-normal text-[#664848] ml-2">
                          · {draft.updatedAt} WIB
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[11px] text-[#664848] mt-0.5 truncate">
                      <span className="font-mono-num font-semibold text-[#B81B18]">
                        {formatRupiah(draftTotal)}
                      </span>
                      {' · '}
                      {draft.cartItems.length} menu ({draftPortions} porsi):{' '}
                      {draft.cartItems.map((i) => `${i.qty}x ${i.nama}`).join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRestoreDraft(draft)}
                      className="min-h-8 px-3 py-1.5 rounded-lg bg-[#B81B18] hover:bg-[#26090A] text-[#FBF8F6] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Muat Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteParkedDraft(draft.id)}
                      aria-label={`Hapus draft ${draft.label}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#EBDAD6] text-[#9E2A2B] hover:bg-[#FDF2F2] cursor-pointer"
                    >
                      <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeStep === 1 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#EBDAD6] rounded-xl px-4 py-3">
              <div className="flex items-center p-1 bg-[#F5ECEA] border border-[#EBDAD6] rounded-lg">
                {(['Semua', 'Makanan', 'Minuman'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-8 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-[#B81B18] text-[#FBF8F6]'
                        : 'text-[#664848] hover:text-[#1C0A0A]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                <div className="relative flex-1 sm:flex-initial">
                  <Search
                    aria-hidden="true"
                    className="w-4 h-4 text-[#664848] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="text"
                    aria-label="Cari nama atau kode menu"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama atau kode menu..."
                    className="min-h-9 pl-9 pr-3 py-1.5 w-full sm:w-56 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-xs text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                  />
                </div>

                {onRefreshCatalog && (
                  <button
                    type="button"
                    onClick={() => onRefreshCatalog()}
                    disabled={isCatalogLoading}
                    aria-label="Muat ulang daftar menu"
                    className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#DFC4BE] text-xs font-semibold text-[#1C0A0A] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 text-[#B81B18] ${isCatalogLoading ? 'animate-spin' : ''}`}
                    />
                    <span className="hidden sm:inline">
                      {isCatalogLoading ? 'Memuat...' : 'Muat Ulang'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Tampilan Skeleton saat Memuat Barang / Menu */}
            {isCatalogLoading ? (
              <div role="status" aria-live="polite" className="space-y-4">
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#FDECEB] border border-[#F5D5D3] text-xs font-semibold text-[#B81B18]">
                  <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin text-[#B81B18]" />
                  <span>Memuat daftar barang &amp; menu dari server, mohon tunggu...</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#EBDAD6] bg-white overflow-hidden"
                    >
                      <div className="aspect-[4/3] w-full bg-[#F5ECEA] animate-pulse" />
                      <div className="p-4 space-y-2.5">
                        <div className="h-3 w-24 rounded bg-[#EBDAD6] animate-pulse" />
                        <div className="h-4 w-3/4 rounded bg-[#EBDAD6] animate-pulse" />
                        <div className="h-3 w-full rounded bg-[#F5ECEA] animate-pulse" />
                        <div className="pt-3 border-t border-[#EBDAD6]/80 flex items-center justify-between">
                          <div className="h-4 w-20 rounded bg-[#EBDAD6] animate-pulse" />
                          <div className="h-7 w-16 rounded bg-[#F5ECEA] animate-pulse" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : filteredMenus.length === 0 ? (
              <div className="bg-white border border-[#EBDAD6] rounded-xl p-10 text-center">
                <p className="text-sm font-medium text-[#1C0A0A]">
                  Menu tidak ditemukan untuk kata kunci tersebut.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('Semua');
                    setSearchQuery('');
                  }}
                  className="mt-3 text-xs font-semibold text-[#B81B18] hover:underline cursor-pointer"
                >
                  Reset Pencarian
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMenus.map((menu) => {
                  const inCart = cartItems.find((i) => i.menuId === menu.id);
                  const isUnavailable = !menu.tersedia || menu.stok <= 0;
                  const isLowStock = !isUnavailable && menu.stok <= LOW_STOCK_THRESHOLD;
                  return (
                    <div
                      key={menu.id}
                      onClick={() => handleClickMenuCard(menu)}
                      role="button"
                      aria-disabled={isUnavailable}
                      tabIndex={isUnavailable ? -1 : 0}
                      onKeyDown={(e) => {
                        if (!isUnavailable && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          handleClickMenuCard(menu);
                        }
                      }}
                      className={`group text-left rounded-xl border transition-colors flex flex-col justify-between overflow-hidden ${
                        isUnavailable
                          ? 'bg-[#F5ECEA]/50 border-[#EBDAD6] opacity-60 cursor-not-allowed'
                          : inCart
                            ? 'bg-white border-[#B81B18] ring-1 ring-[#D5211E]/50 cursor-pointer'
                            : 'bg-white border-[#EBDAD6] hover:border-[#D5211E] cursor-pointer'
                      }`}
                    >
                      <div>
                        <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#EBDAD6]/80 bg-[#F5ECEA]">
                          <MenuPhoto
                            src={menu.foto}
                            alt={menu.nama}
                            kategori={menu.kategori}
                            className="w-full h-full"
                          />
                        </div>

                        <div className="p-4 pb-3">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#664848] mb-1">
                            <span>
                              {menu.kode} · {menu.kategori}
                            </span>
                            {isUnavailable ? (
                              <span className="text-[#9E2A2B] font-semibold">Habis</span>
                            ) : inCart ? (
                              <span className="font-mono-num font-semibold text-[#B81B18]">
                                {inCart.qty}× dipesan
                              </span>
                            ) : isLowStock ? (
                              <span className="inline-flex items-center gap-1 font-mono-num font-semibold text-[#B45309]">
                                <AlertTriangle className="w-3 h-3 text-[#D97706]" />
                                Sisa {menu.stok}
                              </span>
                            ) : (
                              <span className="font-mono-num text-[11px] text-[#664848]">
                                Stok {menu.stok}
                              </span>
                            )}
                          </div>
                          <h3 className="font-semibold text-[#1C0A0A] text-sm leading-snug">
                            {menu.nama}
                          </h3>
                          <p className="text-xs text-[#664848] mt-1 line-clamp-2">
                            {menu.deskripsi}
                          </p>
                        </div>
                      </div>

                      <div className="mx-4 mb-4 pt-3 border-t border-[#EBDAD6]/80 flex items-center justify-between gap-2">
                        <span className="font-mono-num text-sm font-semibold text-[#B81B18]">
                          {formatRupiah(menu.hargaJual)}
                        </span>

                        {inCart ? (
                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => updateCartQty(menu.id, -1)}
                              aria-label={`Kurangi ${menu.nama}`}
                              className="w-8 h-8 rounded-md border border-[#DFC4BE] bg-[#FBF8F6] hover:bg-[#F5ECEA] flex items-center justify-center text-[#1C0A0A] cursor-pointer"
                            >
                              <Minus aria-hidden="true" className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono-num text-xs font-semibold w-5 text-center text-[#1C0A0A]">
                              {inCart.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(menu.id, 1)}
                              disabled={inCart.qty >= menu.stok}
                              aria-label={`Tambah ${menu.nama}`}
                              className="w-8 h-8 rounded-md bg-[#B81B18] text-[#FBF8F6] hover:bg-[#26090A] disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                            >
                              <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B81B18]">
                            <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                            <span>Pilih</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="hidden xl:block xl:col-span-4 bg-white border border-[#EBDAD6] rounded-xl overflow-hidden sticky top-24 shadow-xs">
            <div className="px-5 py-4 masakini-brand-surface text-[#FBF8F6] flex items-center justify-between relative overflow-hidden">
              <BrandWatermark
                tone="white"
                className="absolute -right-6 -bottom-8 w-28 h-28 opacity-[0.11] -rotate-6"
              />
              <div className="relative z-10">
                <h3 className="font-display text-lg font-semibold">
                  Detail Pesanan Dipilih
                </h3>
                <p className="text-xs text-[#F5D5D3]">
                  {cartItems.length === 0
                    ? 'Belum ada item dipilih'
                    : `${cartItems.length} menu · ${totalQty} porsi`}
                </p>
              </div>
              <ShoppingBag aria-hidden="true" className="w-5 h-5 text-[#F5D5D3] relative z-10" />
            </div>

            {cartItems.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#1C0A0A]">
                  Keranjang masih kosong
                </p>
                <p className="text-xs text-[#664848] leading-relaxed">
                  Klik menu di sebelah kiri untuk menentukan jumlah porsi. Isi keranjang otomatis
                  tersimpan sebagai draft saat Anda berpindah menu.
                </p>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="divide-y divide-[#EBDAD6] max-h-[360px] overflow-y-auto pr-1">
                  {cartItems.map((item) => {
                    const matchedMenu = menus.find((m) => m.id === item.menuId);
                    return (
                      <div
                        key={item.menuId}
                        className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-11 h-9 rounded-md overflow-hidden border border-[#EBDAD6] shrink-0 mt-0.5">
                            <MenuPhoto
                              src={matchedMenu?.foto}
                              alt={item.nama}
                              kategori={item.kategori}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1C0A0A] leading-snug">
                              {item.nama}
                            </p>
                            <p className="font-mono-num text-[11px] text-[#664848] mt-0.5">
                              {formatRupiah(item.hargaJual)} × {item.qty} ={' '}
                              <span className="font-semibold text-[#B81B18]">
                                {formatRupiah(item.hargaJual * item.qty)}
                              </span>
                            </p>
                            {item.catatanItem && (
                              <p className="text-[11px] text-[#B81B18] mt-0.5">
                                Catatan: {item.catatanItem}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.menuId, -1)}
                            aria-label={`Kurangi ${item.nama}`}
                            className="w-7 h-7 rounded border border-[#DFC4BE] hover:bg-[#F5ECEA] flex items-center justify-center text-[#1C0A0A] cursor-pointer"
                          >
                            <Minus aria-hidden="true" className="w-3 h-3" />
                          </button>
                          <span className="font-mono-num text-xs font-semibold w-5 text-center">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.menuId, 1)}
                            aria-label={`Tambah ${item.nama}`}
                            className="w-7 h-7 rounded border border-[#DFC4BE] hover:bg-[#F5ECEA] flex items-center justify-center text-[#1C0A0A] cursor-pointer"
                          >
                            <Plus aria-hidden="true" className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.menuId)}
                            aria-label={`Hapus ${item.nama}`}
                            className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer ml-0.5"
                          >
                            <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[#EBDAD6] space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#664848]">
                    <span>Total Porsi</span>
                    <span className="font-mono-num font-semibold text-[#1C0A0A]">
                      {totalQty} porsi
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-base font-semibold text-[#1C0A0A]">
                    <span>Subtotal</span>
                    <span className="font-mono-num text-lg text-[#B81B18]">
                      {formatRupiah(totalHarga)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="w-full min-h-11 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#B81B18] hover:bg-[#26090A] text-[#FBF8F6] text-sm font-semibold border border-[#D5211E]/40 transition-colors cursor-pointer"
                  >
                    <span>Lanjut ke Pembayaran</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleParkCurrentDraft}
                    className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#DFC4BE] text-xs font-semibold text-[#B81B18] transition-colors cursor-pointer"
                  >
                    <Archive aria-hidden="true" className="w-3.5 h-3.5 text-[#B81B18]" />
                    <span>Simpan Barang Sementara</span>
                  </button>
                </div>
              </div>
            )}
          </aside>

          {cartItems.length > 0 && (
            <div className="xl:hidden fixed bottom-4 left-4 right-4 z-30">
              <div className="bg-[#26090A] text-[#FBF8F6] border border-[#D5211E]/60 rounded-xl px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#F5D5D3] font-medium">
                    {cartItems.length} menu · {totalQty} porsi (draft tersimpan)
                  </p>
                  <p className="font-mono-num text-sm sm:text-base font-semibold text-[#FBF8F6] truncate">
                    {formatRupiah(totalHarga)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCartDetailModal(true)}
                    className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#B81B18] hover:bg-[#9E1412] border border-[#D5211E]/40 text-[#FBF8F6] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Eye aria-hidden="true" className="w-3.5 h-3.5 text-[#F5D5D3]" />
                    <span>Cek Detail</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D5211E] hover:bg-[#F5D5D3] text-[#1C0A0A] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <span>Bayar</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeStep === 2 && (
        <form onSubmit={handleFinishOrder} className="max-w-4xl mx-auto space-y-6">
          <div className="bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
            <div className="px-6 py-4 masakini-brand-surface text-[#FBF8F6] flex flex-wrap items-center justify-between gap-3 relative overflow-hidden">
              <BrandWatermark
                tone="white"
                className="absolute -right-6 -bottom-10 w-32 h-32 opacity-[0.11] -rotate-6"
              />
              <div className="relative z-10">
                <h3 className="font-display text-lg font-semibold">
                  Pembayaran &amp; Konfirmasi
                </h3>
                <p className="text-xs text-[#F5D5D3]">
                  Isi nama pelanggan, masukkan nominal pembayaran tunai, lalu selesaikan pesanan
                </p>
              </div>
              <span className="font-mono-num text-base font-semibold text-[#F5D5D3] relative z-10">
                Total: {formatRupiah(totalHarga)}
              </span>
            </div>

            <div className="p-6 space-y-5">
              {checkoutError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 p-3.5 rounded-lg bg-[#FDF2F2] border border-[#9E2A2B]/30 text-[#7A1C1D] text-xs font-semibold"
                >
                  <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 text-[#9E2A2B]" />
                  <span>{checkoutError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="checkout-customer"
                      className="block text-xs font-semibold text-[#1C0A0A] mb-1.5"
                    >
                      Nama Pelanggan <span className="text-[#9E2A2B]">*</span>
                    </label>
                    <input
                      id="checkout-customer"
                      type="text"
                      value={namaPelanggan}
                      onChange={(e) => {
                        onUpdateDraft({ namaPelanggan: e.target.value });
                        if (checkoutError) setCheckoutError('');
                      }}
                      placeholder="Contoh: Ibu Siti / Kak Dimas"
                      className="w-full min-h-10 px-3.5 py-2.5 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="step2-notes"
                      className="block text-xs font-semibold text-[#1C0A0A] mb-1.5"
                    >
                      Catatan Tambahan Dapur (Opsional)
                    </label>
                    <input
                      id="step2-notes"
                      type="text"
                      value={catatanUmum}
                      onChange={(e) => onUpdateDraft({ catatanUmum: e.target.value })}
                      placeholder="Contoh: Hidangkan minuman lebih dulu, sambal dipisah"
                      className="w-full min-h-10 px-3.5 py-2.5 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-xs text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                    />
                  </div>

                  <div className="pt-2 border-t border-[#EBDAD6] space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#664848]">
                      <span>Estimasi Modal (HPP)</span>
                      <span className="font-mono-num">{formatRupiah(totalHpp)}</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-semibold text-[#1C0A0A]">
                      <span>Total Pembayaran</span>
                      <span className="font-mono-num text-xl text-[#B81B18]">
                        {formatRupiah(totalHarga)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-[#FBF8F6] border border-[#EBDAD6] space-y-3">
                    <div className="flex items-center justify-between pb-2.5 border-b border-[#EBDAD6]">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C0A0A]">
                        <Banknote aria-hidden="true" className="w-4 h-4 text-[#B81B18]" />
                        <span>Pembayaran Tunai</span>
                      </span>
                      <span className="text-[11px] font-medium text-[#B81B18]">Kasir Tunai</span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="checkout-cash-received"
                        className="font-semibold text-[#1C0A0A]"
                      >
                        Uang Diterima (Rp)
                      </label>
                      <button
                        type="button"
                        onClick={() => onUpdateDraft({ uangDiterima: String(totalHarga) })}
                        className="text-[11px] font-semibold text-[#B81B18] hover:underline cursor-pointer"
                      >
                        Uang Pas
                      </button>
                    </div>

                    <input
                      id="checkout-cash-received"
                      type="number"
                      min={0}
                      step={1000}
                      value={uangDiterima}
                      onChange={(e) => {
                        onUpdateDraft({ uangDiterima: e.target.value });
                        if (checkoutError) setCheckoutError('');
                      }}
                      placeholder={String(totalHarga)}
                      className="w-full min-h-10 px-3.5 py-2 rounded-lg bg-white border border-[#DFC4BE] font-mono-num text-sm text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                    />

                    <div className="flex flex-wrap gap-1.5">
                      {[50000, 100000, 150000, 200000].map((nom) => (
                        <button
                          key={nom}
                          type="button"
                          onClick={() => onUpdateDraft({ uangDiterima: String(nom) })}
                          className="min-h-8 px-2.5 py-1 rounded border border-[#DFC4BE] bg-white hover:bg-[#F5ECEA] font-mono-num text-[11px] font-medium text-[#1C0A0A] cursor-pointer"
                        >
                          {formatRupiah(nom)}
                        </button>
                      ))}
                    </div>

                    {uangDiterima !== '' && (
                      <div className="pt-2 border-t border-[#EBDAD6] flex items-center justify-between text-xs">
                        <span className="text-[#664848]">Kembalian</span>
                        <span
                          className={`font-mono-num font-semibold ${
                            numericCashPaid < totalHarga ? 'text-[#9E2A2B]' : 'text-[#15803D]'
                          }`}
                        >
                          {numericCashPaid < totalHarga
                            ? `Kurang ${formatRupiah(totalHarga - numericCashPaid)}`
                            : formatRupiah(kembalian)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#EBDAD6] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-10 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#DFC4BE] hover:bg-[#FBF8F6] text-xs font-semibold text-[#1C0A0A] cursor-pointer"
                  >
                    <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                    <span>Kembali ke Menu</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleParkCurrentDraft}
                    disabled={cartItems.length === 0 || isSaving}
                    className="min-h-10 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FBF8F6] hover:bg-[#F5ECEA] border border-[#D5211E] text-xs font-semibold text-[#B81B18] disabled:opacity-50 cursor-pointer"
                  >
                    <Archive aria-hidden="true" className="w-3.5 h-3.5 text-[#B81B18]" />
                    <span>Simpan Sementara</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={cartItems.length === 0 || isSaving}
                  className="min-h-11 sm:min-w-[240px] inline-flex items-center justify-center gap-2 py-2.5 px-6 rounded-lg bg-[#B81B18] hover:bg-[#26090A] text-[#FBF8F6] text-sm font-semibold border border-[#D5211E]/40 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin text-[#F5D5D3]" />
                      <span>Menyimpan Pesanan...</span>
                    </>
                  ) : (
                    <span>Selesaikan Pesanan</span>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EBDAD6] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
                  Detail Pesanan Anda
                </h3>
                <p className="text-xs text-[#664848]">
                  {cartItems.length} menu · {totalQty} porsi yang akan diproses ke dapur
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDECEB] hover:bg-[#FADCD9] border border-[#F5D5D3] text-[#B81B18] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                <span>Tambah Menu Lagi</span>
              </button>
            </div>

            <div className="divide-y divide-[#EBDAD6]">
              {cartItems.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-[#1C0A0A]">
                    Keranjang pesanan masih kosong.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-10 px-4 py-2 rounded-lg bg-[#B81B18] text-[#FBF8F6] text-xs font-semibold cursor-pointer"
                  >
                    Pilih Menu Sekarang
                  </button>
                </div>
              ) : (
                cartItems.map((item) => {
                  const matchedMenu = menus.find((m) => m.id === item.menuId);
                  return (
                    <div
                      key={item.menuId}
                      className="p-4 sm:px-6 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-14 h-11 rounded-lg overflow-hidden border border-[#EBDAD6] shrink-0">
                          <MenuPhoto
                            src={matchedMenu?.foto}
                            alt={item.nama}
                            kategori={item.kategori}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#1C0A0A] truncate">
                            {item.nama}
                          </p>
                          <p className="font-mono-num text-xs text-[#664848]">
                            {formatRupiah(item.hargaJual)} × {item.qty} ={' '}
                            <span className="font-semibold text-[#B81B18]">
                              {formatRupiah(item.hargaJual * item.qty)}
                            </span>
                          </p>
                          {item.catatanItem && (
                            <p className="text-[11px] text-[#B81B18] mt-0.5">
                              Catatan: {item.catatanItem}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.menuId, -1)}
                          aria-label={`Kurangi ${item.nama}`}
                          className="w-8 h-8 rounded-md border border-[#DFC4BE] hover:bg-[#F5ECEA] flex items-center justify-center text-[#1C0A0A] cursor-pointer"
                        >
                          <Minus aria-hidden="true" className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono-num text-xs font-semibold w-6 text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.menuId, 1)}
                          aria-label={`Tambah ${item.nama}`}
                          className="w-8 h-8 rounded-md border border-[#DFC4BE] hover:bg-[#F5ECEA] flex items-center justify-center text-[#1C0A0A] cursor-pointer"
                        >
                          <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCartItem(item.menuId)}
                          aria-label={`Hapus ${item.nama}`}
                          className="p-2 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded-md cursor-pointer ml-1"
                        >
                          <Trash2 aria-hidden="true" className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </form>
      )}

      {activeStep === 3 && completedOrder && (
        <div className="max-w-lg mx-auto bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
          <div className="px-6 py-6 masakini-brand-surface text-[#FBF8F6] text-center space-y-2 relative overflow-hidden">
            <BrandWatermark
              tone="white"
              className="absolute -right-6 -bottom-8 w-36 h-36 opacity-[0.11] -rotate-6"
            />
            <CheckCircle2 aria-hidden="true" className="w-10 h-10 text-[#F5D5D3] mx-auto relative z-10" />
            <h3 className="font-display text-2xl font-semibold relative z-10">
              Pesanan Berhasil Disimpan
            </h3>
            <p className="font-mono-num text-xs text-[#F5D5D3] relative z-10">
              Kode Pesanan: {completedOrder.order.kodePesanan}
            </p>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-3 gap-3 text-xs bg-[#FBF8F6] p-4 rounded-lg border border-[#EBDAD6]">
              <div>
                <p className="text-[#664848]">Pelanggan</p>
                <p className="font-semibold text-[#1C0A0A] mt-0.5 truncate">
                  {completedOrder.order.namaPelanggan}
                </p>
              </div>
              <div>
                <p className="text-[#664848]">Metode Bayar</p>
                <p className="font-semibold text-[#B81B18] mt-0.5">
                  {completedOrder.order.metodePembayaran}
                </p>
              </div>
              <div>
                <p className="text-[#664848]">Waktu</p>
                <p className="font-mono-num font-semibold text-[#1C0A0A] mt-0.5">
                  {completedOrder.order.waktu} WIB
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#EBDAD6] text-xs">
              {completedOrder.order.items.map((it) => (
                <div key={it.menuId} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1C0A0A]">
                      {it.qty}× {it.nama}
                    </p>
                    {it.catatanItem && (
                      <p className="text-[#B81B18] text-[11px]">{it.catatanItem}</p>
                    )}
                  </div>
                  <span className="font-mono-num font-semibold text-[#1C0A0A]">
                    {formatRupiah(it.hargaJual * it.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#EBDAD6] space-y-1.5 text-sm">
              <div className="flex items-center justify-between font-semibold text-[#1C0A0A]">
                <span>Total Bayar</span>
                <span className="font-mono-num text-base text-[#B81B18]">
                  {formatRupiah(completedOrder.order.totalHarga)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#664848]">
                <span>Tunai Diterima</span>
                <span className="font-mono-num">
                  {formatRupiah(completedOrder.cashPaid)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#15803D]">
                <span>Kembalian</span>
                <span className="font-mono-num">
                  {formatRupiah(completedOrder.change)}
                </span>
              </div>
            </div>

            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onGoToOrders}
                className="min-h-10 py-2.5 px-4 rounded-lg border border-[#DFC4BE] hover:bg-[#FBF8F6] text-xs font-semibold text-[#1C0A0A] cursor-pointer"
              >
                Lihat Data Pemesanan
              </button>
              <button
                type="button"
                onClick={handleStartNewOrder}
                className="min-h-10 py-2.5 px-4 rounded-lg bg-[#B81B18] hover:bg-[#26090A] text-[#FBF8F6] text-xs font-semibold border border-[#D5211E]/40 cursor-pointer"
              >
                Buat Pesanan Baru
              </button>
            </div>
          </div>
        </div>
      )}

      {isMounted &&
        showCartDetailModal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-cart-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowCartDetailModal(false);
            }}
            className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1C0A0A]/60 backdrop-blur-[2px] overflow-y-auto"
          >
            <div className="bg-white border border-[#EBDAD6] rounded-t-2xl sm:rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-2xl sm:my-auto">
              <div className="px-6 py-4 bg-[#26090A] text-[#FBF8F6] flex items-center justify-between shrink-0">
                <div>
                  <h3 id="mobile-cart-title" className="font-display text-lg font-semibold">
                    Detail Pesanan Dipilih
                  </h3>
                  <p className="text-xs text-[#F5D5D3]">
                    {cartItems.length} menu · {totalQty} porsi
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCartDetailModal(false)}
                  aria-label="Tutup detail pesanan"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#EBDAD6] hover:text-white cursor-pointer"
                >
                  <X aria-hidden="true" className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 divide-y divide-[#EBDAD6] overflow-y-auto flex-1">
                {cartItems.map((item) => {
                  const matchedMenu = menus.find((m) => m.id === item.menuId);
                  return (
                    <div
                      key={item.menuId}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-10 rounded-md overflow-hidden border border-[#EBDAD6] shrink-0">
                          <MenuPhoto
                            src={matchedMenu?.foto}
                            alt={item.nama}
                            kategori={item.kategori}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1C0A0A] truncate">
                            {item.nama}
                          </p>
                          <p className="font-mono-num text-[11px] text-[#664848]">
                            {formatRupiah(item.hargaJual)} × {item.qty} ={' '}
                            <span className="font-semibold text-[#B81B18]">
                              {formatRupiah(item.hargaJual * item.qty)}
                            </span>
                          </p>
                          {item.catatanItem && (
                            <p className="text-[11px] text-[#B81B18]">
                              Catatan: {item.catatanItem}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Kurangi ${item.nama}`}
                          onClick={() => updateCartQty(item.menuId, -1)}
                          className="w-8 h-8 rounded border border-[#DFC4BE] flex items-center justify-center cursor-pointer"
                        >
                          <Minus aria-hidden="true" className="w-3 h-3" />
                        </button>
                        <span className="font-mono-num text-xs font-semibold w-5 text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${item.nama}`}
                          onClick={() => updateCartQty(item.menuId, 1)}
                          className="w-8 h-8 rounded border border-[#DFC4BE] flex items-center justify-center cursor-pointer"
                        >
                          <Plus aria-hidden="true" className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-5 bg-[#FBF8F6] border-t border-[#EBDAD6] space-y-3 shrink-0">
                <div className="flex items-center justify-between text-sm font-semibold text-[#1C0A0A]">
                  <span>Total Sementara</span>
                  <span className="font-mono-num text-lg text-[#B81B18]">
                    {formatRupiah(totalHarga)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleParkCurrentDraft}
                    className="min-h-10 py-2.5 px-3 rounded-lg border border-[#D5211E] bg-white text-xs font-semibold text-[#B81B18] cursor-pointer"
                  >
                    Simpan Sementara
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCartDetailModal(false);
                      setStep(2);
                    }}
                    className="min-h-10 py-2.5 px-3 rounded-lg bg-[#B81B18] text-[#FBF8F6] text-xs font-semibold cursor-pointer"
                  >
                    Lanjut Pembayaran
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {isMounted &&
        activeModalMenu &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-menu-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveModalMenu(null);
            }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#1C0A0A]/60 backdrop-blur-[2px] overflow-y-auto"
          >
            <div className="bg-white border border-[#EBDAD6] rounded-xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden shadow-2xl my-auto">
              <div className="relative h-44 sm:h-52 w-full bg-[#F5ECEA] shrink-0">
                <MenuPhoto
                  src={activeModalMenu.foto}
                  alt={activeModalMenu.nama}
                  kategori={activeModalMenu.kategori}
                  className="w-full h-full"
                />
                <button
                  type="button"
                  onClick={() => setActiveModalMenu(null)}
                  aria-label="Tutup detail menu"
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#1C0A0A]/80 text-[#FBF8F6] hover:bg-[#1C0A0A] flex items-center justify-center cursor-pointer"
                >
                  <X aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmModalItem} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <p className="text-xs text-[#B81B18] font-medium">
                    {activeModalMenu.kode} · {activeModalMenu.kategori}
                  </p>
                  <h3
                    id="modal-menu-title"
                    className="font-display text-xl font-semibold text-[#1C0A0A] mt-0.5"
                  >
                    {activeModalMenu.nama}
                  </h3>
                  <p className="text-xs text-[#664848] mt-1">
                    {activeModalMenu.deskripsi}
                  </p>
                  <p className="font-mono-num text-base font-semibold text-[#B81B18] mt-2">
                    {formatRupiah(activeModalMenu.hargaJual)}
                  </p>
                  <p
                    className={`text-xs font-medium mt-1 ${
                      activeModalMenu.stok <= LOW_STOCK_THRESHOLD
                        ? 'text-[#B45309]'
                        : 'text-[#664848]'
                    }`}
                  >
                    {activeModalMenu.stok <= LOW_STOCK_THRESHOLD
                      ? `⚠ Stok menipis: tersisa ${activeModalMenu.stok} porsi`
                      : `Stok tersedia: ${activeModalMenu.stok} porsi`}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="modal-item-note"
                    className="block text-xs font-semibold text-[#1C0A0A] mb-1.5"
                  >
                    Catatan Menu (Opsional)
                  </label>
                  <input
                    id="modal-item-note"
                    type="text"
                    value={modalNote}
                    onChange={(e) => setModalNote(e.target.value)}
                    placeholder="Contoh: Pedas sedang, tanpa bawang"
                    className="w-full min-h-10 px-3.5 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-xs text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-semibold text-[#1C0A0A]">Jumlah Porsi</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      aria-label="Kurangi jumlah"
                      className="w-9 h-9 rounded-lg border border-[#DFC4BE] bg-[#FBF8F6] hover:bg-[#F5ECEA] flex items-center justify-center text-[#1C0A0A] cursor-pointer"
                    >
                      <Minus aria-hidden="true" className="w-4 h-4" />
                    </button>
                    <span className="font-mono-num text-base font-semibold w-6 text-center text-[#1C0A0A]">
                      {modalQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.min(activeModalMenu.stok, q + 1))}
                      disabled={modalQty >= activeModalMenu.stok}
                      aria-label="Tambah jumlah"
                      className="w-9 h-9 rounded-lg bg-[#B81B18] text-[#FBF8F6] hover:bg-[#26090A] disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                    >
                      <Plus aria-hidden="true" className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-11 py-3 px-4 rounded-lg bg-[#B81B18] hover:bg-[#26090A] text-[#FBF8F6] text-sm font-semibold border border-[#D5211E]/40 transition-colors cursor-pointer"
                >
                  {cartItems.some((i) => i.menuId === activeModalMenu.id)
                    ? `Perbarui Pesanan · ${formatRupiah(activeModalMenu.hargaJual * modalQty)}`
                    : `Tambah ke Pesanan · ${formatRupiah(activeModalMenu.hargaJual * modalQty)}`}
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
