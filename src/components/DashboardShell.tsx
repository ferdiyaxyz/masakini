'use client';

import React, { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';
import { TopBar } from '@/components/TopBar';
import { useMasakini } from '@/components/providers/MasakiniProvider';
import { createClient } from '@/lib/supabase/client';
import type { NavSection } from '@/types/masakini';

const SECTIONS: NavSection[] = [
  'ringkasan',
  'pemesanan',
  'daftar-pesanan',
  'riwayat-pesanan',
  'kelola-menu',
  'laporan',
  'pendaftaran-akun',
];

export function sectionHref(section: NavSection): string {
  return `/${section}`;
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentUser, orders, setTriggerCreateMenu, setTriggerFocusAccountForm } = useMasakini();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const segment = pathname.split('/')[1] as NavSection;
  const activeSection: NavSection = SECTIONS.includes(segment) ? segment : 'ringkasan';

  const pendingOrdersCount = orders.filter((o) => o.status !== 'Selesai').length;

  const handleSelectSection = (section: NavSection) => {
    router.push(sectionHref(section));
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await createClient().auth.signOut();
    router.replace('/login');
    router.refresh();
  };

  // Satu aksi kontekstual di TopBar
  const handleTopBarQuickAction = () => {
    if (currentUser.role === 'bos') {
      if (activeSection === 'kelola-menu') {
        setTriggerCreateMenu(true);
      } else if (activeSection === 'pendaftaran-akun') {
        setTriggerFocusAccountForm(true);
      }
      return;
    }
    router.push(sectionHref('pemesanan'));
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#2B0A11] flex">
      <Sidebar
        user={currentUser}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onLogout={handleLogout}
        pendingOrdersCount={pendingOrdersCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          role={currentUser.role}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAction={handleTopBarQuickAction}
        />

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
