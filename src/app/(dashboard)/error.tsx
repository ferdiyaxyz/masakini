'use client';

import { AlertCircle, RotateCcw } from 'lucide-react';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto mt-16 bg-white border border-[#EBDAD6] rounded-2xl p-8 text-center space-y-4 shadow-sm">
      <div className="w-12 h-12 mx-auto rounded-full bg-[#FDECEB] flex items-center justify-center">
        <AlertCircle aria-hidden="true" className="w-6 h-6 text-[#D5211E]" />
      </div>
      <h2 className="font-display text-xl font-semibold text-[#1C0A0A]">Terjadi kesalahan</h2>
      <p className="text-xs text-[#664848] leading-relaxed">
        {error.message || 'Data tidak dapat dimuat. Periksa koneksi ke Supabase lalu coba lagi.'}
      </p>
      <button
        type="button"
        onClick={reset}
        className="min-h-10 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D5211E] hover:bg-[#B81B18] text-white text-xs font-semibold cursor-pointer"
      >
        <RotateCcw aria-hidden="true" className="w-3.5 h-3.5 text-white" />
        Coba Lagi
      </button>
    </div>
  );
}
