'use client';

import React from 'react';
import { Loader2, Menu, Plus } from 'lucide-react';
import { NavSection, UserRole } from '../types/masakini';
import { formatLongDateIndo } from '../utils/date';

interface TopBarProps {
  activeSection: NavSection;
  role: UserRole;
  isBusy?: boolean;
  busyLabel?: string | null;
  onOpenMobileMenu: () => void;
  onQuickAction?: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  ringkasan: 'Ringkasan Operasional',
  pemesanan: 'Pendataan Pemesanan',
  'daftar-pesanan': 'Data Pemesanan',
  'riwayat-pesanan': 'Riwayat Pemesanan',
  'kelola-menu': 'Mengelola Menu',
  laporan: 'Laporan Keuangan',
  'pendaftaran-akun': 'Pendaftaran Akun',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  role,
  isBusy = false,
  busyLabel = null,
  onOpenMobileMenu,
  onQuickAction,
}) => {
  const sectionLabel =
    role === 'bos' && activeSection === 'daftar-pesanan'
      ? 'Kelola Data Pemesanan'
      : role === 'chef' && activeSection === 'daftar-pesanan'
        ? 'Dapur Chef · Pesanan Diproses'
        : role === 'kasir' && activeSection === 'laporan'
          ? 'Rekap Kas Harian'
          : SECTION_TITLES[activeSection];

  const getCtaLabel = (): string | null => {
    if (role === 'chef') return null;
    if (role === 'bos') {
      if (activeSection === 'kelola-menu') return 'Tambah Menu';
      if (activeSection === 'pendaftaran-akun') return 'Daftarkan Akun';
      return null;
    }
    if (activeSection === 'pemesanan') return null;
    return 'Catat Pesanan';
  };

  const ctaLabel = getCtaLabel();

  return (
    <header className="sticky top-0 z-30 bg-[#FBF8F6]/90 backdrop-blur-md border-b border-[#EBDAD6] px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8 relative">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka navigasi"
          className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#26090A] hover:bg-[#F5ECEA] transition-colors shrink-0"
        >
          <Menu aria-hidden="true" className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#664848] font-medium whitespace-nowrap">Masakini</span>
          <span className="text-[#D5211E] font-semibold" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-[#1C0A0A] truncate">{sectionLabel}</h1>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        {isBusy && (
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FDECEB] border border-[#D5211E]/30 text-[11px] font-semibold text-[#9E1412] max-w-[180px] sm:max-w-[260px]"
          >
            <Loader2 aria-hidden="true" className="w-3.5 h-3.5 shrink-0 animate-spin text-[#D5211E]" />
            <span className="truncate">{busyLabel || 'Memuat...'}</span>
          </span>
        )}

        <span
          suppressHydrationWarning
          className="hidden md:inline-block text-xs text-[#664848] font-mono-num whitespace-nowrap"
        >
          {formatLongDateIndo()}
        </span>

        {ctaLabel && onQuickAction && (
          <button
            type="button"
            onClick={onQuickAction}
            className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D5211E] hover:bg-[#B81B18] active:bg-[#9E1412] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus aria-hidden="true" className="w-3.5 h-3.5 text-white" />
            <span>{ctaLabel}</span>
          </button>
        )}
      </div>

      {isBusy && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] overflow-hidden bg-[#EBDAD6]"
        >
          <div className="h-full w-1/3 bg-[#D5211E] masakini-loading-bar" />
        </div>
      )}
    </header>
  );
};
