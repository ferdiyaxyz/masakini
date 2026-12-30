'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { LOW_STOCK_THRESHOLD, MenuCategory, MenuItem } from '../types/masakini';
import { formatRupiah, generateMenuCode } from '../utils/formatters';
import { MenuPhoto } from './MenuPhoto';

interface KelolaMenuViewProps {
  menus: MenuItem[];
  isCatalogLoading?: boolean;
  onRefreshCatalog?: () => Promise<void>;
  onAddMenu: (menu: MenuItem) => Promise<boolean> | void;
  onUpdateMenu: (id: string, updated: Partial<MenuItem>) => Promise<boolean> | void;
  onDeleteMenu: (id: string) => void;
  externalOpenCreate?: boolean;
  onConsumeExternalOpenCreate?: () => void;
}

export const KelolaMenuView: React.FC<KelolaMenuViewProps> = ({
  menus,
  isCatalogLoading = false,
  onRefreshCatalog,
  onAddMenu,
  onUpdateMenu,
  onDeleteMenu,
  externalOpenCreate,
  onConsumeExternalOpenCreate,
}) => {
  const [isMounted, setIsMounted] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | MenuCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);

  // Form fields
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<MenuCategory>('Makanan');
  const [hargaJual, setHargaJual] = useState('');
  const [hpp, setHpp] = useState('');
  const [stok, setStok] = useState('20');
  const [deskripsi, setDeskripsi] = useState('');
  const [tersedia, setTersedia] = useState(true);
  const [foto, setFoto] = useState('');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const openCreateModal = useCallback(() => {
    setEditingItem(null);
    setNama('');
    setKategori('Makanan');
    setHargaJual('');
    setHpp('');
    setStok('20');
    setDeskripsi('');
    setTersedia(true);
    setFoto('');
    setIsModalOpen(true);
  }, []);

  useEffect(() => {
    if (externalOpenCreate) {
      openCreateModal();
      onConsumeExternalOpenCreate?.();
    }
  }, [externalOpenCreate, openCreateModal, onConsumeExternalOpenCreate]);

  useEffect(() => {
    if (!isModalOpen && !deletingItem) {
      document.body.style.removeProperty('overflow');
      return;
    }

    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsModalOpen(false);
        setDeletingItem(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.removeProperty('overflow');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isModalOpen, deletingItem]);

  const filteredMenus = useMemo(() => {
    return menus.filter((m) => {
      const matchCat = categoryFilter === 'Semua' || m.kategori === categoryFilter;
      const matchSearch =
        m.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.kode.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [menus, categoryFilter, searchQuery]);

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setNama(item.nama);
    setKategori(item.kategori);
    setHargaJual(String(item.hargaJual));
    setHpp(String(item.hpp));
    setStok(String(item.stok ?? 0));
    setDeskripsi(item.deskripsi);
    setTersedia(item.tersedia);
    setFoto(item.foto || '');
    setIsModalOpen(true);
  };

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    const maxBytes = 4.5 * 1024 * 1024;

    const readRaw = () => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setFoto(reader.result);
        }
      };
      reader.readAsDataURL(file);
    };

    // Jika format standar & ukuran <= 4.5 MB, langsung pakai file asli tanpa kompresi
    if (allowedMimes.has(file.type) && file.size <= maxBytes) {
      readRaw();
      return;
    }

    // Jika ukuran > 4.5 MB atau format non-standar (mis. AVIF/BMP), konversi ke JPEG tajam max 1600px
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1600;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setFoto(canvas.toDataURL('image/jpeg', 0.92));
        } else {
          readRaw();
        }
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      readRaw();
    };
    img.src = objectUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(0, Number(hargaJual) || 0);
    const numericHpp = Math.max(0, Number(hpp) || 0);
    const numericStok = Math.max(0, Math.floor(Number(stok) || 0));
    if (!nama.trim() || numericPrice <= 0) return;

    const effectiveTersedia = numericStok === 0 ? false : tersedia;

    setIsModalOpen(false);

    if (editingItem) {
      const ok = await onUpdateMenu(editingItem.id, {
        nama: nama.trim(),
        kategori,
        hargaJual: numericPrice,
        hpp: numericHpp,
        stok: numericStok,
        deskripsi: deskripsi.trim() || 'Sajian pilihan khas Masakini.',
        tersedia: effectiveTersedia,
        foto: foto.trim() || undefined,
      });
      if (ok !== false) {
        setFeedbackMsg(`Menu "${nama.trim()}" berhasil diperbarui`);
      }
    } else {
      const existingCodes = menus.map((m) => m.kode);
      const newItem: MenuItem = {
        id: `m-${Date.now()}`,
        kode: generateMenuCode(kategori, existingCodes),
        nama: nama.trim(),
        kategori,
        hargaJual: numericPrice,
        hpp: numericHpp,
        stok: numericStok,
        deskripsi: deskripsi.trim() || 'Sajian pilihan khas Masakini.',
        tersedia: effectiveTersedia,
        foto: foto.trim() || undefined,
      };
      const ok = await onAddMenu(newItem);
      if (ok !== false) {
        setFeedbackMsg(`Menu baru "${newItem.nama}" berhasil ditambahkan`);
      }
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    const deletedName = deletingItem.nama;
    onDeleteMenu(deletingItem.id);
    setDeletingItem(null);
    setFeedbackMsg(`Menu "${deletedName}" berhasil dihapus`);
  };

  const previewSell = Number(hargaJual) || 0;
  const previewHpp = Number(hpp) || 0;
  const previewMargin = previewSell - previewHpp;
  const lowStockMenus = useMemo(
    () => menus.filter((m) => m.stok <= LOW_STOCK_THRESHOLD).sort((a, b) => a.stok - b.stok),
    [menus]
  );

  const modalContent = (
    <>
      {/* Add / Edit Menu Modal */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#1C0A0A]/55 backdrop-blur-[2px] overflow-y-auto"
        >
          <div className="bg-white border border-[#EBDAD6] rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-xl my-auto">
            <div className="px-6 py-4 bg-[#26090A] text-[#FBF8F6] flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display text-lg font-semibold">
                  {editingItem ? 'Ubah Menu Masakini' : 'Tambah Menu Baru'}
                </h3>
                <p className="text-xs text-[#F5D5D3]">
                  Isi detail nama, kategori, harga jual, dan modal HPP per porsi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup form menu"
                className="p-1 text-[#EBDAD6] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                  Nama Menu <span className="text-[#9E2A2B]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Ayam Geprek Sambal Matah"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                    Kategori
                  </label>
                  <select
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value as MenuCategory)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                  >
                    <option value="Makanan">Makanan</option>
                    <option value="Minuman">Minuman</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                    Status Ketersediaan
                  </label>
                  <select
                    value={tersedia ? 'tersedia' : 'habis'}
                    onChange={(e) => setTersedia(e.target.value === 'tersedia')}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                  >
                    <option value="tersedia">Tersedia</option>
                    <option value="habis">Habis</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                    Harga Jual (Rp) <span className="text-[#9E2A2B]">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    step={1}
                    value={hargaJual}
                    onChange={(e) => setHargaJual(e.target.value)}
                    placeholder="25000"
                    className="w-full px-3.5 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] font-mono-num text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                    HPP / Modal (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={hpp}
                    onChange={(e) => setHpp(e.target.value)}
                    placeholder="11000"
                    className="w-full px-3.5 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] font-mono-num text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                    Stok (Porsi) <span className="text-[#9E2A2B]">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={stok}
                    onChange={(e) => setStok(e.target.value)}
                    placeholder="20"
                    className="w-full px-3.5 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] font-mono-num text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                  />
                </div>
              </div>

              {Number(stok) <= LOW_STOCK_THRESHOLD && (
                <div className="px-3.5 py-2 rounded-lg bg-[#FFFBEB] border border-[#F59E0B]/40 flex items-center gap-2 text-xs text-[#92400E]">
                  <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span>
                    {Number(stok) <= 0
                      ? 'Stok 0 akan menandai menu ini sebagai Habis / tidak dapat dipesan.'
                      : `Stok ≤ ${LOW_STOCK_THRESHOLD} porsi akan memunculkan peringatan stok menipis.`}
                  </span>
                </div>
              )}

              {previewSell > 0 && (
                <div className="px-4 py-2.5 rounded-lg bg-[#FDECEB] border border-[#F5D5D3]/60 flex items-center justify-between text-xs">
                  <span className="text-[#664848]">Estimasi Selisih Margin per Porsi</span>
                  <span className="font-mono-num font-semibold text-[#B81B18]">
                    {formatRupiah(previewMargin)} (
                    {Math.round((previewMargin / previewSell) * 100)}%)
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1C0A0A] mb-1.5">
                  Foto Menu
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-18 rounded-lg overflow-hidden border border-[#DFC4BE] shrink-0">
                    <MenuPhoto
                      src={foto || undefined}
                      alt={nama || 'Preview menu'}
                      kategori={kategori}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5ECEA] hover:bg-[#EBDAD6] border border-[#DFC4BE] text-xs font-semibold text-[#1C0A0A] cursor-pointer transition-colors">
                      <ImagePlus className="w-3.5 h-3.5 text-[#B81B18]" />
                      <span>Pilih Foto dari Perangkat</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoFileChange}
                        className="sr-only"
                      />
                    </label>
                    {foto && (
                      <button
                        type="button"
                        onClick={() => setFoto('')}
                        className="block text-[11px] font-medium text-[#9E2A2B] hover:underline cursor-pointer"
                      >
                        Hapus foto
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C0A0A] mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={2}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Keterangan singkat komposisi menu"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-sm text-[#1C0A0A] focus:outline-none focus:border-[#B81B18]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#DFC4BE] text-xs font-semibold text-[#1C0A0A] hover:bg-[#FBF8F6] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#B81B18] hover:bg-[#26090A] text-[#FBF8F6] text-xs font-semibold border border-[#D5211E]/40 cursor-pointer"
                >
                  {editingItem ? 'Simpan Perubahan' : 'Simpan Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Menu Confirmation */}
      {deletingItem && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#1C0A0A]/55 backdrop-blur-[2px]">
          <div className="bg-white border border-[#EBDAD6] rounded-xl w-full max-w-sm p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-[#1C0A0A]">
              Hapus Menu &ldquo;{deletingItem.nama}&rdquo;?
            </h3>
            <p className="text-xs text-[#664848] leading-relaxed">
              Menu ini akan dihapus dari daftar katalog pemesanan aktif. Data pesanan lama tetap
              tersimpan di riwayat laporan.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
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
    </>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B81B18] mb-1">
            Use Case 02 · Mengelola Menu Makanan &amp; Minuman
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#1C0A0A]">
            Katalog Menu &amp; Struktur HPP
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 bg-[#F5ECEA] border border-[#EBDAD6] rounded-lg">
            {(['Semua', 'Makanan', 'Minuman'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#B81B18] text-[#FBF8F6]'
                    : 'text-[#664848] hover:text-[#1C0A0A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#664848] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              aria-label="Cari menu atau kode"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu atau kode..."
              className="min-h-10 pl-9 pr-3 py-1.5 w-48 rounded-lg bg-white border border-[#DFC4BE] text-xs text-[#1C0A0A] placeholder:text-[#664848]/75 focus:border-[#B81B18]"
            />
          </div>

          {onRefreshCatalog && (
            <button
              type="button"
              onClick={() => onRefreshCatalog()}
              disabled={isCatalogLoading}
              aria-label="Muat ulang daftar menu"
              className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F5ECEA] border border-[#DFC4BE] text-xs font-semibold text-[#1C0A0A] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                aria-hidden="true"
                className={`w-3.5 h-3.5 text-[#B81B18] ${isCatalogLoading ? 'animate-spin' : ''}`}
              />
              <span>{isCatalogLoading ? 'Memuat...' : 'Muat Ulang'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B81B18] hover:bg-[#26090A] text-[#FBF8F6] text-xs font-semibold border border-[#D5211E]/40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus aria-hidden="true" className="w-3.5 h-3.5 text-[#F5D5D3]" />
            <span>Tambah Menu</span>
          </button>
        </div>
      </div>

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

      {isCatalogLoading && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#FDECEB] border border-[#F5D5D3] text-xs font-semibold text-[#B81B18]"
        >
          <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin text-[#B81B18]" />
          <span>Memuat katalog barang &amp; menu terbaru dari server...</span>
        </div>
      )}

      {lowStockMenus.length > 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/40 text-[#78350F]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-semibold">
                Peringatan Stok Produk Menipis ({lowStockMenus.length} menu ≤ {LOW_STOCK_THRESHOLD}{' '}
                porsi)
              </p>
              <p className="text-[#92400E] leading-relaxed">
                {lowStockMenus
                  .map((m) => `${m.nama} (${m.stok === 0 ? 'Habis' : `sisa ${m.stok}`})`)
                  .join(' · ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Menu Table */}
      <div className="bg-white border border-[#EBDAD6] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EBDAD6] bg-[#FBF8F6] text-[11px] font-semibold text-[#664848]">
                <th className="py-3.5 px-5">Kode</th>
                <th className="py-3.5 px-4">Nama Menu</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4 text-right">Harga Jual</th>
                <th className="py-3.5 px-4 text-right">HPP (Modal)</th>
                <th className="py-3.5 px-4 text-right">Selisih Margin</th>
                <th className="py-3.5 px-4 text-center">Stok</th>
                <th className="py-3.5 px-4">Ketersediaan</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBDAD6] text-sm">
              {filteredMenus.map((item) => {
                const margin = item.hargaJual - item.hpp;
                const marginPct =
                  item.hargaJual > 0 ? Math.round((margin / item.hargaJual) * 100) : 0;
                return (
                  <tr key={item.id} className="hover:bg-[#FBF8F6]/60 transition-colors">
                    <td className="py-3.5 px-5 font-mono-num text-xs font-semibold text-[#B81B18] whitespace-nowrap">
                      {item.kode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-16 h-12 rounded-lg overflow-hidden border border-[#EBDAD6] shrink-0">
                          <MenuPhoto
                            src={item.foto}
                            alt={item.nama}
                            kategori={item.kategori}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1C0A0A]">{item.nama}</p>
                          <p className="text-xs text-[#664848] line-clamp-1 max-w-xs">
                            {item.deskripsi}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#664848] whitespace-nowrap">
                      {item.kategori}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#1C0A0A] whitespace-nowrap">
                      {formatRupiah(item.hargaJual)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#664848] whitespace-nowrap">
                      {formatRupiah(item.hpp)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num whitespace-nowrap">
                      <span className="font-semibold text-[#B81B18]">
                        {formatRupiah(margin)}
                      </span>
                      <span className="text-xs text-[#B81B18] ml-1.5">
                        ({marginPct}%)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {item.stok <= 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FDF2F2] border border-[#9E2A2B]/30 font-mono-num text-[11px] font-semibold text-[#9E2A2B]">
                          0 · Habis
                        </span>
                      ) : item.stok <= LOW_STOCK_THRESHOLD ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#F59E0B]/40 font-mono-num text-[11px] font-semibold text-[#B45309]">
                          <AlertTriangle className="w-3 h-3 text-[#D97706]" />
                          {item.stok} · Menipis
                        </span>
                      ) : (
                        <span className="font-mono-num text-xs font-semibold text-[#1C0A0A]">
                          {item.stok} porsi
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateMenu(item.id, { tersedia: !item.tersedia });
                          setFeedbackMsg(
                            `Status "${item.nama}" diubah ke ${
                              !item.tersedia ? 'Tersedia' : 'Habis'
                            }`
                          );
                        }}
                        className={`text-xs font-semibold underline-offset-4 hover:underline cursor-pointer ${
                          item.tersedia ? 'text-[#15803D]' : 'text-[#9E2A2B]'
                        }`}
                      >
                        {item.tersedia ? 'Tersedia' : 'Habis'}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Ubah ${item.nama}`}
                          className="p-2 rounded-lg border border-[#EBDAD6] hover:border-[#B81B18] text-[#B81B18] hover:bg-[#FBF8F6] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingItem(item)}
                          aria-label={`Hapus ${item.nama}`}
                          className="p-2 rounded-lg border border-[#EBDAD6] hover:border-[#9E2A2B] text-[#9E2A2B] hover:bg-[#FDF2F2] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isMounted && createPortal(modalContent, document.body)}
    </div>
  );
};