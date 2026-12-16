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
import { BrandMark, BrandWatermark } from '@/components/BrandMark';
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
    <div className="min-h-screen w-full masakini-workspace-bg flex flex-col lg:flex-row relative overflow-hidden">
      <div className="lg:w-[46%] masakini-brand-surface text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-[#D5211E]/35">
        <BrandWatermark
          tone="white"
          className="absolute -right-20 -bottom-20 w-[380px] h-[380px] opacity-[0.09] -rotate-6"
        />
        <BrandWatermark
          tone="white"
          className="absolute -left-24 top-1/3 w-[220px] h-[220px] opacity-[0.04] rotate-12"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 border border-white/15 rounded-xl"
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3.5">
            <BrandMark size="md" variant="on-dark" />
            <div>
              <p className="font-display text-2xl font-semibold tracking-tight text-white">
                Masakini
              </p>
              <p className="text-xs text-[#F5D5D3] tracking-wide">
                Sistem Pendataan &amp; Operasional FnB
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-md">
          <p className="text-xs font-semibold tracking-wide text-[#F5D5D3] mb-3">
            UMKM Lingk. Parigi RT.03 RW.11
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-white text-balance mb-5">
            Pencatatan pesanan, menu, dan laporan keuangan dalam satu sistem.
          </h1>
          <div className="w-16 h-[2px] rounded-full bg-[#D5211E]" />
        </div>

        <div aria-hidden="true" className="hidden lg:block" />
      </div>

      <main className="flex-1 flex items-center justify-center p-6 sm:p-12 lg:p-16 relative">
        <BrandWatermark
          tone="red"
          className="hidden sm:block absolute -right-16 -bottom-16 w-[300px] h-[300px] opacity-[0.045] -rotate-6"
        />

        <div className="w-full max-w-md relative z-10 bg-white/95 border border-[#EBDAD6] rounded-2xl p-7 sm:p-9 shadow-sm">
          <div className="mb-7">
            <p className="text-xs font-semibold text-[#B81B18] mb-1.5">Masuk ke Sistem</p>
            <h2 className="font-display text-3xl font-semibold text-[#1C0A0A] tracking-tight">
              Selamat Datang Kembali
            </h2>
            <p className="text-sm text-[#664848] mt-2">
              Silakan masukkan username dan password Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {errorMsg && (
              <div
                role="alert"
                className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#FDECEB] border border-[#D5211E]/35 text-[#9E1412] text-sm font-medium"
              >
                <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 text-[#D5211E]" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-medium text-[#1C0A0A] mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User
                  aria-hidden="true"
                  className="w-4 h-4 text-[#664848] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  className="w-full min-h-11 pl-10 pr-4 py-2.5 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-[#1C0A0A] placeholder:text-[#664848]/75 text-sm focus:bg-white focus:border-[#D5211E] transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#1C0A0A] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="w-4 h-4 text-[#664848] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  className="w-full min-h-11 pl-10 pr-12 py-2.5 rounded-lg bg-[#FBF8F6] border border-[#DFC4BE] text-[#1C0A0A] placeholder:text-[#664848]/75 text-sm focus:bg-white focus:border-[#D5211E] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-md text-[#664848] hover:text-[#1C0A0A] hover:bg-[#F5ECEA] active:bg-[#EBDAD6] transition-colors cursor-pointer"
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
              className="w-full min-h-11 flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-[#D5211E] hover:bg-[#B81B18] active:bg-[#9E1412] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin text-white" />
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
