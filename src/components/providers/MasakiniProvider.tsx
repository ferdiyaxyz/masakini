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
import { AlertCircle, BellRing, CheckCircle2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { MENU_PHOTO_BUCKET } from '@/lib/supabase/config';
import { createAccount, deleteAccount } from '@/lib/actions/accounts';
import { updateOrderStatus } from '@/lib/actions/orders';
import {
  ORDER_SELECT,
  expenseToRow,
  isUuid,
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
  OrderDraft,
  ParkedOrderDraft,
  UserAccount,
} from '@/types/masakini';

export const EMPTY_ORDER_DRAFT: OrderDraft = {
  step: 1,
  cartItems: [],
  namaPelanggan: '',
  catatanUmum: '',
  uangDiterima: '',
  updatedAt: '',
};

interface MasakiniContextValue {
  currentUser: UserAccount;
  users: UserAccount[];
  menus: MenuItem[];
  orders: Order[];
  expenses: IngredientExpense[];

  // Status jaringan & pemuatan barang/data
  syncLabel: string | null;
  isLagging: boolean;
  isOffline: boolean;
  isCatalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  readyNotifications: { id: string; kodePesanan: string; namaPelanggan: string; nomorMeja: string }[];
  dismissReadyNotification: (id: string) => void;

  // Draft pesanan sementara (otomatis & simpan parkir)
  orderDraft: OrderDraft;
  parkedDrafts: ParkedOrderDraft[];
  updateOrderDraft: (updater: Partial<OrderDraft> | ((prev: OrderDraft) => OrderDraft)) => void;
  clearOrderDraft: () => void;
  parkCurrentDraft: (customLabel?: string) => ParkedOrderDraft | null;
  restoreParkedDraft: (draftId: string) => void;
  deleteParkedDraft: (draftId: string) => void;

  addMenu: (menu: MenuItem) => Promise<boolean>;
  updateMenu: (id: string, updated: Partial<MenuItem>) => Promise<boolean>;
  deleteMenu: (id: string) => Promise<void>;

  saveOrder: (order: Order) => Promise<Order | null>;
  updateOrder: (id: string, updated: Partial<Order>) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;

  addExpense: (expense: IngredientExpense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  addUser: (input: NewAccountInput) => Promise<string | null>;
  deleteUser: (id: string) => Promise<void>;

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

const ALLOWED_PHOTO_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB sesuai batas bucket menu-photos

function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Format data foto tidak valid');
  }
  const header = dataUrl.slice(0, commaIdx);
  const base64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mime = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function formatErrorMessage(error: unknown): string {
  if (!error) return 'Terjadi kesalahan tidak diketahui';
  if (typeof error === 'string') return error;
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'object') {
    const e = error as Record<string, unknown>;
    const parts = [e.message, e.error_description, e.error, e.details, e.hint]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    if (parts.length > 0) return parts.join(' — ');
    if (typeof e.statusCode === 'number' || typeof e.status === 'number') {
      return `HTTP ${e.statusCode ?? e.status}`;
    }
  }
  return 'Gagal memproses permintaan ke server';
}

function nowTimeWib(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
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
  const [readyNotifications, setReadyNotifications] = useState<
    { id: string; kodePesanan: string; namaPelanggan: string; nomorMeja: string }[]
  >([]);
  const prevOrderStatusRef = useRef<Map<string, Order['status']>>(
    new Map(initialOrders.map((o) => [o.id, o.status]))
  );

  // State indikator proses jaringan & deteksi koneksi lambat (lag)
  const [syncTasks, setSyncTasks] = useState<{ id: number; label: string }[]>([]);
  const [isLagging, setIsLagging] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [isCatalogLoading, setIsCatalogLoading] = useState(false);
  const nextTaskId = useRef(1);

  // State draft pesanan aktif & daftar draft yang diparkir sementara
  const activeDraftKey = `masakini_active_draft_${currentUser.id}`;
  const parkedDraftsKey = `masakini_parked_drafts_${currentUser.id}`;
  const [orderDraft, setOrderDraft] = useState<OrderDraft>(EMPTY_ORDER_DRAFT);
  const [parkedDrafts, setParkedDrafts] = useState<ParkedOrderDraft[]>([]);
  const [draftHydrated, setDraftHydrated] = useState(false);

  const [triggerCreateMenu, setTriggerCreateMenu] = useState(false);
  const [triggerFocusAccountForm, setTriggerFocusAccountForm] = useState(false);

  const syncLabel = syncTasks.length > 0 ? syncTasks[syncTasks.length - 1].label : null;

  // Tandai koneksi lambat jika proses jaringan berjalan lebih dari 2,2 detik tanpa putus
  useEffect(() => {
    if (syncTasks.length === 0) {
      setIsLagging(false);
      return;
    }
    const lagTimer = setTimeout(() => setIsLagging(true), 2200);
    return () => clearTimeout(lagTimer);
  }, [syncTasks]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOffline(!window.navigator.onLine);
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  // Muat draft pesanan dari localStorage setelah mount agar tidak bentrok dengan SSR
  useEffect(() => {
    try {
      const rawActive = window.localStorage.getItem(activeDraftKey);
      if (rawActive) {
        const parsed = JSON.parse(rawActive) as Partial<OrderDraft>;
        if (parsed && Array.isArray(parsed.cartItems)) {
          setOrderDraft({
            step: parsed.step === 2 && parsed.cartItems.length > 0 ? 2 : 1,
            cartItems: parsed.cartItems,
            namaPelanggan: typeof parsed.namaPelanggan === 'string' ? parsed.namaPelanggan : '',
            catatanUmum: typeof parsed.catatanUmum === 'string' ? parsed.catatanUmum : '',
            uangDiterima: typeof parsed.uangDiterima === 'string' ? parsed.uangDiterima : '',
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
          });
        }
      }

      const rawParked = window.localStorage.getItem(parkedDraftsKey);
      if (rawParked) {
        const parsedParked = JSON.parse(rawParked) as ParkedOrderDraft[];
        if (Array.isArray(parsedParked)) {
          setParkedDrafts(parsedParked.filter((d) => d && Array.isArray(d.cartItems)));
        }
      }
    } catch {
      // Abaikan bila localStorage diblokir browser
    } finally {
      setDraftHydrated(true);
    }
  }, [activeDraftKey, parkedDraftsKey]);

  useEffect(() => {
    if (!draftHydrated) return;
    try {
      const isEmpty =
        orderDraft.cartItems.length === 0 &&
        !orderDraft.namaPelanggan.trim() &&
        !orderDraft.catatanUmum.trim() &&
        !orderDraft.uangDiterima.trim();
      if (isEmpty) {
        window.localStorage.removeItem(activeDraftKey);
      } else {
        window.localStorage.setItem(activeDraftKey, JSON.stringify(orderDraft));
      }
    } catch {
      // Abaikan kegagalan kuota penyimpanan lokal
    }
  }, [orderDraft, activeDraftKey, draftHydrated]);

  useEffect(() => {
    if (!draftHydrated) return;
    try {
      if (parkedDrafts.length === 0) {
        window.localStorage.removeItem(parkedDraftsKey);
      } else {
        window.localStorage.setItem(parkedDraftsKey, JSON.stringify(parkedDrafts));
      }
    } catch {
      // Abaikan kegagalan kuota penyimpanan lokal
    }
  }, [parkedDrafts, parkedDraftsKey, draftHydrated]);

  // Selaraskan harga dan nama item di draft apabila katalog menu diperbarui Bos
  useEffect(() => {
    if (!draftHydrated || menus.length === 0) return;
    setOrderDraft((prev) => {
      if (prev.cartItems.length === 0) return prev;
      let changed = false;
      const syncedItems = prev.cartItems.map((item) => {
        const latest = menus.find((m) => m.id === item.menuId);
        if (!latest) return item;
        if (
          latest.nama !== item.nama ||
          latest.hargaJual !== item.hargaJual ||
          latest.hpp !== item.hpp
        ) {
          changed = true;
          return {
            ...item,
            nama: latest.nama,
            hargaJual: latest.hargaJual,
            hpp: latest.hpp,
          };
        }
        return item;
      });
      return changed ? { ...prev, cartItems: syncedItems } : prev;
    });
  }, [menus, draftHydrated]);

  const updateOrderDraft = useCallback(
    (updater: Partial<OrderDraft> | ((prev: OrderDraft) => OrderDraft)) => {
      setOrderDraft((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
        const safeStep: 1 | 2 = next.cartItems.length === 0 ? 1 : next.step;
        return {
          ...next,
          step: safeStep,
          updatedAt: nowTimeWib(),
        };
      });
    },
    []
  );

  const clearOrderDraft = useCallback(() => {
    setOrderDraft(EMPTY_ORDER_DRAFT);
  }, []);

  const parkCurrentDraft = useCallback(
    (customLabel?: string): ParkedOrderDraft | null => {
      if (orderDraft.cartItems.length === 0) return null;
      const fallbackLabel =
        orderDraft.namaPelanggan.trim() || `Draft Pesanan #${parkedDrafts.length + 1}`;
      const parked: ParkedOrderDraft = {
        ...orderDraft,
        id: `draft-${crypto.randomUUID()}`,
        label: customLabel?.trim() || fallbackLabel,
        updatedAt: nowTimeWib(),
      };
      setParkedDrafts((prev) => [parked, ...prev]);
      setOrderDraft(EMPTY_ORDER_DRAFT);
      return parked;
    },
    [orderDraft, parkedDrafts.length]
  );

  const restoreParkedDraft = useCallback(
    (draftId: string) => {
      const target = parkedDrafts.find((d) => d.id === draftId);
      if (!target) return;

      // Bila keranjang aktif sedang berisi barang lain, parkir otomatis agar tidak tertimpa hilang
      if (orderDraft.cartItems.length > 0) {
        const autoSaved: ParkedOrderDraft = {
          ...orderDraft,
          id: `draft-${crypto.randomUUID()}`,
          label: orderDraft.namaPelanggan.trim() || 'Draft Sebelumnya',
          updatedAt: nowTimeWib(),
        };
        setParkedDrafts((prev) => [autoSaved, ...prev.filter((d) => d.id !== draftId)]);
      } else {
        setParkedDrafts((prev) => prev.filter((d) => d.id !== draftId));
      }

      const { id: _ignoredId, label: _ignoredLabel, ...restDraft } = target;
      void _ignoredId;
      void _ignoredLabel;
      setOrderDraft({
        ...restDraft,
        step: restDraft.cartItems.length > 0 ? restDraft.step : 1,
        updatedAt: nowTimeWib(),
      });
    },
    [parkedDrafts, orderDraft]
  );

  const deleteParkedDraft = useCallback((draftId: string) => {
    setParkedDrafts((prev) => prev.filter((d) => d.id !== draftId));
  }, []);

  const runWithSync = useCallback(async <T,>(label: string, fn: () => Promise<T>): Promise<T> => {
    const id = nextTaskId.current++;
    setSyncTasks((prev) => [...prev, { id, label }]);
    try {
      return await fn();
    } finally {
      setSyncTasks((prev) => prev.filter((t) => t.id !== id));
    }
  }, []);

  const reportError = useCallback((prefix: string, error: unknown) => {
    const message = formatErrorMessage(error);
    console.warn(`${prefix}: ${message}`);
    setErrorMsg(`${prefix}: ${message}`);
  }, []);

  const refetchMenus = useCallback(async () => {
    const { data, error } = await supabase.from('menus').select('*').order('kode');
    if (!error && data) setMenus((data as MenuRow[]).map(mapMenu));
  }, [supabase]);

  const dismissReadyNotification = useCallback((id: string) => {
    setReadyNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Deteksi pesanan yang baru berubah menjadi 'Siap Saji' (dari Chef) untuk ditampilkan ke Kasir
  useEffect(() => {
    const prevMap = prevOrderStatusRef.current;
    const newlyReady: { id: string; kodePesanan: string; namaPelanggan: string; nomorMeja: string }[] = [];

    for (const ord of orders) {
      const prevStatus = prevMap.get(ord.id);
      if (
        currentUser.role === 'kasir' &&
        ord.status === 'Siap Saji' &&
        prevStatus !== undefined &&
        prevStatus !== 'Siap Saji'
      ) {
        newlyReady.push({
          id: ord.id,
          kodePesanan: ord.kodePesanan,
          namaPelanggan: ord.namaPelanggan,
          nomorMeja: ord.nomorMeja,
        });
      }
    }

    prevOrderStatusRef.current = new Map(orders.map((o) => [o.id, o.status]));

    if (newlyReady.length > 0) {
      setReadyNotifications((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const fresh = newlyReady.filter((n) => !existingIds.has(n.id));
        return fresh.length > 0 ? [...fresh, ...prev] : prev;
      });
    }
  }, [orders, currentUser.role]);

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

  const refreshCatalog = useCallback(async () => {
    setIsCatalogLoading(true);
    try {
      await runWithSync('Memuat daftar barang & pesanan terbaru...', async () => {
        await Promise.all([refetchMenus(), refetchOrders(), refetchExpenses()]);
      });
    } catch (err) {
      reportError('Gagal memuat ulang data', err);
    } finally {
      setIsCatalogLoading(false);
    }
  }, [runWithSync, refetchMenus, refetchOrders, refetchExpenses, reportError]);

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

  // Langganan realtime antar perangkat (Kasir, Chef, dan Bos)
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const notifyOrdersChanged = useCallback(() => {
    void channelRef.current?.send({
      type: 'broadcast',
      event: 'orders-updated',
      payload: { ts: Date.now() },
    });
  }, []);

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
      )
      .on('broadcast', { event: 'orders-updated' }, () => debounce('orders', refetchOrders));

    if (isBos) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () =>
        debounce('expenses', refetchExpenses)
      );
    }

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void refetchOrders();
      }
    });
    channelRef.current = channel;
    const pending = timers.current;
    return () => {
      channelRef.current = null;
      Object.values(pending).forEach(clearTimeout);
      supabase.removeChannel(channel);
    };
  }, [supabase, isBos, refetchOrders, refetchMenus, refetchExpenses]);

  // Sinkronisasi otomatis di latar belakang (polling ringan + focus/visibility)
  // agar Chef & Kasir langsung melihat perubahan status tanpa perlu refresh manual.
  useEffect(() => {
    if (isOffline) return;

    const syncNow = () => {
      if (document.visibilityState === 'visible') {
        void refetchOrders();
      }
    };

    const interval = setInterval(syncNow, 3000);
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', syncNow);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', syncNow);
    };
  }, [isOffline, refetchOrders]);

  const uploadPhotoIfNeeded = useCallback(
    async (foto: string | undefined): Promise<string | undefined> => {
      if (!foto || !foto.startsWith('data:')) return foto;
      const blob = dataUrlToBlob(foto);
      if (blob.size > MAX_PHOTO_BYTES) {
        throw new Error('Ukuran foto melebihi batas maksimal 5 MB');
      }
      if (!ALLOWED_PHOTO_MIMES.has(blob.type)) {
        throw new Error(
          `Format foto "${blob.type || 'tidak dikenal'}" tidak didukung (gunakan JPG, PNG, atau WebP)`
        );
      }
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

  const addMenu = useCallback(
    async (menu: MenuItem): Promise<boolean> => {
      const tempId = `temp-${crypto.randomUUID()}`;
      setMenus((prev) => [{ ...menu, id: tempId }, ...prev]);
      return runWithSync('Menyimpan menu baru...', async () => {
        try {
          const foto = await uploadPhotoIfNeeded(menu.foto);
          const { data, error } = await supabase
            .from('menus')
            .insert(menuToRow({ ...menu, foto }))
            .select('*')
            .single<MenuRow>();
          if (error) throw error;
          setMenus((prev) => prev.map((m) => (m.id === tempId ? mapMenu(data) : m)));
          return true;
        } catch (err) {
          setMenus((prev) => prev.filter((m) => m.id !== tempId));
          reportError('Gagal menambahkan menu', err);
          return false;
        }
      });
    },
    [supabase, uploadPhotoIfNeeded, reportError, runWithSync]
  );

  const updateMenu = useCallback(
    async (id: string, updated: Partial<MenuItem>): Promise<boolean> => {
      if (!isUuid(id)) {
        reportError('Gagal memperbarui menu', 'Menu masih dalam proses penyimpanan, coba sesaat lagi');
        return false;
      }
      setMenus((prev) => prev.map((m) => (m.id === id ? { ...m, ...updated } : m)));
      return runWithSync('Memperbarui data menu...', async () => {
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
          return true;
        } catch (err) {
          reportError('Gagal memperbarui menu', err);
          refetchMenus();
          return false;
        }
      });
    },
    [supabase, uploadPhotoIfNeeded, reportError, refetchMenus, runWithSync]
  );

  const deleteMenu = useCallback(
    async (id: string) => {
      setMenus((prev) => prev.filter((m) => m.id !== id));
      await runWithSync('Menghapus menu...', async () => {
        const { error } = await supabase.from('menus').delete().eq('id', id);
        if (error) {
          reportError('Gagal menghapus menu', error);
          refetchMenus();
        }
      });
    },
    [supabase, reportError, refetchMenus, runWithSync]
  );

  const saveOrder = useCallback(
    async (order: Order): Promise<Order | null> => {
      return runWithSync('Menyimpan pesanan ke server...', async () => {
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
          setOrderDraft(EMPTY_ORDER_DRAFT);
          refetchMenus();
          notifyOrdersChanged();
        }
        return saved;
      });
    },
    [supabase, fetchOrder, refetchMenus, notifyOrdersChanged, reportError, runWithSync]
  );

  const updateOrder = useCallback(
    async (id: string, updated: Partial<Order>) => {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...updated } : o)));
      await runWithSync('Memperbarui data pesanan...', async () => {
        try {
          const keys = Object.keys(updated);
          if (keys.length === 1 && updated.status !== undefined) {
            const result = await updateOrderStatus(id, updated.status);
            if (!result.ok) throw new Error(result.error);
            setOrders((prev) => prev.map((o) => (o.id === id ? result.data : o)));
            notifyOrdersChanged();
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
          notifyOrdersChanged();
        } catch (err) {
          reportError('Gagal memperbarui pesanan', err);
          refetchOrders();
        }
      });
    },
    [supabase, fetchOrder, notifyOrdersChanged, reportError, refetchOrders, runWithSync]
  );

  const deleteOrder = useCallback(
    async (id: string) => {
      setOrders((prev) => prev.filter((o) => o.id !== id));
      await runWithSync('Menghapus pesanan...', async () => {
        const { error } = await supabase.from('orders').delete().eq('id', id);
        if (error) {
          reportError('Gagal menghapus pesanan', error);
          refetchOrders();
        } else {
          notifyOrdersChanged();
        }
      });
    },
    [supabase, notifyOrdersChanged, reportError, refetchOrders, runWithSync]
  );

  const addExpense = useCallback(
    async (expense: IngredientExpense) => {
      const tempId = `temp-${crypto.randomUUID()}`;
      setExpenses((prev) => [{ ...expense, id: tempId }, ...prev]);
      await runWithSync('Mencatat pengeluaran bahan...', async () => {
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
      });
    },
    [supabase, currentUser.id, reportError, runWithSync]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      await runWithSync('Menghapus catatan pengeluaran...', async () => {
        const { error } = await supabase.from('expenses').delete().eq('id', id);
        if (error) {
          reportError('Gagal menghapus pengeluaran', error);
          refetchExpenses();
        }
      });
    },
    [supabase, reportError, refetchExpenses, runWithSync]
  );

  const addUser = useCallback(
    async (input: NewAccountInput): Promise<string | null> => {
      return runWithSync('Mendaftarkan akun baru...', async () => {
        const result = await createAccount(input);
        if (!result.ok) return result.error;
        setUsers((prev) => [...prev.filter((u) => u.id !== result.data.id), result.data]);
        return null;
      });
    },
    [runWithSync]
  );

  const deleteUser = useCallback(
    async (id: string) => {
      const snapshot = users;
      setUsers((prev) => prev.filter((u) => u.id !== id));
      await runWithSync('Menghapus akun...', async () => {
        const result = await deleteAccount(id);
        if (!result.ok) {
          setUsers(snapshot);
          reportError('Gagal menghapus akun', result.error);
          return;
        }
        const { data } = await supabase.from('profiles').select('*').order('created_at');
        if (data) setUsers((data as ProfileRow[]).map(mapProfile));
      });
    },
    [users, supabase, reportError, runWithSync]
  );

  const value: MasakiniContextValue = {
    currentUser,
    users,
    menus,
    orders,
    expenses,
    syncLabel,
    isLagging,
    isOffline,
    isCatalogLoading,
    refreshCatalog,
    readyNotifications,
    dismissReadyNotification,
    orderDraft,
    parkedDrafts,
    updateOrderDraft,
    clearOrderDraft,
    parkCurrentDraft,
    restoreParkedDraft,
    deleteParkedDraft,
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
      {currentUser.role === 'kasir' && readyNotifications.length > 0 && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed bottom-4 right-4 z-[60] max-w-sm w-[calc(100vw-2rem)] space-y-2"
        >
          {readyNotifications.map((notif) => (
            <div
              key={notif.id}
              className="flex items-start gap-3 px-4 py-3.5 rounded-xl bg-[#0F766E] text-white border border-[#99F6E4]/40 shadow-xl"
            >
              <BellRing aria-hidden="true" className="w-5 h-5 shrink-0 text-[#99F6E4] mt-0.5" />
              <div className="flex-1 min-w-0 text-xs">
                <p className="font-semibold text-white">
                  Pesanan Siap Saji dari Dapur!
                </p>
                <p className="text-[#CCFBF1] mt-0.5">
                  <strong className="font-mono-num text-white">{notif.kodePesanan}</strong> ·{' '}
                  {notif.namaPelanggan}
                  {notif.nomorMeja && notif.nomorMeja !== '-' ? ` (${notif.nomorMeja})` : ''}
                </p>
                <a
                  href="/daftar-pesanan"
                  onClick={() => dismissReadyNotification(notif.id)}
                  className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-md bg-white text-[#0F766E] font-semibold hover:bg-[#F0FDFA] transition-colors"
                >
                  <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5" />
                  <span>Lihat di Data Pemesanan</span>
                </a>
              </div>
              <button
                type="button"
                onClick={() => dismissReadyNotification(notif.id)}
                aria-label="Tutup notifikasi pesanan siap saji"
                className="text-[#CCFBF1] hover:text-white cursor-pointer"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-[60] max-w-sm flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#FDF2F2] border border-[#9E2A2B]/30 text-[#7A1C1D] text-xs font-semibold shadow-lg"
        >
          <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 text-[#9E2A2B] mt-0.5" />
          <span className="flex-1">{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            aria-label="Tutup pesan"
            className="text-[#7A1C1D] hover:opacity-75 cursor-pointer"
          >
            <X aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>
      )}
    </MasakiniContext.Provider>
  );
}
