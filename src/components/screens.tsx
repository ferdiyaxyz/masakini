'use client';

import { useDashboardNav } from '@/components/DashboardShell';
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
  const { navigateToSection } = useDashboardNav();
  const { currentUser, menus, orders, expenses } = useMasakini();
  return (
    <OverviewView
      user={currentUser}
      menus={menus}
      orders={orders}
      expenses={expenses}
      onNavigate={(section: NavSection) => navigateToSection(section)}
    />
  );
}

export function PendataanPemesananScreen() {
  const { navigateToSection } = useDashboardNav();
  const {
    currentUser,
    menus,
    orders,
    orderDraft,
    parkedDrafts,
    isCatalogLoading,
    refreshCatalog,
    updateOrderDraft,
    clearOrderDraft,
    parkCurrentDraft,
    restoreParkedDraft,
    deleteParkedDraft,
    saveOrder,
  } = useMasakini();

  return (
    <PendataanPemesananView
      user={currentUser}
      menus={menus}
      ordersCount={orders.length}
      orderDraft={orderDraft}
      parkedDrafts={parkedDrafts}
      isCatalogLoading={isCatalogLoading}
      onRefreshCatalog={refreshCatalog}
      onUpdateDraft={updateOrderDraft}
      onClearDraft={clearOrderDraft}
      onParkDraft={parkCurrentDraft}
      onRestoreParkedDraft={restoreParkedDraft}
      onDeleteParkedDraft={deleteParkedDraft}
      onSaveOrder={saveOrder}
      onGoToOrders={() => navigateToSection('daftar-pesanan')}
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
  const {
    menus,
    isCatalogLoading,
    refreshCatalog,
    addMenu,
    updateMenu,
    deleteMenu,
    triggerCreateMenu,
    setTriggerCreateMenu,
  } = useMasakini();
  return (
    <KelolaMenuView
      menus={menus}
      isCatalogLoading={isCatalogLoading}
      onRefreshCatalog={refreshCatalog}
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
