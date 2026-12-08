import type { Worksheet } from 'exceljs';
import type {
  ExpenseCategory,
  IngredientExpense,
  MenuCategory,
  Order,
  UserRole,
} from '@/types/masakini';
import { formatDateIndo } from '@/utils/formatters';

export interface MenuPerformanceItem {
  id: string;
  kode: string;
  nama: string;
  kategori: MenuCategory;
  qty: number;
  omzet: number;
  hpp: number;
  selisih: number;
}

export interface ExportLaporanParams {
  role: UserRole;
  dateRange: { from: string; to: string };
  categoryFilter: 'Semua' | MenuCategory;
  orders: Order[];
  expenses: IngredientExpense[];
  menuPerformance: MenuPerformanceItem[];
  paymentBreakdown: {
    Tunai: { count: number; total: number };
    QRIS: { count: number; total: number };
    'Transfer / EDC': { count: number; total: number };
  };
  summaryStats: {
    jumlahPesanan: number;
    totalPorsi: number;
    totalPenjualan: number;
    totalHpp: number;
    selisihHpp: number;
    totalPengeluaranBahan: number;
    labaSetelahBahan: number;
  };
}

const COLORS = {
  maroonDark: 'FF47101B',
  maroon: 'FF5C1624',
  creamLight: 'FFFAF6F0',
  creamZebra: 'FFFDFBF7',
  creamTotal: 'FFF3ECE1',
  borderWarm: 'FFD6C8B4',
  goldAccent: 'FFC99A3E',
  textPrimary: 'FF2B0A11',
  textMuted: 'FF755057',
  white: 'FFFFFFFF',
} as const;

const RUPIAH_FMT = '"Rp"#,##0;-"Rp"#,##0;"Rp"0';
const INT_FMT = '#,##0';
const PCT_FMT = '0.0%';

interface StyledTableColumn {
  name: string;
  width: number;
  align?: 'left' | 'center' | 'right';
  numFmt?: string;
  wrapText?: boolean;
  totalsRowLabel?: string;
  totalsRowFunction?: 'none' | 'sum' | 'count' | 'average';
}

function writeSheetBanner(
  ws: Worksheet,
  title: string,
  subtitle: string,
  spanCols: number
) {
  const lastCol = Math.max(2, spanCols);
  ws.mergeCells(1, 1, 1, lastCol);
  ws.mergeCells(2, 1, 2, lastCol);

  const titleCell = ws.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: COLORS.creamLight } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.maroonDark } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 28;

  const subCell = ws.getCell(2, 1);
  subCell.value = subtitle;
  subCell.font = { name: 'Calibri', size: 10, italic: false, color: { argb: COLORS.textPrimary } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.creamTotal } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  subCell.border = {
    bottom: { style: 'medium', color: { argb: COLORS.goldAccent } },
  };
  ws.getRow(2).height = 20;
}

function addSectionHeading(ws: Worksheet, rowNumber: number, heading: string, spanCols: number) {
  ws.mergeCells(rowNumber, 1, rowNumber, Math.max(2, spanCols));
  const cell = ws.getCell(rowNumber, 1);
  cell.value = heading;
  cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: COLORS.maroonDark } };
  cell.alignment = { vertical: 'middle', horizontal: 'left' };
  ws.getRow(rowNumber).height = 22;
}

/**
 * Menambahkan native Excel Table (lengkap dengan filter dropdown & baris Total opsional)
 * sekaligus menata border, perataan, format angka Rupiah, dan lebar kolom.
 * Mengembalikan nomor baris berikutnya setelah tabel selesai.
 */
