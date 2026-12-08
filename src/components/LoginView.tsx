'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { usernameToEmail } from '@/lib/supabase/config';

interface LoginViewProps {
  initialError?: string;
}

export const LoginView: React.FC<LoginViewProps> = ({ initialError }) => {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError ?? '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUser = username.trim().toLowerCase();
    if (!trimmedUser || !password) {
      setErrorMsg('Masukkan username dan password terlebih dahulu');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const supabase = createClient();
      const email = trimmedUser.includes('@') ? trimmedUser : usernameToEmail(trimmedUser);
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        setErrorMsg('Username atau password salah');
        setSubmitting(false);
        return;
      }

      router.replace('/ringkasan');
      router.refresh();
    } catch {
      setErrorMsg('Gagal terhubung ke Supabase. Periksa konfigurasi .env.local.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF6F0] flex flex-col lg:flex-row">
      <div className="lg:w-[46%] bg-[#47101B] text-[#FAF6F0] p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-[#C99A3E]/30">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 border border-[#C99A3E]/20 rounded-sm"
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-md border border-[#C99A3E]/60 bg-[#5C1624] flex items-center justify-center shrink-0">
              <svg
                aria-hidden="true"
                viewBox="0 0 32 32"
                className="w-6 h-6 text-[#DEC078]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M6 23V9l10 8 10-8v14" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M4 25h24" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold tracking-tight text-[#FAF6F0]">
                Masakini
              </p>
              <p className="text-xs text-[#DEC078] tracking-wide">
                Sistem Pendataan &amp; Operasional FnB
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 my-12 lg:my-0 max-w-md">
          <p className="text-xs font-medium tracking-wide text-[#DEC078] mb-3">
            UMKM Lingk. Parigi RT.03 RW.11
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-[#FAF6F0] text-balance mb-5">
            Pencatatan pesanan, menu, dan laporan keuangan dalam satu sistem.
          </h1>
          <div className="w-16 h-[1px] bg-[#C99A3E] mb-6" />
          <p className="text-sm text-[#E6DDD0] leading-relaxed">
            Pembagian peran operasional antara Kasir dan Bos di Masakini: mulai dari pendataan
            pemesanan, status penyajian, riwayat transaksi, laporan keuangan, hingga pengelolaan
            menu dan pendaftaran akun.
          </p>
        </div>

        <div className="relative z-10 pt-6 border-t border-[#C99A3E]/25 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div>
            <p className="font-semibold text-[#DEC078] mb-1">Akses Kasir</p>
            <p className="text-[#E6DDD0] leading-relaxed">
              Pendataan pemesanan, pembaruan status pesanan, riwayat transaksi, serta rekap kas
              harian.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#DEC078] mb-1">Akses Bos</p>
            <p className="text-[#E6DDD0] leading-relaxed">
              Kelola data pemesanan, kelola menu &amp; HPP, laporan keuangan lengkap, serta
              pendaftaran akun.
            </p>
          </div>
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-[#FAF6F0]">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <p className="text-xs font-medium text-[#8F6314] mb-1.5">Masuk ke Sistem</p>
            <h2 className="font-display text-3xl font-semibold text-[#2B0A11] tracking-tight">
              Selamat Datang Kembali
            </h2>
            <p className="text-sm text-[#755057] mt-2">
              Silakan masukkan username dan password akun Kasir atau Bos.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {errorMsg && (
              <div
                role="alert"
                className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#FDF2F2] border border-[#9E2A2B]/30 text-[#7A1C1D] text-sm font-medium"
              >
                <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 text-[#9E2A2B]" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-medium text-[#2B0A11] mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User
                  aria-hidden="true"
                  className="w-4 h-4 text-[#755057] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Masukkan username"
                  autoComplete="username"
                  className="w-full min-h-11 pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#D6C8B4] text-[#2B0A11] placeholder:text-[#755057]/75 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F6314] focus:border-[#5C1624] transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#2B0A11] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="w-4 h-4 text-[#755057] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className="w-full min-h-11 pl-10 pr-12 py-2.5 rounded-lg bg-white border border-[#D6C8B4] text-[#2B0A11] placeholder:text-[#755057]/75 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F6314] focus:border-[#5C1624] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-md text-[#755057] hover:text-[#2B0A11] hover:bg-[#F3ECE1] active:bg-[#E6DDD0] transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="w-4 h-4" />
                  ) : (
                    <Eye aria-hidden="true" className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-11 flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-[#5C1624] hover:bg-[#47101B] active:bg-[#2B0A11] disabled:opacity-60 disabled:cursor-not-allowed text-[#FAF6F0] text-sm font-semibold border border-[#C99A3E]/40 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F6314]"
            >
              {submitting ? (
                <>
                  <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin text-[#DEC078]" />
                  <span>Memeriksa Akun...</span>
                </>
              ) : (
                <span>Masuk ke Sistem</span>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
