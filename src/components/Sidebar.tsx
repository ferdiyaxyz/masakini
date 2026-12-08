'use client';

import React from 'react';
import {
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  UserPlus,
  X,
} from 'lucide-react';
import { NavSection, UserAccount } from '../types/masakini';

interface SidebarProps {
  user: UserAccount;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onLogout: () => void;
  pendingOrdersCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  activeSection,
  onSelectSection,
  onLogout,
  pendingOrdersCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const kasirNav: NavItemConfig[] = [
    { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'pemesanan', label: 'Pendataan Pemesanan', icon: PlusCircle },
    {
      id: 'daftar-pesanan',
      label: 'Data Pemesanan',
      icon: ClipboardList,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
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
    },
    { id: 'kelola-menu', label: 'Mengelola Menu', icon: BookOpenCheck },
    { id: 'laporan', label: 'Laporan Keuangan', icon: BarChart3 },
    { id: 'pendaftaran-akun', label: 'Pendaftaran Akun', icon: UserPlus },
  ];

  const navItems = user.role === 'bos' ? bosNav : kasirNav;

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#47101B] text-[#FAF6F0] w-64 border-r border-[#C99A3E]/25 select-none">
      {/* Brand Header */}
      <div className="px-6 py-6 border-b border-[#C99A3E]/20 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-md bg-[#5C1624] border border-[#C99A3E]/50 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 32 32"
              className="w-5 h-5 text-[#DEC078]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M6 23V9l10 8 10-8v14" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 25h24" strokeLinecap="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <span className="font-display text-xl font-semibold text-[#FAF6F0] block leading-none">
              Masakini
            </span>
            <span className="text-[11px] text-[#DEC078]/90 block mt-1 truncate">
              Lingk. Parigi RT.03 RW.11
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-1.5 rounded-md text-[#E6DDD0] hover:bg-[#5C1624]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Navigasi utama">
        <p className="px-3 pb-2 text-[11px] font-medium text-[#DEC078]/75">
          {user.role === 'bos' ? 'Manajemen Bos' : 'Operasional Kasir'}
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#5C1624] text-[#FAF6F0] border border-[#C99A3E]/50'
                  : 'text-[#E6DDD0]/85 hover:bg-[#5C1624]/60 hover:text-[#FAF6F0] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#DEC078]' : 'text-[#DEC078]/70'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span className="font-mono-num text-xs font-semibold px-1.5 py-0.5 rounded bg-[#C99A3E] text-[#2B0A11] shrink-0">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Role & User Profile Footer */}
      <div className="p-4 border-t border-[#C99A3E]/20 bg-[#3A0C15]">
        <div className="mb-3 px-1">
          <p className="text-sm font-semibold text-[#FAF6F0] truncate">{user.nama}</p>
          <p className="text-xs text-[#DEC078]/85 truncate mt-0.5">{user.jabatan}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#FAF6F0] bg-[#5C1624] hover:bg-[#782032] border border-[#C99A3E]/30 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 text-[#DEC078]" />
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
            className="fixed inset-0 bg-[#2B0A11]/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