function addFormattedTable(opts: {
  ws: Worksheet;
  tableName: string;
  startRow: number;
  columns: StyledTableColumn[];
  rows: (string | number)[][];
  totalsRow?: boolean;
  emptyPlaceholder?: (string | number)[];
}): number {
  const {
    ws,
    tableName,
    startRow,
    columns,
    rows,
    totalsRow = false,
    emptyPlaceholder,
  } = opts;

  const hasData = rows.length > 0;
  const effectiveRows = hasData
    ? rows
    : [
        emptyPlaceholder ??
          columns.map((col, idx) => (idx === 0 ? '-' : col.numFmt ? 0 : 'Tidak ada data')),
      ];
  const showTotals = totalsRow && hasData;

  ws.addTable({
    name: tableName,
    ref: `A${startRow}`,
    headerRow: true,
    totalsRow: showTotals,
    style: {
      theme: 'TableStyleMedium3',
      showRowStripes: true,
    },
    columns: columns.map((col) => ({
      name: col.name,
      filterButton: true,
      totalsRowLabel: showTotals ? col.totalsRowLabel : undefined,
      totalsRowFunction: showTotals ? col.totalsRowFunction ?? 'none' : undefined,
    })),
    rows: effectiveRows,
  });

  // Terapkan lebar kolom terbaik jika kolom ini lebih lebar dari tabel sebelumnya di sheet yang sama
  columns.forEach((col, index) => {
    const excelCol = ws.getColumn(index + 1);
    const currentWidth = excelCol.width ?? 10;
    if (col.width > currentWidth) {
      excelCol.width = col.width;
    }
  });

  const headerRowObj = ws.getRow(startRow);
  headerRowObj.height = 24;
  columns.forEach((col, colIdx) => {
    const cell = headerRowObj.getCell(colIdx + 1);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.creamLight } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.maroon } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: col.align ?? 'left',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: COLORS.maroonDark } },
      bottom: { style: 'medium', color: { argb: COLORS.goldAccent } },
      left: { style: 'thin', color: { argb: COLORS.maroonDark } },
      right: { style: 'thin', color: { argb: COLORS.maroonDark } },
    };
  });

  effectiveRows.forEach((_, rowOffset) => {
    const rNum = startRow + 1 + rowOffset;
    const rowObj = ws.getRow(rNum);
    rowObj.height = 21;
    const isEven = rowOffset % 2 === 1;
    const fillArgb = isEven ? COLORS.creamZebra : COLORS.white;

    columns.forEach((col, colIdx) => {
      const cell = rowObj.getCell(colIdx + 1);
      cell.font = {
        name: 'Calibri',
        size: 10,
        italic: !hasData,
        color: { argb: hasData ? COLORS.textPrimary : COLORS.textMuted },
      };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col.align ?? 'left',
        wrapText: Boolean(col.wrapText),
      };
      if (col.numFmt && typeof cell.value === 'number') {
        cell.numFmt = col.numFmt;
      }
      cell.border = {
        top: { style: 'thin', color: { argb: COLORS.borderWarm } },
        bottom: { style: 'thin', color: { argb: COLORS.borderWarm } },
        left: { style: 'thin', color: { argb: COLORS.borderWarm } },
        right: { style: 'thin', color: { argb: COLORS.borderWarm } },
      };
    });
  });

  const lastDataRow = startRow + effectiveRows.length;
  if (showTotals) {
    const totalRowNum = lastDataRow + 1;
    const totalRowObj = ws.getRow(totalRowNum);
    totalRowObj.height = 23;
    columns.forEach((col, colIdx) => {
      const cell = totalRowObj.getCell(colIdx + 1);
      // Isi nilai result pada formula SUBTOTAL agar pratinjau spreadsheet langsung menampilkan angka
      if (cell.value && typeof cell.value === 'object' && 'formula' in cell.value) {
        const nums = effectiveRows
          .map((r) => r[colIdx])
          .filter((v): v is number => typeof v === 'number');
        let computed: number | undefined;
        if (col.totalsRowFunction === 'sum') {
          computed = nums.reduce((acc, n) => acc + n, 0);
        } else if (col.totalsRowFunction === 'count') {
          computed = effectiveRows.length;
        } else if (col.totalsRowFunction === 'average') {
          computed = nums.length > 0 ? nums.reduce((acc, n) => acc + n, 0) / nums.length : 0;
        }
        if (computed !== undefined) {
          cell.value = { formula: (cell.value as { formula: string }).formula, result: computed };
        }
      }
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.textPrimary } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.creamTotal } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col.align ?? 'left',
      };
      if (col.numFmt) {
        cell.numFmt = col.numFmt;
      }
      cell.border = {
        top: { style: 'medium', color: { argb: COLORS.maroon } },
        bottom: { style: 'double', color: { argb: COLORS.maroonDark } },
        left: { style: 'thin', color: { argb: COLORS.borderWarm } },
        right: { style: 'thin', color: { argb: COLORS.borderWarm } },
      };
    });
    return totalRowNum + 1;
  }

  return lastDataRow + 1;
}

