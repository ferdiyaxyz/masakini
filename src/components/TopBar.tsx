'use client';

import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { NavSection, UserRole } from '../types/masakini';
import { formatLongDateIndo } from '../utils/date';

interface TopBarProps {
  activeSection: NavSection;
  role: UserRole;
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
  onOpenMobileMenu,
  onQuickAction,
}) => {
  const sectionLabel =
    role === 'bos' && activeSection === 'daftar-pesanan'
      ? 'Kelola Data Pemesanan'
      : role === 'kasir' && activeSection === 'laporan'
        ? 'Rekap Kas Harian'
        : SECTION_TITLES[activeSection];

  const getCtaLabel = (): string | null => {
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
    <header className="sticky top-0 z-30 bg-[#FAF6F0]/95 backdrop-blur-sm border-b border-[#E6DDD0] px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka navigasi"
          className="lg:hidden p-2 rounded-lg text-[#47101B] hover:bg-[#F3ECE1] transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#755057] font-medium whitespace-nowrap">Masakini</span>
          <span className="text-[#C99A3E]" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-[#2B0A11] truncate">{sectionLabel}</h1>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <span
          suppressHydrationWarning
          className="hidden sm:inline-block text-xs text-[#755057] font-mono-num whitespace-nowrap"
        >
          {formatLongDateIndo()}
        </span>

        {ctaLabel && onQuickAction && (
          <button
            type="button"
            onClick={onQuickAction}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5C1624] hover:bg-[#47101B] text-[#FAF6F0] text-xs font-semibold border border-[#C99A3E]/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#DEC078]" />
            <span>{ctaLabel}</span>
          </button>
        )}
      </div>
    </header>
  );
};
