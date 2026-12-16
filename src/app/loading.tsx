import { Loader2 } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';

export default function RootLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen w-full masakini-workspace-bg text-[#1C0A0A] flex flex-col items-center justify-center p-6"
    >
      <div className="bg-white border border-[#EBDAD6] rounded-2xl px-6 py-5 max-w-sm w-full flex items-center gap-3.5 shadow-sm">
        <BrandMark size="sm" variant="on-light" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#1C0A0A] flex items-center gap-2">
            <span>Memuat Masakini...</span>
            <Loader2 aria-hidden="true" className="w-3.5 h-3.5 shrink-0 animate-spin text-[#D5211E]" />
          </p>
          <p className="text-xs text-[#664848] mt-0.5">
            Menghubungkan ke server, mohon tunggu sebentar.
          </p>
        </div>
      </div>
    </div>
  );
}
