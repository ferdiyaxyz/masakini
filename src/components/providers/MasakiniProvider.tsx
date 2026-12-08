'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertCircle, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { MENU_PHOTO_BUCKET } from '@/lib/supabase/config';
import { createAccount, deleteAccount } from '@/lib/actions/accounts';
import { updateOrderStatus } from '@/lib/actions/orders';
import {
  ORDER_SELECT,
  expenseToRow,
  mapExpense,
  mapMenu,
  mapOrder,
  mapProfile,
  menuToRow,
  orderItemsToJson,
  orderPatchToRow,
  type ExpenseRow,
  type MenuRow,
  type OrderRow,
  type ProfileRow,
} from '@/lib/data/mappers';
import type {
  IngredientExpense,
  MenuItem,
  NewAccountInput,
  Order,
  UserAccount,
} from '@/types/masakini';

interface MasakiniContextValue {
  currentUser: UserAccount;
  users: UserAccount[];
  menus: MenuItem[];
  orders: Order[];
  expenses: IngredientExpense[];

  addMenu: (menu: MenuItem) => Promise<void>;
  updateMenu: (id: string, updated: Partial<MenuItem>) => Promise<void>;
  deleteMenu: (id: string) => Promise<void>;

  saveOrder: (order: Order) => Promise<Order | null>;
  updateOrder: (id: string, updated: Partial<Order>) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;

  addExpense: (expense: IngredientExpense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  addUser: (input: NewAccountInput) => Promise<string | null>;
  deleteUser: (id: string) => Promise<void>;

  // Aksi cepat TopBar
  triggerCreateMenu: boolean;
  setTriggerCreateMenu: (v: boolean) => void;
  triggerFocusAccountForm: boolean;
  setTriggerFocusAccountForm: (v: boolean) => void;
}

const MasakiniContext = createContext<MasakiniContextValue | null>(null);

export function useMasakini(): MasakiniContextValue {
  const ctx = useContext(MasakiniContext);
  if (!ctx) throw new Error('useMasakini harus dipakai di dalam <MasakiniProvider>');
  return ctx;
}

interface MasakiniProviderProps {
  currentUser: UserAccount;
  initialUsers: UserAccount[];
  initialMenus: MenuItem[];
  initialOrders: Order[];
  initialExpenses: IngredientExpense[];
  children: React.ReactNode;
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export function MasakiniProvider({
  currentUser,
  initialUsers,
  initialMenus,
  initialOrders,
  initialExpenses,
  children,
}: MasakiniProviderProps) {
  const supabase = useMemo(() => createClient(), []);
  const isBos = currentUser.role === 'bos';

  const [users, setUsers] = useState(initialUsers);
  const [menus, setMenus] = useState(initialMenus);
  const [orders, setOrders] = useState(initialOrders);
  const [expenses, setExpenses] = useState(initialExpenses);
  const [errorMsg, setErrorMsg] = useState('');

  const [triggerCreateMenu, setTriggerCreateMenu] = useState(false);
  const [triggerFocusAccountForm, setTriggerFocusAccountForm] = useState(false);

  const reportError = useCallback((prefix: string, error: unknown) => {
    const message =
      error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);
    console.error(prefix, error);
    setErrorMsg(`${prefix}: ${message}`);
  }, []);

  // -------------------------------------------------------------------------
  // Refetch helpers (dipakai realtime & rollback)
  // -------------------------------------------------------------------------
  const refetchMenus = useCallback(async () => {
    const { data, error } = await supabase.from('menus').select('*').order('kode');
    if (!error && data) setMenus((data as MenuRow[]).map(mapMenu));
  }, [supabase]);