function summarizeOrderItems(order: Order): { text: string; totalQty: number } {
  const parts = order.items.map((i) => `${i.qty}x ${i.nama}`);
  const totalQty = order.items.reduce((s, i) => s + i.qty, 0);
  return { text: parts.join(', '), totalQty };
}

function formatTableSeat(order: Order): string {
  if (!order.nomorMeja || order.nomorMeja === '-' || order.nomorMeja === order.tipe) {
    return order.tipe;
  }
  return `${order.tipe} (${order.nomorMeja})`;
}

export async function buildLaporanWorkbookBuffer(
  params: ExportLaporanParams
): Promise<{ buffer: ArrayBuffer; filename: string }> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Masakini FnB System';
  wb.created = new Date();

  const {
    role,
    dateRange,
    categoryFilter,
    orders,
    expenses,
    menuPerformance,
    paymentBreakdown,
    summaryStats,
  } = params;

  const isBos = role === 'bos';
  const periodLabel =
    dateRange.from === dateRange.to
      ? formatDateIndo(dateRange.from)
      : `${formatDateIndo(dateRange.from)} s/d ${formatDateIndo(dateRange.to)}`;

  const downloadedAt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  if (!isBos) {
    // Workbook Kasir: Rekap setoran metode pembayaran + tabel transaksi shift (tanpa HPP/margin)
    const ws = wb.addWorksheet('Rekap Kas Shift', {
      views: [{ showGridLines: true }],
    });

    writeSheetBanner(
      ws,
      'MASAKINI · REKAP KAS & SETORAN SHIFT HARIAN',
      `Tanggal Shift: ${periodLabel}   |   Total Transaksi: ${orders.length}   |   Diunduh: ${downloadedAt} WIB`,
      11
    );

    let cursor = 4;
    addSectionHeading(ws, cursor, '1. Ringkasan Setoran per Metode Pembayaran', 11);
    cursor += 1;

    cursor = addFormattedTable({
      ws,
      tableName: 'TabelSetoranShift',
      startRow: cursor,
      totalsRow: true,
      columns: [
        { name: 'Metode Pembayaran', width: 24, totalsRowLabel: 'TOTAL SETORAN SHIFT' },
        { name: 'Jumlah Transaksi', width: 18, align: 'center', numFmt: INT_FMT, totalsRowFunction: 'sum' },
        { name: 'Total Penerimaan', width: 24, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
      ],
      rows: [
        ['Tunai (Laci Kas)', paymentBreakdown.Tunai.count, paymentBreakdown.Tunai.total],
        ['QRIS', paymentBreakdown.QRIS.count, paymentBreakdown.QRIS.total],
        ['Transfer / EDC', paymentBreakdown['Transfer / EDC'].count, paymentBreakdown['Transfer / EDC'].total],
      ],
    });

    cursor += 1;
    addSectionHeading(ws, cursor, '2. Tabel Rincian Transaksi Shift', 11);
    cursor += 1;

    addFormattedTable({
      ws,
      tableName: 'TabelTransaksiShift',
      startRow: cursor,
      totalsRow: true,
      columns: [
        { name: 'No', width: 6, align: 'center', totalsRowLabel: 'TOTAL' },
        { name: 'Kode Pesanan', width: 15, align: 'center', totalsRowFunction: 'count' },
        { name: 'Tanggal', width: 14, align: 'center' },
        { name: 'Waktu', width: 9, align: 'center' },
        { name: 'Pelanggan', width: 22 },
        { name: 'Layanan', width: 18 },
        { name: 'Rincian Menu', width: 38, wrapText: true },
        { name: 'Porsi', width: 9, align: 'center', numFmt: INT_FMT, totalsRowFunction: 'sum' },
        { name: 'Metode Bayar', width: 16, align: 'center' },
        { name: 'Status', width: 13, align: 'center' },
        { name: 'Total Tagihan', width: 20, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
      ],
      rows: orders.map((ord, idx) => {
        const { text, totalQty } = summarizeOrderItems(ord);
        return [
          idx + 1,
          ord.kodePesanan,
          formatDateIndo(ord.tanggal),
          ord.waktu,
          ord.namaPelanggan,
          formatTableSeat(ord),
          text,
          totalQty,
          ord.metodePembayaran,
          ord.status,
          ord.totalHarga,
        ];
      }),
    });

    const raw = await wb.xlsx.writeBuffer();
    return {
      buffer: raw as ArrayBuffer,
      filename: `rekap-kas-kasir-${dateRange.from}.xlsx`,
    };
  }

  // Workbook Bos: 3 sheet terstruktur (Penjualan & Ringkasan, Performa Menu, Pengeluaran Bahan)
  const wsSales = wb.addWorksheet('Penjualan & Ringkasan', {
    views: [{ showGridLines: true }],
  });

  writeSheetBanner(
    wsSales,
    'MASAKINI · LAPORAN KEUANGAN & PENJUALAN',
    `Periode: ${periodLabel}   |   Filter Kategori: ${categoryFilter}   |   Diunduh: ${downloadedAt} WIB`,
    14
  );

  let rowCursor = 4;
  addSectionHeading(wsSales, rowCursor, '1. Ringkasan Kinerja Keuangan', 14);
  rowCursor += 1;

  const grossMarginPct =
    summaryStats.totalPenjualan > 0
      ? summaryStats.selisihHpp / summaryStats.totalPenjualan
      : 0;

  rowCursor = addFormattedTable({
    ws: wsSales,
    tableName: 'TabelRingkasanKeuangan',
    startRow: rowCursor,
    totalsRow: false,
    columns: [
      { name: 'Indikator Keuangan', width: 32 },
      { name: 'Keterangan', width: 36 },
      { name: 'Nominal', width: 22, align: 'right', numFmt: RUPIAH_FMT },
    ],
    rows: [
      [
        'Total Penjualan (Omzet)',
        `${summaryStats.jumlahPesanan} pesanan (${summaryStats.totalPorsi} porsi)`,
        summaryStats.totalPenjualan,
      ],
      ['Total HPP Terjual', 'Akumulasi modal pokok menu terjual', summaryStats.totalHpp],
      [
        'Selisih HPP & Penjualan (Laba Kotor)',
        `Margin kotor ${(grossMarginPct * 100).toFixed(1)}%`,
        summaryStats.selisihHpp,
      ],
      [
        'Total Pengeluaran Belanja Bahan',
        `${expenses.length} catatan pengeluaran pada periode ini`,
        summaryStats.totalPengeluaranBahan,
      ],
      [
        'Arus Kas Bersih (Omzet dikurangi Belanja Bahan)',
        'Selisih omzet terhadap pengeluaran belanja dapur',
        summaryStats.labaSetelahBahan,
      ],
    ],
  });

  rowCursor += 1;
  addSectionHeading(wsSales, rowCursor, '2. Rekonsiliasi per Metode Pembayaran', 14);
  rowCursor += 1;

  rowCursor = addFormattedTable({
    ws: wsSales,
    tableName: 'TabelRekonsiliasiPembayaran',
    startRow: rowCursor,
    totalsRow: true,
    columns: [
      { name: 'Metode Pembayaran', width: 32, totalsRowLabel: 'TOTAL REKONSILIASI' },
      { name: 'Jumlah Transaksi', width: 20, align: 'center', numFmt: INT_FMT, totalsRowFunction: 'sum' },
      { name: 'Total Penjualan', width: 22, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
    ],
    rows: [
      ['Tunai', paymentBreakdown.Tunai.count, paymentBreakdown.Tunai.total],
      ['QRIS', paymentBreakdown.QRIS.count, paymentBreakdown.QRIS.total],
      ['Transfer / EDC', paymentBreakdown['Transfer / EDC'].count, paymentBreakdown['Transfer / EDC'].total],
    ],
  });

  rowCursor += 1;
  addSectionHeading(wsSales, rowCursor, '3. Tabel Rincian Transaksi Penjualan', 14);
  rowCursor += 1;

  addFormattedTable({
    ws: wsSales,
    tableName: 'TabelTransaksiPenjualan',
    startRow: rowCursor,
    totalsRow: true,
    columns: [
      { name: 'No', width: 6, align: 'center', totalsRowLabel: 'TOTAL' },
      { name: 'Kode Pesanan', width: 15, align: 'center', totalsRowFunction: 'count' },
      { name: 'Tanggal', width: 14, align: 'center' },
      { name: 'Waktu', width: 9, align: 'center' },
      { name: 'Pelanggan', width: 22 },
      { name: 'Layanan', width: 18 },
      { name: 'Rincian Menu', width: 38, wrapText: true },
      { name: 'Porsi', width: 9, align: 'center', numFmt: INT_FMT, totalsRowFunction: 'sum' },
      { name: 'Metode Bayar', width: 16, align: 'center' },
      { name: 'Status', width: 13, align: 'center' },
      { name: 'Dicatat Oleh', width: 18 },
      { name: 'Penjualan', width: 19, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
      { name: 'HPP', width: 18, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
      { name: 'Selisih HPP', width: 20, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
    ],
    rows: orders.map((ord, idx) => {
      const { text, totalQty } = summarizeOrderItems(ord);
      return [
        idx + 1,
        ord.kodePesanan,
        formatDateIndo(ord.tanggal),
        ord.waktu,
        ord.namaPelanggan,
        formatTableSeat(ord),
        text,
        totalQty,
        ord.metodePembayaran,
        ord.status,
        ord.dibuatOleh,
        ord.totalHarga,
        ord.totalHpp,
        ord.totalHarga - ord.totalHpp,
      ];
    }),
  });

  // Sheet 2: Performa Menu
  const wsMenu = wb.addWorksheet('Performa Menu', {
    views: [{ showGridLines: true }],
  });

  writeSheetBanner(
    wsMenu,
    'MASAKINI · TABEL PERFORMA PENJUALAN & HPP PER MENU',
    `Periode: ${periodLabel}   |   Filter Kategori: ${categoryFilter}   |   Diunduh: ${downloadedAt} WIB`,
    9
  );

  addSectionHeading(wsMenu, 4, 'Peringkat Penjualan, HPP, dan Margin Kotor per Menu', 9);

  addFormattedTable({
    ws: wsMenu,
    tableName: 'TabelPerformaMenu',
    startRow: 5,
    totalsRow: true,
    columns: [
      { name: 'Peringkat', width: 11, align: 'center', totalsRowLabel: 'TOTAL' },
      { name: 'Kode Menu', width: 13, align: 'center' },
      { name: 'Nama Menu', width: 32 },
      { name: 'Kategori', width: 14, align: 'center' },
      { name: 'Porsi Terjual', width: 15, align: 'center', numFmt: INT_FMT, totalsRowFunction: 'sum' },
      { name: 'Omzet Penjualan', width: 22, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
      { name: 'Total HPP', width: 20, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
      { name: 'Selisih HPP', width: 22, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
      { name: 'Margin Kotor', width: 14, align: 'right', numFmt: PCT_FMT, totalsRowFunction: 'average' },
    ],
    rows: menuPerformance.map((item, idx) => [
      idx + 1,
      item.kode,
      item.nama,
      item.kategori,
      item.qty,
      item.omzet,
      item.hpp,
      item.selisih,
      item.omzet > 0 ? item.selisih / item.omzet : 0,
    ]),
  });

  // Sheet 3: Pengeluaran Bahan
  const wsExp = wb.addWorksheet('Pengeluaran Bahan', {
    views: [{ showGridLines: true }],
  });

  writeSheetBanner(
    wsExp,
    'MASAKINI · BUKU PENGELUARAN BELANJA BAHAN',
    `Periode: ${periodLabel}   |   Jumlah Catatan: ${expenses.length}   |   Diunduh: ${downloadedAt} WIB`,
    7
  );

  addSectionHeading(wsExp, 4, 'Tabel Pencatatan Pengeluaran Bahan Dapur & Operasional', 7);

  addFormattedTable({
    ws: wsExp,
    tableName: 'TabelPengeluaranBahan',
    startRow: 5,
    totalsRow: true,
    columns: [
      { name: 'No', width: 6, align: 'center', totalsRowLabel: 'TOTAL' },
      { name: 'Tanggal', width: 15, align: 'center' },
      { name: 'Nama Bahan', width: 32 },
      { name: 'Kategori', width: 20 },
      { name: 'Jumlah Satuan', width: 18, align: 'center' },
      { name: 'Catatan', width: 28, wrapText: true },
      { name: 'Biaya', width: 20, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
    ],
    rows: expenses.map((exp, idx) => [
      idx + 1,
      formatDateIndo(exp.tanggal),
      exp.namaBahan,
      exp.kategori,
      exp.jumlahSatuan,
      exp.catatan,
      exp.biaya,
    ]),
  });

  const raw = await wb.xlsx.writeBuffer();
  return {
    buffer: raw as ArrayBuffer,
    filename: `laporan-keuangan-masakini-${dateRange.from}-sd-${dateRange.to}.xlsx`,
  };
}

export interface ExportBukuPengeluaranParams {
  dateRange: { from: string; to: string };
  expenses: IngredientExpense[];
  totalPenjualanPeriode: number;
}

function formatWeekdayIndo(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function triggerXlsxDownload(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadLaporanExcel(params: ExportLaporanParams): Promise<void> {
  const { buffer, filename } = await buildLaporanWorkbookBuffer(params);
  triggerXlsxDownload(buffer, filename);
}

const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'Bahan Baku',
  'Bumbu & Rempah',
  'Minuman & Susu',
  'Kemasan & Gas',
];

export async function buildBukuPengeluaranWorkbookBuffer(
  params: ExportBukuPengeluaranParams
): Promise<{ buffer: ArrayBuffer; filename: string }> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Masakini FnB System';
  wb.created = new Date();

  const { dateRange, expenses, totalPenjualanPeriode } = params;
  const chronological = [...expenses].sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const totalBiaya = chronological.reduce((sum, e) => sum + e.biaya, 0);
  const activeDates = Array.from(new Set(chronological.map((e) => e.tanggal)));
  const avgPerTx = chronological.length > 0 ? Math.round(totalBiaya / chronological.length) : 0;
  const avgPerDay = activeDates.length > 0 ? Math.round(totalBiaya / activeDates.length) : 0;
  const largestExpense = chronological.reduce<IngredientExpense | null>(
    (best, cur) => (!best || cur.biaya > best.biaya ? cur : best),
    null
  );
  const ratioAgainstSales =
    totalPenjualanPeriode > 0 ? ((totalBiaya / totalPenjualanPeriode) * 100).toFixed(1) : null;

  const periodLabel =
    dateRange.from === dateRange.to
      ? formatDateIndo(dateRange.from)
      : `${formatDateIndo(dateRange.from)} s/d ${formatDateIndo(dateRange.to)}`;

  const downloadedAt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  // Sheet 1: Buku Pengeluaran Detail (Ringkasan + Tabel Buku Besar Kronologis)
  const wsDetail = wb.addWorksheet('Buku Pengeluaran Detail', {
    views: [{ showGridLines: true }],
  });

  writeSheetBanner(
    wsDetail,
    'MASAKINI · LAPORAN BUKU PENGELUARAN BAHAN & OPERASIONAL DAPUR',
    `Periode: ${periodLabel}   |   Jumlah Catatan: ${chronological.length} transaksi belanja   |   Diunduh: ${downloadedAt} WIB`,
    10
  );

  let cursor = 4;
  addSectionHeading(wsDetail, cursor, '1. Ringkasan Eksekutif Pengeluaran Bahan', 10);
  cursor += 1;

  cursor = addFormattedTable({
    ws: wsDetail,
    tableName: 'TabelRingkasanPengeluaran',
    startRow: cursor,
    totalsRow: false,
    columns: [
      { name: 'Indikator Pengeluaran', width: 34 },
      { name: 'Keterangan', width: 42 },
      { name: 'Nominal', width: 22, align: 'right', numFmt: RUPIAH_FMT },
    ],
    rows: [
      [
        'Total Pengeluaran Belanja Bahan',
        `${chronological.length} catatan belanja pada periode terpilih`,
        totalBiaya,
      ],
      [
        'Rata-Rata Biaya per Transaksi Belanja',
        'Rerata nilai setiap catatan pembelian bahan',
        avgPerTx,
      ],
      [
        'Rata-Rata Pengeluaran per Hari Belanja',
        `${activeDates.length} hari aktif belanja pada periode ini`,
        avgPerDay,
      ],
      [
        'Pembelanjaan Tunggal Terbesar',
        largestExpense
          ? `${largestExpense.namaBahan} (${formatDateIndo(largestExpense.tanggal)})`
          : 'Belum ada transaksi belanja',
        largestExpense ? largestExpense.biaya : 0,
      ],
      [
        'Pembanding Omzet Penjualan Periode',
        ratioAgainstSales !== null
          ? `Belanja bahan setara ${ratioAgainstSales}% dari omzet periode`
          : 'Belum ada omzet penjualan pada periode ini',
        totalPenjualanPeriode,
      ],
    ],
  });

  cursor += 1;
  addSectionHeading(wsDetail, cursor, '2. Tabel Buku Besar Pengeluaran Bahan Secara Detail', 10);
  cursor += 1;

  addFormattedTable({
    ws: wsDetail,
    tableName: 'TabelBukuPengeluaranDetail',
    startRow: cursor,
    totalsRow: true,
    columns: [
      { name: 'No', width: 6, align: 'center', totalsRowLabel: 'TOTAL' },
      { name: 'Kode Catatan', width: 14, align: 'center', totalsRowFunction: 'count' },
      { name: 'Tanggal Belanja', width: 16, align: 'center' },
      { name: 'Hari', width: 12, align: 'center' },
      { name: 'Kategori Pengeluaran', width: 20 },
      { name: 'Nama Bahan', width: 34 },
      { name: 'Volume Satuan', width: 18, align: 'center' },
      { name: 'Catatan Pemasok', width: 30, wrapText: true },
      { name: 'Porsi Biaya', width: 13, align: 'right', numFmt: PCT_FMT, totalsRowFunction: 'sum' },
      { name: 'Nominal Biaya', width: 20, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
    ],
    rows: chronological.map((exp, idx) => [
      idx + 1,
      `EXP-${String(idx + 1).padStart(3, '0')}`,
      formatDateIndo(exp.tanggal),
      formatWeekdayIndo(exp.tanggal),
      exp.kategori,
      exp.namaBahan,
      exp.jumlahSatuan,
      exp.catatan && exp.catatan !== '-' ? exp.catatan : '-',
      totalBiaya > 0 ? exp.biaya / totalBiaya : 0,
      exp.biaya,
    ]),
  });

  // Sheet 2: Rekap Kategori & Harian
  const wsRecap = wb.addWorksheet('Rekap Kategori & Harian', {
    views: [{ showGridLines: true }],
  });

  writeSheetBanner(
    wsRecap,
    'MASAKINI · REKAPITULASI PENGELUARAN PER KATEGORI & HARIAN',
    `Periode: ${periodLabel}   |   Hari Aktif Belanja: ${activeDates.length} hari   |   Diunduh: ${downloadedAt} WIB`,
    6
  );

  let recapCursor = 4;
  addSectionHeading(wsRecap, recapCursor, '1. Tabel Rekapitulasi Pengeluaran per Kategori Bahan', 6);
  recapCursor += 1;

  const categoryRows: (string | number)[][] = EXPENSE_CATEGORIES.map((cat) => {
    const items = chronological.filter((e) => e.kategori === cat);
    const subtotal = items.reduce((s, e) => s + e.biaya, 0);
    const avgCat = items.length > 0 ? Math.round(subtotal / items.length) : 0;
    const itemNames = Array.from(new Set(items.map((i) => i.namaBahan)));
    return [
      cat,
      items.length,
      itemNames.length > 0 ? itemNames.join(', ') : 'Tidak ada belanja pada kategori ini',
      avgCat,
      totalBiaya > 0 ? subtotal / totalBiaya : 0,
      subtotal,
    ];
  });

  recapCursor = addFormattedTable({
    ws: wsRecap,
    tableName: 'TabelPengeluaranPerKategori',
    startRow: recapCursor,
    totalsRow: true,
    columns: [
      { name: 'Kategori Bahan', width: 22, totalsRowLabel: 'TOTAL KATEGORI' },
      { name: 'Frekuensi Belanja', width: 18, align: 'center', numFmt: INT_FMT, totalsRowFunction: 'sum' },
      { name: 'Daftar Bahan Dibeli', width: 44, wrapText: true },
      { name: 'Rerata per Belanja', width: 20, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'average' },
      { name: 'Porsi Anggaran', width: 15, align: 'right', numFmt: PCT_FMT, totalsRowFunction: 'sum' },
      { name: 'Total Biaya Kategori', width: 22, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
    ],
    rows: categoryRows,
  });

  recapCursor += 1;
  addSectionHeading(wsRecap, recapCursor, '2. Tabel Rekapitulasi Pengeluaran Belanja Harian', 6);
  recapCursor += 1;

  const dailyRows: (string | number)[][] = activeDates.map((iso, idx) => {
    const dayItems = chronological.filter((e) => e.tanggal === iso);
    const dayTotal = dayItems.reduce((s, e) => s + e.biaya, 0);
    const details = dayItems.map((e) => `${e.namaBahan} (${e.jumlahSatuan})`).join(', ');
    return [
      idx + 1,
      formatDateIndo(iso),
      formatWeekdayIndo(iso),
      dayItems.length,
      details,
      dayTotal,
    ];
  });

  addFormattedTable({
    ws: wsRecap,
    tableName: 'TabelPengeluaranHarian',
    startRow: recapCursor,
    totalsRow: true,
    columns: [
      { name: 'No', width: 6, align: 'center', totalsRowLabel: 'TOTAL' },
      { name: 'Tanggal Belanja', width: 16, align: 'center', totalsRowFunction: 'count' },
      { name: 'Hari', width: 12, align: 'center' },
      { name: 'Frekuensi Belanja', width: 18, align: 'center', numFmt: INT_FMT, totalsRowFunction: 'sum' },
      { name: 'Rincian Belanja Harian', width: 48, wrapText: true },
      { name: 'Total Belanja Harian', width: 22, align: 'right', numFmt: RUPIAH_FMT, totalsRowFunction: 'sum' },
    ],
    rows: dailyRows,
  });

  const raw = await wb.xlsx.writeBuffer();
  return {
    buffer: raw as ArrayBuffer,
    filename: `buku-pengeluaran-bahan-masakini-${dateRange.from}-sd-${dateRange.to}.xlsx`,
  };
}

export async function downloadBukuPengeluaranExcel(
  params: ExportBukuPengeluaranParams
): Promise<void> {
  const { buffer, filename } = await buildBukuPengeluaranWorkbookBuffer(params);
  triggerXlsxDownload(buffer, filename);
}
