'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Eye,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { todayISO } from '../utils/date';
import {
  MenuCategory,
  MenuItem,
  Order,
  OrderItem,
  PaymentMethod,
  UserAccount,
} from '../types/masakini';
import { formatRupiah, generateOrderCode } from '../utils/formatters';
import { MenuPhoto } from './MenuPhoto';

interface PendataanPemesananViewProps {
  user: UserAccount;
  menus: MenuItem[];
  ordersCount: number;
  onSaveOrder: (newOrder: Order) => Promise<Order | null>;
  onGoToOrders: () => void;
}

type OrderStep = 1 | 2 | 3; // 1: Pilih Menu & Cek Detail, 2: Pembayaran & Selesai, 3: Struk Konfirmasi

export const PendataanPemesananView: React.FC<PendataanPemesananViewProps> = ({
  user,
  menus,
  ordersCount,
  onSaveOrder,
  onGoToOrders,
}) => {
  const [step, setStep] = useState<OrderStep>(1);

  // Step 1: Menu Catalog + Cart
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | MenuCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartItems, setCartItems] = useState<OrderItem[]>([]);

  // Gacoan-style Item Qty Popup Modal
  const [activeModalMenu, setActiveModalMenu] = useState<MenuItem | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [modalNote, setModalNote] = useState('');

  // Mobile/Quick "Cek Detail Pesanan" Modal
  const [showCartDetailModal, setShowCartDetailModal] = useState(false);

  // Step 2: Pelanggan, Catatan & Metode Pembayaran
  const [namaPelanggan, setNamaPelanggan] = useState('');
  const [catatanUmum, setCatatanUmum] = useState('');
  const [metodePembayaran, setMetodePembayaran] = useState<PaymentMethod>('Tunai');
  const [uangDiterima, setUangDiterima] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Step 3: Completed Receipt
  const [completedOrder, setCompletedOrder] = useState<{
    order: Order;
    cashPaid: number;
    change: number;
  } | null>(null);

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

  // Klik menu -> buka popup qty & catatan
  const handleClickMenuCard = (menu: MenuItem) => {
    if (!menu.tersedia) return;
    const existing = cartItems.find((i) => i.menuId === menu.id);
    setActiveModalMenu(menu);
    setModalQty(existing ? existing.qty : 1);
    setModalNote(existing?.catatanItem || '');
  };

  // Konfirmasi tambah/perbarui item dari popup
  const handleConfirmModalItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalMenu) return;

    setCartItems((prev) => {
      const existing = prev.find((i) => i.menuId === activeModalMenu.id);
      if (existing) {
        return prev.map((i) =>
          i.menuId === activeModalMenu.id
            ? { ...i, qty: modalQty, catatanItem: modalNote.trim() || undefined }
            : i
        );
      }
      return [
        ...prev,
        {
          menuId: activeModalMenu.id,
          kode: activeModalMenu.kode,
          nama: activeModalMenu.nama,
          kategori: activeModalMenu.kategori,
          hargaJual: activeModalMenu.hargaJual,
          hpp: activeModalMenu.hpp,
          qty: modalQty,
          catatanItem: modalNote.trim() || undefined,
        },
      ];
    });

    setActiveModalMenu(null);
  };

  const updateCartQty = (menuId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) => (i.menuId === menuId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const removeCartItem = (menuId: string) => {
    setCartItems((prev) => prev.filter((i) => i.menuId !== menuId));
  };

  const numericCashPaid = Number(uangDiterima) || 0;
  const kembalian =
    metodePembayaran === 'Tunai' ? Math.max(0, numericCashPaid - totalHarga) : 0;

  // Selesaikan pesanan (Finish)
  const handleFinishOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPelanggan.trim() || cartItems.length === 0) {
      setCheckoutError('Data pesanan belum lengkap');
      return;
    }

    if (metodePembayaran === 'Tunai' && uangDiterima !== '' && numericCashPaid < totalHarga) {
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
      metodePembayaran,
      catatan: combinedCatatan || '-',
      items: cartItems,
      totalHarga,
      totalHpp,
      status: 'Menunggu',
      dibuatOleh: user.nama,
    };

    const cashUsed =
      metodePembayaran === 'Tunai'
        ? numericCashPaid > 0
          ? numericCashPaid
          : totalHarga
        : totalHarga;

    setIsSaving(true);
    setCheckoutError('');
    const saved = await onSaveOrder(draftOrder);
    setIsSaving(false);

    if (!saved) {
      setCheckoutError('Gagal menyimpan pesanan ke database. Coba lagi.');
      return;
    }

    setCompletedOrder({
      order: saved,
      cashPaid: cashUsed,
      change: Math.max(0, cashUsed - saved.totalHarga),
    });
    setStep(3);
  };

  const handleStartNewOrder = () => {
    setStep(1);
    setCartItems([]);
    setNamaPelanggan('');
    setCatatanUmum('');
    setMetodePembayaran('Tunai');
    setUangDiterima('');
    setCompletedOrder(null);
    setCheckoutError('');
  };

  return (
    <div className="space-y-6 pb-24 xl:pb-6">
      {/* Header & Stepper */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E6DDD0]">
        <div>
          <p className="text-xs font-medium text-[#8F6314] mb-1">
            Use Case 03 · Pendataan Pemesanan
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#2B0A11]">
            Buat Pesanan Baru
          </h2>
        </div>

        {step !== 3 && (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                step === 1
                  ? 'bg-[#5C1624] text-[#FAF6F0] border border-[#C99A3E]/50'
                  : 'bg-[#F7EFE0] text-[#5C1624] border border-[#DEC078]'
              }`}
            >
              <span className="font-mono-num">01</span>
              <span>Pilih Menu &amp; Qty</span>
            </button>

            <span className="text-[#C99A3E] text-xs" aria-hidden="true">
              →
            </span>

            <button
              type="button"
              disabled={cartItems.length === 0}
              onClick={() => cartItems.length > 0 && setStep(2)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                step === 2
                  ? 'bg-[#5C1624] text-[#FAF6F0] border border-[#C99A3E]/50 cursor-pointer'
                  : cartItems.length > 0
                    ? 'bg-white text-[#2B0A11] border border-[#E6DDD0] hover:border-[#C99A3E] cursor-pointer'
                    : 'bg-[#F3ECE1]/60 text-[#9D8589] border border-[#E6DDD0] cursor-not-allowed'
              }`}
            >
              <span className="font-mono-num">02</span>
              <span>Pembayaran &amp; Selesai</span>
            </button>
          </div>
        )}
      </div>

      {/* ============================================================
          STEP 1: PILIH MENU & QTY + CEK DETAIL PESANAN LANGSUNG
         ============================================================ */}
      {step === 1 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Filter & Menu Grid */}
          <div className="xl:col-span-8 space-y-5">
            {/* Search & Category Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E6DDD0] rounded-xl px-4 py-3">
              <div className="flex items-center p-1 bg-[#F3ECE1] border border-[#E6DDD0] rounded-lg">
                {(['Semua', 'Makanan', 'Minuman'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-[#5C1624] text-[#FAF6F0]'
                        : 'text-[#755057] hover:text-[#2B0A11]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-4 h-4 text-[#755057] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atau kode menu..."
                  className="pl-9 pr-3 py-1.5 w-full sm:w-56 rounded-lg bg-[#FAF6F0] border border-[#D6C8B4] text-xs text-[#2B0A11] placeholder:text-[#9D8589] focus:outline-none focus:border-[#5C1624]"
                />
              </div>
            </div>

            {/* Menu Cards */}
            {filteredMenus.length === 0 ? (
              <div className="bg-white border border-[#E6DDD0] rounded-xl p-10 text-center">
                <p className="text-sm font-medium text-[#2B0A11]">
                  Menu tidak ditemukan untuk kata kunci tersebut.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('Semua');
                    setSearchQuery('');
                  }}
                  className="mt-3 text-xs font-semibold text-[#5C1624] hover:underline cursor-pointer"
                >
                  Reset Pencarian
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMenus.map((menu) => {
                  const inCart = cartItems.find((i) => i.menuId === menu.id);
                  return (
                    <div
                      key={menu.id}
                      onClick={() => handleClickMenuCard(menu)}
                      role="button"
                      tabIndex={menu.tersedia ? 0 : -1}
                      onKeyDown={(e) => {
                        if (menu.tersedia && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          handleClickMenuCard(menu);
                        }
                      }}
                      className={`group text-left rounded-xl border transition-colors flex flex-col justify-between overflow-hidden ${
                        !menu.tersedia
                          ? 'bg-[#F3ECE1]/50 border-[#E6DDD0] opacity-60 cursor-not-allowed'
                          : inCart
                            ? 'bg-white border-[#8F6314] ring-1 ring-[#C99A3E]/50 cursor-pointer'
                            : 'bg-white border-[#E6DDD0] hover:border-[#C99A3E] cursor-pointer'
                      }`}
                    >
                      <div>
                        <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E6DDD0]/80 bg-[#F3ECE1]">
                          <MenuPhoto
                            src={menu.foto}
                            alt={menu.nama}
                            kategori={menu.kategori}
                            className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>

                        <div className="p-4 pb-3">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#755057] mb-1">
                            <span>
                              {menu.kode} · {menu.kategori}
                            </span>
                            {!menu.tersedia ? (
                              <span className="text-[#9E2A2B] font-semibold">Habis</span>
                            ) : inCart ? (
                              <span className="font-mono-num font-semibold text-[#5C1624]">
                                {inCart.qty}× dipesan
                              </span>
                            ) : null}
                          </div>
                          <h3 className="font-semibold text-[#2B0A11] text-sm leading-snug">
                            {menu.nama}
                          </h3>
                          <p className="text-xs text-[#755057] mt-1 line-clamp-2">
                            {menu.deskripsi}
                          </p>
                        </div>
                      </div>

                      <div className="mx-4 mb-4 pt-3 border-t border-[#E6DDD0]/80 flex items-center justify-between gap-2">
                        <span className="font-mono-num text-sm font-semibold text-[#5C1624]">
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
                              className="w-7 h-7 rounded-md border border-[#D6C8B4] bg-[#FAF6F0] hover:bg-[#F3ECE1] flex items-center justify-center text-[#2B0A11] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono-num text-xs font-semibold w-5 text-center text-[#2B0A11]">
                              {inCart.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(menu.id, 1)}
                              aria-label={`Tambah ${menu.nama}`}
                              className="w-7 h-7 rounded-md bg-[#5C1624] text-[#FAF6F0] hover:bg-[#47101B] flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8F6314]">
                            <Plus className="w-3.5 h-3.5" />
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

          {/* Right (Desktop): Live Panel Cek Detail Pesanan yang Sudah Dipilih */}
          <aside className="hidden xl:block xl:col-span-4 bg-white border border-[#E6DDD0] rounded-xl overflow-hidden sticky top-24">
            <div className="px-5 py-4 bg-[#47101B] text-[#FAF6F0] flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">
                  Detail Pesanan Dipilih
                </h3>
                <p className="text-xs text-[#DEC078]">
                  {cartItems.length === 0
                    ? 'Belum ada item dipilih'
                    : `${cartItems.length} menu · ${totalQty} porsi`}
                </p>
              </div>
              <ShoppingBag className="w-5 h-5 text-[#DEC078]" />
            </div>

            {cartItems.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#2B0A11]">
                  Keranjang masih kosong
                </p>
                <p className="text-xs text-[#755057] leading-relaxed">
                  Klik menu di sebelah kiri untuk menentukan jumlah porsi dan melihat rincian
                  pesanan di sini.
                </p>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="divide-y divide-[#E6DDD0] max-h-[380px] overflow-y-auto pr-1">
                  {cartItems.map((item) => {
                    const matchedMenu = menus.find((m) => m.id === item.menuId);
                    return (
                      <div
                        key={item.menuId}
                        className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-11 h-9 rounded-md overflow-hidden border border-[#E6DDD0] shrink-0 mt-0.5">
                            <MenuPhoto
                              src={matchedMenu?.foto}
                              alt={item.nama}
                              kategori={item.kategori}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#2B0A11] leading-snug">
                              {item.nama}
                            </p>
                            <p className="font-mono-num text-[11px] text-[#755057] mt-0.5">
                              {formatRupiah(item.hargaJual)} × {item.qty} ={' '}
                              <span className="font-semibold text-[#5C1624]">
                                {formatRupiah(item.hargaJual * item.qty)}
                              </span>
                            </p>
                            {item.catatanItem && (
                              <p className="text-[11px] text-[#8F6314] mt-0.5">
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
                            className="w-6 h-6 rounded border border-[#D6C8B4] hover:bg-[#F3ECE1] flex items-center justify-center text-[#2B0A11] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono-num text-xs font-semibold w-5 text-center">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.menuId, 1)}
                            aria-label={`Tambah ${item.nama}`}
                            className="w-6 h-6 rounded border border-[#D6C8B4] hover:bg-[#F3ECE1] flex items-center justify-center text-[#2B0A11] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.menuId)}
                            aria-label={`Hapus ${item.nama}`}
                            className="p-1 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer ml-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[#E6DDD0] space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#755057]">
                    <span>Total Porsi</span>
                    <span className="font-mono-num font-semibold text-[#2B0A11]">
                      {totalQty} porsi
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-base font-semibold text-[#2B0A11]">
                    <span>Subtotal</span>
                    <span className="font-mono-num text-lg text-[#5C1624]">
                      {formatRupiah(totalHarga)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#5C1624] hover:bg-[#47101B] text-[#FAF6F0] text-sm font-semibold border border-[#C99A3E]/40 transition-colors cursor-pointer"
                >
                  <span>Lanjut ke Pembayaran</span>
                  <ArrowRight className="w-4 h-4 text-[#DEC078]" />
                </button>
              </div>
            )}
          </aside>

          {/* Bottom Floating Bar for Mobile / Tablet (includes "Cek Detail" Modal trigger) */}
          {cartItems.length > 0 && (
            <div className="xl:hidden fixed bottom-4 left-4 right-4 z-30">
              <div className="bg-[#47101B] text-[#FAF6F0] border border-[#C99A3E]/60 rounded-xl px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#DEC078] font-medium">
                    {cartItems.length} menu · {totalQty} porsi
                  </p>
                  <p className="font-mono-num text-sm sm:text-base font-semibold text-[#FAF6F0] truncate">
                    {formatRupiah(totalHarga)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCartDetailModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#5C1624] hover:bg-[#782032] border border-[#C99A3E]/40 text-[#FAF6F0] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#DEC078]" />
                    <span>Cek Detail</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C99A3E] hover:bg-[#DEC078] text-[#2B0A11] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <span>Bayar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          STEP 2: PEMBAYARAN & KONFIRMASI (DI ATAS) + DETAIL PESANAN (DI BAWAH)
         ============================================================ */}
      {step === 2 && (
        <form onSubmit={handleFinishOrder} className="max-w-4xl mx-auto space-y-6">
          {/* Top: Pembayaran & Konfirmasi */}
          <div className="bg-white border border-[#E6DDD0] rounded-xl overflow-hidden">
            <div className="px-6 py-4 bg-[#47101B] text-[#FAF6F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold">
                  Pembayaran &amp; Konfirmasi
                </h3>
                <p className="text-xs text-[#DEC078]">
                  Isi nama pelanggan, pilih metode pembayaran, lalu selesaikan pesanan
                </p>
              </div>
              <span className="font-mono-num text-base font-semibold text-[#DEC078]">
                Total: {formatRupiah(totalHarga)}
              </span>
            </div>

            <div className="p-6 space-y-5">
              {checkoutError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 p-3.5 rounded-lg bg-[#FDF2F2] border border-[#9E2A2B]/30 text-[#7A1C1D] text-xs font-semibold"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#9E2A2B]" />
                  <span>{checkoutError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Left Column inside Payment Card: Customer Name & Kitchen Notes */}
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="checkout-customer"
                      className="block text-xs font-semibold text-[#2B0A11] mb-1.5"
                    >
                      Nama Pelanggan <span className="text-[#9E2A2B]">*</span>
                    </label>
                    <input
                      id="checkout-customer"
                      type="text"
                      value={namaPelanggan}
                      onChange={(e) => {
                        setNamaPelanggan(e.target.value);
                        if (checkoutError) setCheckoutError('');
                      }}
                      placeholder="Contoh: Ibu Siti / Kak Dimas"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6F0] border border-[#D6C8B4] text-sm text-[#2B0A11] placeholder:text-[#9D8589] focus:outline-none focus:border-[#5C1624]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="step2-notes"
                      className="block text-xs font-semibold text-[#2B0A11] mb-1.5"
                    >
                      Catatan Tambahan Dapur (Opsional)
                    </label>
                    <input
                      id="step2-notes"
                      type="text"
                      value={catatanUmum}
                      onChange={(e) => setCatatanUmum(e.target.value)}
                      placeholder="Contoh: Hidangkan minuman lebih dulu, sambal dipisah"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6F0] border border-[#D6C8B4] text-xs text-[#2B0A11] placeholder:text-[#9D8589] focus:outline-none focus:border-[#5C1624]"
                    />
                  </div>

                  <div className="pt-2 border-t border-[#E6DDD0] space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#755057]">
                      <span>Estimasi Modal (HPP)</span>
                      <span className="font-mono-num">{formatRupiah(totalHpp)}</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-semibold text-[#2B0A11]">
                      <span>Total Pembayaran</span>
                      <span className="font-mono-num text-xl text-[#5C1624]">
                        {formatRupiah(totalHarga)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column inside Payment Card: Payment Method & Tunai/QRIS/EDC */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#2B0A11] mb-2">
                      Metode Pembayaran
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: 'Tunai', label: 'Tunai', icon: Banknote },
                          { id: 'QRIS', label: 'QRIS', icon: QrCode },
                          { id: 'Transfer / EDC', label: 'EDC / TF', icon: CreditCard },
                        ] as const
                      ).map((pm) => {
                        const Icon = pm.icon;
                        const active = metodePembayaran === pm.id;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => {
                              setMetodePembayaran(pm.id);
                              setCheckoutError('');
                            }}
                            className={`p-3 rounded-lg border flex flex-col items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#5C1624] text-[#FAF6F0] border-[#C99A3E]'
                                : 'bg-[#FAF6F0] text-[#2B0A11] border-[#D6C8B4] hover:border-[#8F6314]'
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 ${active ? 'text-[#DEC078]' : 'text-[#5C1624]'}`}
                            />
                            <span>{pm.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {metodePembayaran === 'Tunai' && (
                    <div className="p-4 rounded-lg bg-[#FAF6F0] border border-[#E6DDD0] space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#2B0A11]">Uang Diterima (Rp)</span>
                        <button
                          type="button"
                          onClick={() => setUangDiterima(String(totalHarga))}
                          className="text-[11px] font-semibold text-[#8F6314] hover:underline cursor-pointer"
                        >
                          Uang Pas
                        </button>
                      </div>

                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={uangDiterima}
                        onChange={(e) => {
                          setUangDiterima(e.target.value);
                          if (checkoutError) setCheckoutError('');
                        }}
                        placeholder={String(totalHarga)}
                        className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#D6C8B4] font-mono-num text-sm text-[#2B0A11] focus:outline-none focus:border-[#5C1624]"
                      />

                      <div className="flex flex-wrap gap-1.5">
                        {[50000, 100000, 150000, 200000].map((nom) => (
                          <button
                            key={nom}
                            type="button"
                            onClick={() => setUangDiterima(String(nom))}
                            className="px-2.5 py-1 rounded border border-[#D6C8B4] bg-white hover:bg-[#F3ECE1] font-mono-num text-[11px] font-medium text-[#2B0A11] cursor-pointer"
                          >
                            {formatRupiah(nom)}
                          </button>
                        ))}
                      </div>

                      {uangDiterima !== '' && (
                        <div className="pt-2 border-t border-[#E6DDD0] flex items-center justify-between text-xs">
                          <span className="text-[#755057]">Kembalian</span>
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
                  )}

                  {metodePembayaran === 'QRIS' && (
                    <div className="p-4 rounded-lg bg-[#FAF6F0] border border-[#E6DDD0] text-center space-y-2">
                      <QrCode className="w-10 h-10 text-[#5C1624] mx-auto" />
                      <p className="text-xs font-semibold text-[#2B0A11]">QRIS UMKM Masakini</p>
                      <p className="text-[11px] text-[#755057]">
                        Pastikan pelanggan telah memindai QRIS senilai{' '}
                        <span className="font-mono-num font-semibold text-[#5C1624]">
                          {formatRupiah(totalHarga)}
                        </span>
                        .
                      </p>
                    </div>
                  )}

                  {metodePembayaran === 'Transfer / EDC' && (
                    <div className="p-4 rounded-lg bg-[#FAF6F0] border border-[#E6DDD0] space-y-1.5 text-xs">
                      <p className="font-semibold text-[#2B0A11]">
                        Pembayaran Non-Tunai (Transfer / Kartu EDC)
                      </p>
                      <p className="text-[#755057]">
                        Verifikasi bukti pembayaran sebesar{' '}
                        <span className="font-mono-num font-semibold text-[#5C1624]">
                          {formatRupiah(totalHarga)}
                        </span>
                        .
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-[#E6DDD0] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D6C8B4] hover:bg-[#FAF6F0] text-xs font-semibold text-[#2B0A11] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Menu</span>
                </button>
                <button
                  type="submit"
                  disabled={cartItems.length === 0 || isSaving}
                  className="sm:min-w-[240px] py-2.5 px-6 rounded-lg bg-[#5C1624] hover:bg-[#47101B] text-[#FAF6F0] text-sm font-semibold border border-[#C99A3E]/40 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isSaving ? 'Menyimpan Pesanan...' : 'Selesaikan Pesanan'}
                </button>
              </div>
            </div>
          </div>

          {/* Bottom: Detail Pesanan Anda */}
          <div className="bg-white border border-[#E6DDD0] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6DDD0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#2B0A11]">
                  Detail Pesanan Anda
                </h3>
                <p className="text-xs text-[#755057]">
                  {cartItems.length} menu · {totalQty} porsi yang akan diproses ke dapur
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F7EFE0] hover:bg-[#EFE2C8] border border-[#DEC078] text-[#5C1624] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Menu Lagi</span>
              </button>
            </div>

            <div className="divide-y divide-[#E6DDD0]">
              {cartItems.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-[#2B0A11]">
                    Keranjang pesanan masih kosong.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2 rounded-lg bg-[#5C1624] text-[#FAF6F0] text-xs font-semibold cursor-pointer"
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
                        <div className="w-14 h-11 rounded-lg overflow-hidden border border-[#E6DDD0] shrink-0">
                          <MenuPhoto
                            src={matchedMenu?.foto}
                            alt={item.nama}
                            kategori={item.kategori}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#2B0A11] truncate">
                            {item.nama}
                          </p>
                          <p className="font-mono-num text-xs text-[#755057]">
                            {formatRupiah(item.hargaJual)} × {item.qty} ={' '}
                            <span className="font-semibold text-[#5C1624]">
                              {formatRupiah(item.hargaJual * item.qty)}
                            </span>
                          </p>
                          {item.catatanItem && (
                            <p className="text-[11px] text-[#8F6314] mt-0.5">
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
                          className="w-7 h-7 rounded-md border border-[#D6C8B4] hover:bg-[#F3ECE1] flex items-center justify-center text-[#2B0A11] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono-num text-xs font-semibold w-6 text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.menuId, 1)}
                          aria-label={`Tambah ${item.nama}`}
                          className="w-7 h-7 rounded-md border border-[#D6C8B4] hover:bg-[#F3ECE1] flex items-center justify-center text-[#2B0A11] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCartItem(item.menuId)}
                          aria-label={`Hapus ${item.nama}`}
                          className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded-md cursor-pointer ml-1"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* ============================================================
          STEP 3: STRUK KONFIRMASI PESANAN SELESAI
         ============================================================ */}
      {step === 3 && completedOrder && (
        <div className="max-w-lg mx-auto bg-white border border-[#E6DDD0] rounded-xl overflow-hidden">
          <div className="px-6 py-6 bg-[#47101B] text-[#FAF6F0] text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-[#DEC078] mx-auto" />
            <h3 className="font-display text-2xl font-semibold">
              Pesanan Berhasil Disimpan
            </h3>
            <p className="font-mono-num text-xs text-[#DEC078]">
              Kode Pesanan: {completedOrder.order.kodePesanan}
            </p>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-3 gap-3 text-xs bg-[#FAF6F0] p-4 rounded-lg border border-[#E6DDD0]">
              <div>
                <p className="text-[#755057]">Pelanggan</p>
                <p className="font-semibold text-[#2B0A11] mt-0.5 truncate">
                  {completedOrder.order.namaPelanggan}
                </p>
              </div>
              <div>
                <p className="text-[#755057]">Metode Bayar</p>
                <p className="font-semibold text-[#5C1624] mt-0.5">
                  {completedOrder.order.metodePembayaran}
                </p>
              </div>
              <div>
                <p className="text-[#755057]">Waktu</p>
                <p className="font-mono-num font-semibold text-[#2B0A11] mt-0.5">
                  {completedOrder.order.waktu} WIB
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#E6DDD0] text-xs">
              {completedOrder.order.items.map((it) => (
                <div key={it.menuId} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#2B0A11]">
                      {it.qty}× {it.nama}
                    </p>
                    {it.catatanItem && (
                      <p className="text-[#8F6314] text-[11px]">{it.catatanItem}</p>
                    )}
                  </div>
                  <span className="font-mono-num font-semibold text-[#2B0A11]">
                    {formatRupiah(it.hargaJual * it.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#E6DDD0] space-y-1.5 text-sm">
              <div className="flex items-center justify-between font-semibold text-[#2B0A11]">
                <span>Total Bayar</span>
                <span className="font-mono-num text-base text-[#5C1624]">
                  {formatRupiah(completedOrder.order.totalHarga)}
                </span>
              </div>
              {completedOrder.order.metodePembayaran === 'Tunai' && (
                <>
                  <div className="flex items-center justify-between text-xs text-[#755057]">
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
                </>
              )}
            </div>

            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onGoToOrders}
                className="py-2.5 px-4 rounded-lg border border-[#D6C8B4] hover:bg-[#FAF6F0] text-xs font-semibold text-[#2B0A11] cursor-pointer"
              >
                Lihat Data Pemesanan
              </button>
              <button
                type="button"
                onClick={handleStartNewOrder}
                className="py-2.5 px-4 rounded-lg bg-[#5C1624] hover:bg-[#47101B] text-[#FAF6F0] text-xs font-semibold border border-[#C99A3E]/40 cursor-pointer"
              >
                Buat Pesanan Baru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: CEK DETAIL PESANAN DIPILIH (MOBILE / TABLET)
         ============================================================ */}
      {showCartDetailModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#2B0A11]/60 backdrop-blur-[2px]">
          <div className="bg-white border border-[#E6DDD0] rounded-t-2xl sm:rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-[#47101B] text-[#FAF6F0] flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">
                  Detail Pesanan Dipilih
                </h3>
                <p className="text-xs text-[#DEC078]">
                  {cartItems.length} menu · {totalQty} porsi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCartDetailModal(false)}
                aria-label="Tutup detail pesanan"
                className="p-1 text-[#E6DDD0] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 divide-y divide-[#E6DDD0] overflow-y-auto flex-1">
              {cartItems.map((item) => {
                const matchedMenu = menus.find((m) => m.id === item.menuId);
                return (
                  <div
                    key={item.menuId}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-10 rounded-md overflow-hidden border border-[#E6DDD0] shrink-0">
                        <MenuPhoto
                          src={matchedMenu?.foto}
                          alt={item.nama}
                          kategori={item.kategori}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#2B0A11] truncate">
                          {item.nama}
                        </p>
                        <p className="font-mono-num text-[11px] text-[#755057]">
                          {formatRupiah(item.hargaJual)} × {item.qty} ={' '}
                          <span className="font-semibold text-[#5C1624]">
                            {formatRupiah(item.hargaJual * item.qty)}
                          </span>
                        </p>
                        {item.catatanItem && (
                          <p className="text-[11px] text-[#8F6314]">
                            Catatan: {item.catatanItem}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.menuId, -1)}
                        className="w-7 h-7 rounded border border-[#D6C8B4] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono-num text-xs font-semibold w-5 text-center">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.menuId, 1)}
                        className="w-7 h-7 rounded border border-[#D6C8B4] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-5 bg-[#FAF6F0] border-t border-[#E6DDD0] space-y-3">
              <div className="flex items-center justify-between text-sm font-semibold text-[#2B0A11]">
                <span>Total Sementara</span>
                <span className="font-mono-num text-lg text-[#5C1624]">
                  {formatRupiah(totalHarga)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowCartDetailModal(false)}
                  className="py-2.5 px-4 rounded-lg border border-[#D6C8B4] bg-white text-xs font-semibold text-[#2B0A11] cursor-pointer"
                >
                  Tambah Menu Lagi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCartDetailModal(false);
                    setStep(2);
                  }}
                  className="py-2.5 px-4 rounded-lg bg-[#5C1624] text-[#FAF6F0] text-xs font-semibold cursor-pointer"
                >
                  Lanjut Pembayaran
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: PILIH QTY & CATATAN MENU (GACOAN-STYLE)
         ============================================================ */}
      {activeModalMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B0A11]/60 backdrop-blur-[2px]">
          <div className="bg-white border border-[#E6DDD0] rounded-xl w-full max-w-md overflow-hidden">
            <div className="relative aspect-[4/3] w-full bg-[#F3ECE1]">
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
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#2B0A11]/80 text-[#FAF6F0] hover:bg-[#2B0A11] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmModalItem} className="p-6 space-y-5">
              <div>
                <p className="text-xs text-[#8F6314] font-medium">
                  {activeModalMenu.kode} · {activeModalMenu.kategori}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#2B0A11] mt-0.5">
                  {activeModalMenu.nama}
                </h3>
                <p className="text-xs text-[#755057] mt-1">
                  {activeModalMenu.deskripsi}
                </p>
                <p className="font-mono-num text-base font-semibold text-[#5C1624] mt-2">
                  {formatRupiah(activeModalMenu.hargaJual)}
                </p>
              </div>

              <div>
                <label
                  htmlFor="modal-item-note"
                  className="block text-xs font-semibold text-[#2B0A11] mb-1.5"
                >
                  Catatan Menu (Opsional)
                </label>
                <input
                  id="modal-item-note"
                  type="text"
                  value={modalNote}
                  onChange={(e) => setModalNote(e.target.value)}
                  placeholder="Contoh: Pedas sedang, tanpa bawang"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#D6C8B4] text-xs text-[#2B0A11] focus:outline-none focus:border-[#5C1624]"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-[#2B0A11]">Jumlah Porsi</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                    aria-label="Kurangi jumlah"
                    className="w-9 h-9 rounded-lg border border-[#D6C8B4] bg-[#FAF6F0] hover:bg-[#F3ECE1] flex items-center justify-center text-[#2B0A11] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-mono-num text-base font-semibold w-6 text-center text-[#2B0A11]">
                    {modalQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setModalQty((q) => q + 1)}
                    aria-label="Tambah jumlah"
                    className="w-9 h-9 rounded-lg bg-[#5C1624] text-[#FAF6F0] hover:bg-[#47101B] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-lg bg-[#5C1624] hover:bg-[#47101B] text-[#FAF6F0] text-sm font-semibold border border-[#C99A3E]/40 transition-colors cursor-pointer"
              >
                {cartItems.some((i) => i.menuId === activeModalMenu.id)
                  ? `Perbarui Pesanan · ${formatRupiah(activeModalMenu.hargaJual * modalQty)}`
                  : `Tambah ke Pesanan · ${formatRupiah(activeModalMenu.hargaJual * modalQty)}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