  const refetchOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_SELECT)
      .order('created_at', { ascending: false });
    if (!error && data) setOrders((data as OrderRow[]).map(mapOrder));
  }, [supabase]);

  const refetchExpenses = useCallback(async () => {
    if (!isBos) return;
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('tanggal', { ascending: false })
      .order('created_at', { ascending: false });
    if (!error && data) setExpenses((data as ExpenseRow[]).map(mapExpense));
  }, [supabase, isBos]);

  const fetchOrder = useCallback(
    async (id: string): Promise<Order | null> => {
      const { data, error } = await supabase
        .from('orders')
        .select(ORDER_SELECT)
        .eq('id', id)
        .single<OrderRow>();
      if (error || !data) return null;
      return mapOrder(data);
    },
    [supabase]
  );

  // -------------------------------------------------------------------------
  // Realtime: sinkron otomatis antar perangkat (kasir <-> bos)
  // -------------------------------------------------------------------------
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => {
    const debounce = (key: string, fn: () => void) => {
      clearTimeout(timers.current[key]);
      timers.current[key] = setTimeout(fn, 300);
    };

    const channel = supabase
      .channel('masakini-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () =>
        debounce('orders', refetchOrders)
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_items' }, () =>
        debounce('orders', refetchOrders)
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menus' }, () =>
        debounce('menus', refetchMenus)
      );

    if (isBos) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () =>
        debounce('expenses', refetchExpenses)
      );
    }

    channel.subscribe();
    const pending = timers.current;
    return () => {
      Object.values(pending).forEach(clearTimeout);
      supabase.removeChannel(channel);
    };
  }, [supabase, isBos, refetchOrders, refetchMenus, refetchExpenses]);

  // -------------------------------------------------------------------------
  // Foto menu -> Supabase Storage
  // -------------------------------------------------------------------------
  const uploadPhotoIfNeeded = useCallback(
    async (foto: string | undefined): Promise<string | undefined> => {
      if (!foto || !foto.startsWith('data:')) return foto;
      const blob = await dataUrlToBlob(foto);
      const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from(MENU_PHOTO_BUCKET)
        .upload(path, blob, { contentType: blob.type, upsert: false });
      if (error) throw error;
      return supabase.storage.from(MENU_PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
    },
    [supabase]
  );

  // -------------------------------------------------------------------------
  // MENU (Bos)
  // -------------------------------------------------------------------------
  const addMenu = useCallback(
    async (menu: MenuItem) => {
      const tempId = `temp-${crypto.randomUUID()}`;
      setMenus((prev) => [{ ...menu, id: tempId }, ...prev]);
      try {
        const foto = await uploadPhotoIfNeeded(menu.foto);
        const { data, error } = await supabase
          .from('menus')
          .insert(menuToRow({ ...menu, foto }))
          .select('*')
          .single<MenuRow>();
        if (error) throw error;
        setMenus((prev) => prev.map((m) => (m.id === tempId ? mapMenu(data) : m)));
      } catch (err) {
        setMenus((prev) => prev.filter((m) => m.id !== tempId));
        reportError('Gagal menambahkan menu', err);
      }
    },
    [supabase, uploadPhotoIfNeeded, reportError]
  );

  const updateMenu = useCallback(
    async (id: string, updated: Partial<MenuItem>) => {
      setMenus((prev) => prev.map((m) => (m.id === id ? { ...m, ...updated } : m)));
      try {
        const patch = { ...updated };
        if ('foto' in updated) patch.foto = await uploadPhotoIfNeeded(updated.foto);
        const { data, error } = await supabase
          .from('menus')
          .update(menuToRow(patch))
          .eq('id', id)
          .select('*')
          .single<MenuRow>();
        if (error) throw error;
        setMenus((prev) => prev.map((m) => (m.id === id ? mapMenu(data) : m)));
      } catch (err) {
        reportError('Gagal memperbarui menu', err);
        refetchMenus();
      }
    },
    [supabase, uploadPhotoIfNeeded, reportError, refetchMenus]
  );

  const deleteMenu = useCallback(
    async (id: string) => {
      setMenus((prev) => prev.filter((m) => m.id !== id));
      const { error } = await supabase.from('menus').delete().eq('id', id);
      if (error) {
        reportError('Gagal menghapus menu', error);
        refetchMenus();
      }
    },
    [supabase, reportError, refetchMenus]
  );

  // -------------------------------------------------------------------------
  // PESANAN
  // -------------------------------------------------------------------------
  const saveOrder = useCallback(
    async (order: Order): Promise<Order | null> => {
      const { data: orderId, error } = await supabase.rpc('create_order', {
        p_nama_pelanggan: order.namaPelanggan,
        p_metode_pembayaran: order.metodePembayaran,
        p_catatan: order.catatan,
        p_tipe: order.tipe,
        p_nomor_meja: order.nomorMeja,
        p_items: order.items.map((i) => ({
          menu_id: i.menuId,
          qty: i.qty,
          catatan_item: i.catatanItem ?? null,
        })),
      });
      if (error || !orderId) {
        reportError('Gagal menyimpan pesanan', error ?? 'ID pesanan kosong');
        return null;
      }
      const saved = await fetchOrder(orderId as string);
      if (saved) {
        setOrders((prev) => [saved, ...prev.filter((o) => o.id !== saved.id)]);
      }
      return saved;
    },
    [supabase, fetchOrder, reportError]
  );

  const updateOrder = useCallback(
    async (id: string, updated: Partial<Order>) => {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...updated } : o)));
      try {
        const keys = Object.keys(updated);
        if (keys.length === 1 && updated.status !== undefined) {
          const result = await updateOrderStatus(id, updated.status);
          if (!result.ok) throw new Error(result.error);
          setOrders((prev) => prev.map((o) => (o.id === id ? result.data : o)));
          return;
        }

        const row = orderPatchToRow(updated);
        if (Object.keys(row).length > 0) {
          const { error } = await supabase.from('orders').update(row).eq('id', id);
          if (error) throw error;
        }
        if (updated.items) {
          const { error } = await supabase.rpc('replace_order_items', {
            p_order_id: id,
            p_items: orderItemsToJson(updated.items),
          });
          if (error) throw error;
        }
        const fresh = await fetchOrder(id);
        if (fresh) setOrders((prev) => prev.map((o) => (o.id === id ? fresh : o)));
      } catch (err) {
        reportError('Gagal memperbarui pesanan', err);
        refetchOrders();
      }
    },
    [supabase, fetchOrder, reportError, refetchOrders]
  );

  const deleteOrder = useCallback(
    async (id: string) => {
      setOrders((prev) => prev.filter((o) => o.id !== id));
      const { error } = await supabase.from('orders').delete().eq('id', id);
      if (error) {
        reportError('Gagal menghapus pesanan', error);
        refetchOrders();
      }
    },
    [supabase, reportError, refetchOrders]
  );

  // -------------------------------------------------------------------------
  // PENGELUARAN (Bos)
  // -------------------------------------------------------------------------
  const addExpense = useCallback(
    async (expense: IngredientExpense) => {
      const tempId = `temp-${crypto.randomUUID()}`;
      setExpenses((prev) => [{ ...expense, id: tempId }, ...prev]);
      const { data, error } = await supabase
        .from('expenses')
        .insert({ ...expenseToRow(expense), created_by: currentUser.id })
        .select('*')
        .single<ExpenseRow>();
      if (error || !data) {
        setExpenses((prev) => prev.filter((e) => e.id !== tempId));
        reportError('Gagal mencatat pengeluaran', error);
        return;
      }
      setExpenses((prev) => prev.map((e) => (e.id === tempId ? mapExpense(data) : e)));
    },
    [supabase, currentUser.id, reportError]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      const { error } = await supabase.from('expenses').delete().eq('id', id);
      if (error) {
        reportError('Gagal menghapus pengeluaran', error);
        refetchExpenses();
      }
    },
    [supabase, reportError, refetchExpenses]
  );

  // -------------------------------------------------------------------------
  // AKUN (Bos) — lewat Server Action karena butuh secret key
  // -------------------------------------------------------------------------
  const addUser = useCallback(async (input: NewAccountInput): Promise<string | null> => {
    const result = await createAccount(input);
    if (!result.ok) return result.error;
    setUsers((prev) => [...prev.filter((u) => u.id !== result.data.id), result.data]);
    return null;
  }, []);

  const deleteUser = useCallback(
    async (id: string) => {
      const snapshot = users;
      setUsers((prev) => prev.filter((u) => u.id !== id));
      const result = await deleteAccount(id);
      if (!result.ok) {
        setUsers(snapshot);
        reportError('Gagal menghapus akun', result.error);
        return;
      }
      // Sinkronkan ulang daftar akun
      const { data } = await supabase.from('profiles').select('*').order('created_at');
      if (data) setUsers((data as ProfileRow[]).map(mapProfile));
    },
    [users, supabase, reportError]
  );

  const value: MasakiniContextValue = {
    currentUser,
    users,
    menus,
    orders,
    expenses,
    addMenu,
    updateMenu,
    deleteMenu,
    saveOrder,
    updateOrder,
    deleteOrder,
    addExpense,
    deleteExpense,
    addUser,
    deleteUser,
    triggerCreateMenu,
    setTriggerCreateMenu,
    triggerFocusAccountForm,
    setTriggerFocusAccountForm,
  };

  return (
    <MasakiniContext.Provider value={value}>
      {children}
      {errorMsg && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-[60] max-w-sm flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#FDF2F2] border border-[#9E2A2B]/30 text-[#7A1C1D] text-xs font-semibold shadow-lg"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-[#9E2A2B] mt-0.5" />
          <span className="flex-1">{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            aria-label="Tutup pesan"
            className="text-[#7A1C1D] hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </MasakiniContext.Provider>
  );
}
