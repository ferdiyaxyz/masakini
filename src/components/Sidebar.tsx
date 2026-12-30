'use client';

import React from 'react';
import {
  BarChart3,
  BookOpenCheck,
  ChefHat,
  ClipboardList,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  PlusCircle,
  UserPlus,
  X,
} from 'lucide-react';
import { BrandMark, BrandWatermark } from '@/components/BrandMark';
import { NavSection, UserAccount } from '../types/masakini';

interface SidebarProps {
  user: UserAccount;
  activeSection: NavSection;
  loadingSection?: NavSection | null;
  onSelectSection: (section: NavSection) => void;
  onLogout: () => void;
  pendingOrdersCount: number;
  draftOrdersBadge?: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  badge?: number | string;
  badgeTone?: 'primary' | 'subtle';
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  activeSection,
  loadingSection = null,
  onSelectSection,
  onLogout,
  pendingOrdersCount,
  draftOrdersBadge,
  mobileOpen,
  onCloseMobile,
}) => {
  const kasirNav: NavItemConfig[] = [
    { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
    {
      id: 'pemesanan',
      label: 'Pendataan Pemesanan',
      icon: PlusCircle,
      badge: draftOrdersBadge,
      badgeTone: 'subtle',
    },
    {
      id: 'daftar-pesanan',
      label: 'Data Pemesanan',
      icon: ClipboardList,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      badgeTone: 'primary',
    },
    { id: 'riwayat-pesanan', label: 'Riwayat Pemesanan', icon: History },
    { id: 'laporan', label: 'Rekap Kas Harian', icon: BarChart3 },
  ];

  const bosNav: NavItemConfig[] = [
    { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
    {
      id: 'daftar-pesanan',
      label: 'Kelola Data Pemesanan',
      icon: ClipboardList,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      badgeTone: 'primary',
    },
    { id: 'kelola-menu', label: 'Mengelola Menu', icon: BookOpenCheck },
    { id: 'laporan', label: 'Laporan Keuangan', icon: BarChart3 },
    { id: 'pendaftaran-akun', label: 'Pendaftaran Akun', icon: UserPlus },
  ];

  const chefNav: NavItemConfig[] = [
    {
      id: 'daftar-pesanan',
      label: 'Pesanan Diproses',
      icon: ChefHat,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      badgeTone: 'primary',
    },
  ];

  const navItems =
    user.role === 'bos' ? bosNav : user.role === 'chef' ? chefNav : kasirNav;

  const sidebarContent = (
    <div className="h-full flex flex-col masakini-brand-surface text-white w-64 border-r border-white/10 select-none relative overflow-hidden">
      <BrandWatermark
        tone="white"
        className="absolute -right-14 bottom-20 w-56 h-56 opacity-[0.06] -rotate-6"
      />

      <div className="relative z-10 px-6 py-5 border-b border-white/12 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <BrandMark size="sm" variant="on-dark" />
          <div className="min-w-0">
            <span className="font-display text-xl font-semibold text-white block leading-none">
              Masakini
            </span>
            <span className="text-[11px] text-[#F5D5D3] block mt-1 truncate">
              Lingk. Parigi RT.03 RW.11
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-md text-[#F5D5D3] hover:bg-white/10"
        >
          <X aria-hidden="true" className="w-5 h-5" />
        </button>
      </div>

      <nav className="relative z-10 flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Navigasi utama">
        <p className="px-3 pb-2 text-[11px] font-medium text-[#F5D5D3]/80">
          {user.role === 'bos'
            ? 'Manajemen Bos'
            : user.role === 'chef'
              ? 'Operasional Dapur'
              : 'Operasional Kasir'}
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const isLoadingItem = loadingSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full min-h-10 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#D5211E] text-white shadow-sm border border-white/20'
                  : 'text-[#F5D5D3] hover:bg-white/10 hover:text-white border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                {isLoadingItem ? (
                  <Loader2 aria-hidden="true" className="w-4 h-4 shrink-0 animate-spin text-white" />
                ) : (
                  <Icon
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-[#F5D5D3]/85'
                    }`}
                  />
                )}
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`font-mono-num text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                    item.badgeTone === 'subtle'
                      ? 'bg-white/15 text-white border border-white/25'
                      : isActive
                        ? 'bg-white text-[#B81B18]'
                        : 'bg-[#D5211E] text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="relative z-10 p-4 border-t border-white/12 bg-black/25">
        <div className="mb-3 px-1">
          <p className="text-sm font-semibold text-white truncate">{user.nama}</p>
          <p className="text-xs text-[#F5D5D3] truncate mt-0.5">{user.jabatan}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-10 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-white/12 hover:bg-[#D5211E] border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut aria-hidden="true" className="w-3.5 h-3.5 text-[#F5D5D3]" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1C0A0A]/65 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
