'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useTransition,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { BellRing, Loader2, WifiOff } from 'lucide-react';
import { BrandWatermark } from '@/components/BrandMark';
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

interface DashboardNavContextValue {
  navigateToSection: (section: NavSection) => void;
  isNavigating: boolean;
}

const DashboardNavContext = createContext<DashboardNavContextValue | null>(null);

export function useDashboardNav(): DashboardNavContextValue {
  const router = useRouter();
  const ctx = useContext(DashboardNavContext);
  if (ctx) return ctx;
  return {
    navigateToSection: (section: NavSection) => router.push(sectionHref(section)),
    isNavigating: false,
  };
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    currentUser,
    orders,
    orderDraft,
    parkedDrafts,
    syncLabel,
    isLagging,
    isOffline,
    setTriggerCreateMenu,
    setTriggerFocusAccountForm,
  } = useMasakini();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isNavigating, startNavigation] = useTransition();
  const [targetSection, setTargetSection] = useState<NavSection | null>(null);
  const [showNavIndicator, setShowNavIndicator] = useState(false);
  const [isNavLagging, setIsNavLagging] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const segment = pathname.split('/')[1] as NavSection;
  const activeSection: NavSection = SECTIONS.includes(segment) ? segment : 'ringkasan';

  useEffect(() => {
    if (!isNavigating) {
      setTargetSection(null);
      setShowNavIndicator(false);
      setIsNavLagging(false);
      return;
    }
    const quickTimer = setTimeout(() => setShowNavIndicator(true), 120);
    const lagTimer = setTimeout(() => setIsNavLagging(true), 2000);
    return () => {
      clearTimeout(quickTimer);
      clearTimeout(lagTimer);
    };
  }, [isNavigating]);

  const readyToServeOrders =
    currentUser.role === 'kasir'
      ? orders.filter((o) => o.status === 'Siap Saji')
      : [];

  const pendingOrdersCount = orders.filter((o) => o.status === 'Diproses').length;

  const activeDraftPortions = orderDraft.cartItems.reduce((sum, i) => sum + i.qty, 0);
  const draftOrdersBadge =
    activeDraftPortions > 0
      ? `Draft · ${activeDraftPortions}`
      : parkedDrafts.length > 0
        ? `Draft (${parkedDrafts.length})`
        : undefined;

  const navigateToSection = useCallback(
    (section: NavSection) => {
      if (section === activeSection && !isNavigating) return;
      setTargetSection(section);
      startNavigation(() => {
        router.push(sectionHref(section));
      });
    },
    [activeSection, isNavigating, router]
  );

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    setIsLoggingOut(true);
    try {
      await createClient().auth.signOut();
      router.replace('/login');
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleTopBarQuickAction = () => {
    if (currentUser.role === 'bos') {
      if (activeSection === 'kelola-menu') {
        setTriggerCreateMenu(true);
      } else if (activeSection === 'pendaftaran-akun') {
        setTriggerFocusAccountForm(true);
      }
      return;
    }
    navigateToSection('pemesanan');
  };

  const isBusy = isLoggingOut || showNavIndicator || Boolean(syncLabel);
  const busyLabel = isLoggingOut
    ? 'Keluar dari akun...'
    : syncLabel || (showNavIndicator ? 'Memuat halaman...' : null);
  const showSlowLagNotice = (isLagging || isNavLagging) && !isOffline;

  return (
    <DashboardNavContext.Provider value={{ navigateToSection, isNavigating }}>
      <div className="min-h-screen masakini-workspace-bg text-[#1C0A0A] flex relative overflow-x-clip">
        <Sidebar
          user={currentUser}
          activeSection={activeSection}
          loadingSection={isNavigating ? targetSection : null}
          onSelectSection={navigateToSection}
          onLogout={handleLogout}
          pendingOrdersCount={pendingOrdersCount}
          draftOrdersBadge={draftOrdersBadge}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 min-w-0 flex flex-col relative">
          <BrandWatermark
            tone="red"
            className="fixed -right-16 -bottom-16 w-[380px] h-[380px] opacity-[0.04] -rotate-6 z-0"
          />

          <TopBar
            activeSection={activeSection}
            role={currentUser.role}
            isBusy={isBusy}
            busyLabel={busyLabel}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onQuickAction={handleTopBarQuickAction}
          />

          {isOffline && (
            <div
              role="alert"
              className="relative z-10 bg-[#26090A] text-white border-b border-[#D5211E]/40 px-4 sm:px-8 py-2.5 flex items-center gap-2.5 text-xs font-medium"
            >
              <WifiOff aria-hidden="true" className="w-4 h-4 shrink-0 text-[#F5D5D3]" />
              <span>
                Koneksi internet terputus. Aplikasi menunggu jaringan tersambung kembali (draft
                pesanan Anda tetap tersimpan aman di perangkat).
              </span>
            </div>
          )}

          {showSlowLagNotice && (
            <div
              role="status"
              aria-live="polite"
              className="relative z-10 bg-[#FDECEB] text-[#1C0A0A] border-b border-[#D5211E]/30 px-4 sm:px-8 py-2.5 flex items-center gap-2.5 text-xs font-medium"
            >
              <Loader2 aria-hidden="true" className="w-4 h-4 shrink-0 animate-spin text-[#D5211E]" />
              <span>
                <strong className="font-semibold text-[#9E1412]">
                  Koneksi jaringan sedang lambat:
                </strong>{' '}
                sistem masih memuat data dari server, mohon tunggu sebentar (bukan error).
              </span>
            </div>
          )}

          {currentUser.role === 'kasir' && readyToServeOrders.length > 0 && (
            <div
              role="status"
              aria-live="polite"
              className="relative z-10 bg-[#F0FDFA] text-[#134E4A] border-b border-[#0F766E]/30 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-medium"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BellRing aria-hidden="true" className="w-4 h-4 shrink-0 text-[#0F766E]" />
                <span className="truncate">
                  <strong className="font-semibold text-[#0F766E]">
                    {readyToServeOrders.length} pesanan Siap Saji dari Chef:
                  </strong>{' '}
                  {readyToServeOrders
                    .slice(0, 3)
                    .map((o) => `${o.kodePesanan} (${o.namaPelanggan})`)
                    .join(' · ')}
                  {readyToServeOrders.length > 3
                    ? ` · +${readyToServeOrders.length - 3} lainnya`
                    : ''}
                </span>
              </div>
              {activeSection !== 'daftar-pesanan' && (
                <button
                  type="button"
                  onClick={() => navigateToSection('daftar-pesanan')}
                  className="px-3 py-1 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Lihat Data Pemesanan
                </button>
              )}
            </div>
          )}

          <main className="relative z-10 flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1320px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </DashboardNavContext.Provider>
  );
}
