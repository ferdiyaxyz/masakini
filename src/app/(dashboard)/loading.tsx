import { Loader2 } from 'lucide-react';

export default function DashboardLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#FDECEB] border border-[#D5211E]/30 text-xs font-medium text-[#1C0A0A]">
        <Loader2 aria-hidden="true" className="w-4 h-4 shrink-0 animate-spin text-[#D5211E]" />
        <span>
          <strong className="font-semibold text-[#9E1412]">Memuat data dari server...</strong> Mohon
          tunggu sebentar apabila koneksi jaringan sedang lambat.
        </span>
      </div>

      <div className="h-28 rounded-2xl bg-[#EBDAD6]/60 animate-pulse" />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="bg-white border border-[#EBDAD6] rounded-xl p-5 space-y-3"
          >
            <div className="h-3 w-28 rounded bg-[#EBDAD6] animate-pulse" />
            <div className="h-7 w-36 rounded bg-[#F5ECEA] animate-pulse" />
            <div className="h-3 w-24 rounded bg-[#F5ECEA] animate-pulse" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#EBDAD6] rounded-xl p-6 space-y-4">
          <div className="h-5 w-48 rounded bg-[#EBDAD6] animate-pulse" />
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="py-3 border-t border-[#EBDAD6] flex items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-44 rounded bg-[#EBDAD6] animate-pulse" />
                <div className="h-3 w-28 rounded bg-[#F5ECEA] animate-pulse" />
              </div>
              <div className="h-6 w-20 rounded bg-[#F5ECEA] animate-pulse" />
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#EBDAD6] rounded-xl p-6 space-y-4">
          <div className="h-5 w-40 rounded bg-[#EBDAD6] animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((box) => (
              <div key={box} className="h-20 rounded-lg bg-[#FBF8F6] border border-[#EBDAD6] animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
