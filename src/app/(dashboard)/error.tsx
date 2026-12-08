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
    <div className="max-w-lg mx-auto mt-16 bg-white border border-[#E6DDD0] rounded-xl p-8 text-center space-y-4">
      <div className="w-12 h-12 mx-auto rounded-full bg-[#FDF2F2] flex items-center justify-center">
        <AlertCircle className="w-6 h-6 text-[#9E2A2B]" />
      </div>
      <h2 className="font-display text-xl font-semibold text-[#2B0A11]">Terjadi kesalahan</h2>
      <p className="text-xs text-[#755057] leading-relaxed">
        {error.message || 'Data tidak dapat dimuat. Periksa koneksi ke Supabase lalu coba lagi.'}
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5C1624] hover:bg-[#47101B] text-[#FAF6F0] text-xs font-semibold border border-[#C99A3E]/40 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5 text-[#DEC078]" />
        Coba Lagi
      </button>
    </div>
  );
}
