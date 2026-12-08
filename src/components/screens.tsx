'use client';

/**
 * Penghubung antara halaman (route) Next.js dan komponen tampilan asli.
 * Setiap screen mengambil data & aksi dari MasakiniProvider (Supabase).
 */
import { useRouter } from 'next/navigation';
import { DataPemesananView } from '@/components/DataPemesananView';
import { KelolaMenuView } from '@/components/KelolaMenuView';
import { LaporanView } from '@/components/LaporanView';
import { OverviewView } from '@/components/OverviewView';
import { PendaftaranAkunView } from '@/components/PendaftaranAkunView';
import { PendataanPemesananView } from '@/components/PendataanPemesananView';
import { RiwayatPemesananView } from '@/components/RiwayatPemesananView';
import { useMasakini } from '@/components/providers/MasakiniProvider';
import type { NavSection } from '@/types/masakini';

export function OverviewScreen() {
  const router = useRouter();
  const { currentUser, menus, orders, expenses } = useMasakini();
  return (
    <OverviewView
      user={currentUser}
      menus={menus}
      orders={orders}
      expenses={expenses}
      onNavigate={(section: NavSection) => router.push(`/${section}`)}
    />
  );
}

export function PendataanPemesananScreen() {
  const router = useRouter();
  const { currentUser, menus, orders, saveOrder } = useMasakini();
  return (
    <PendataanPemesananView
      user={currentUser}
      menus={menus}
      ordersCount={orders.length}
      onSaveOrder={saveOrder}
      onGoToOrders={() => router.push('/daftar-pesanan')}
    />
  );
}

export function DataPemesananScreen() {
  const { currentUser, orders, menus, updateOrder, deleteOrder } = useMasakini();
  return (
    <DataPemesananView
      role={currentUser.role}
      orders={orders}
      menus={menus}
      onUpdateOrder={updateOrder}
      onDeleteOrder={deleteOrder}
    />
  );
}

export function RiwayatPemesananScreen() {
  const { orders } = useMasakini();
  return <RiwayatPemesananView orders={orders} />;
}

export function LaporanScreen() {
  const { currentUser, orders, menus, expenses, addExpense, deleteExpense } = useMasakini();
  return (
    <LaporanView
      role={currentUser.role}
      orders={orders}
      menus={menus}
      expenses={expenses}
      onAddExpense={addExpense}
      onDeleteExpense={deleteExpense}
    />
  );
}

export function KelolaMenuScreen() {
  const { menus, addMenu, updateMenu, deleteMenu, triggerCreateMenu, setTriggerCreateMenu } =
    useMasakini();
  return (
    <KelolaMenuView
      menus={menus}
      onAddMenu={addMenu}
      onUpdateMenu={updateMenu}
      onDeleteMenu={deleteMenu}
      externalOpenCreate={triggerCreateMenu}
      onConsumeExternalOpenCreate={() => setTriggerCreateMenu(false)}
    />
  );
}

export function PendaftaranAkunScreen() {
  const {
    currentUser,
    users,
    addUser,
    deleteUser,
    triggerFocusAccountForm,
    setTriggerFocusAccountForm,
  } = useMasakini();
  return (
    <PendaftaranAkunView
      users={users}
      currentUserId={currentUser.id}
      onAddUser={addUser}
      onDeleteUser={deleteUser}
      externalFocusForm={triggerFocusAccountForm}
      onConsumeExternalFocusForm={() => setTriggerFocusAccountForm(false)}
    />
  );
}
