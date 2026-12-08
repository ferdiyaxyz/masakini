'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { NewAccountInput, UserAccount, UserRole } from '../types/masakini';

interface PendaftaranAkunViewProps {
  users: UserAccount[];
  currentUserId: string;
  onAddUser: (newUser: NewAccountInput) => Promise<string | null>;
  onDeleteUser: (id: string) => void | Promise<void>;
  externalFocusForm?: boolean;
  onConsumeExternalFocusForm?: () => void;
}

export const PendaftaranAkunView: React.FC<PendaftaranAkunViewProps> = ({
  users,
  currentUserId,
  onAddUser,
  onDeleteUser,
  externalFocusForm,
  onConsumeExternalFocusForm,
}) => {
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('kasir');
  const [jabatan, setJabatan] = useState('Kasir');

  const [errorMsg, setErrorMsg] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingUser, setDeletingUser] = useState<UserAccount | null>(null);

  const nameInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (externalFocusForm) {
      nameInputRef.current?.focus();
      onConsumeExternalFocusForm?.();
    }
  }, [externalFocusForm, onConsumeExternalFocusForm]);

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    if (!jabatan.trim() || jabatan === 'Kasir' || jabatan === 'Bos (Pemilik UMKM)') {
      setJabatan(nextRole === 'bos' ? 'Bos (Pemilik UMKM)' : 'Kasir');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nama.trim();
    const cleanUsername = username.trim().toLowerCase();

    if (!cleanName || !cleanUsername || !password) {
      setErrorMsg('Lengkapi nama lengkap, username, dan password terlebih dahulu');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter');
      return;
    }

    if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      setErrorMsg(`Username "${cleanUsername}" sudah terdaftar, gunakan username lain`);
      return;
    }

    const input: NewAccountInput = {
      nama: cleanName,
      username: cleanUsername,
      password,
      role,
      jabatan: jabatan.trim() || (role === 'bos' ? 'Bos' : 'Kasir'),
    };

    setSubmitting(true);
    setErrorMsg('');
    const err = await onAddUser(input);
    setSubmitting(false);

    if (err) {
      setErrorMsg(err);
      return;
    }

    setNama('');
    setUsername('');
    setPassword('');
    setRole('kasir');
    setJabatan('Kasir');
    setFeedbackMsg(
      `Akun ${input.role === 'bos' ? 'Bos' : 'Kasir'} atas nama "${input.nama}" berhasil didaftarkan`
    );
  };

  const handleConfirmDelete = () => {
    if (!deletingUser) return;
    const deletedName = deletingUser.nama;
    onDeleteUser(deletingUser.id);
    setDeletingUser(null);
    setFeedbackMsg(`Akun "${deletedName}" telah dihapus`);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#8F6314] mb-1">
          Bos · Pendaftaran Akun Pengguna
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#2B0A11]">
          Pendaftaran &amp; Daftar Akun
        </h2>
        <p className="text-xs text-[#755057] mt-1">
          Daftarkan akun baru untuk Kasir atau Bos agar dapat masuk ke sistem Masakini.
        </p>
      </div>

      {feedbackMsg && (
        <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#F0FDF4] border border-[#15803D]/25 text-[#14532D] text-xs font-semibold">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
            {feedbackMsg}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMsg('')}
            aria-label="Tutup pesan"
            className="text-[#14532D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form Pendaftaran Akun */}
        <div className="lg:col-span-5 bg-white border border-[#E6DDD0] rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-[#47101B] text-[#FAF6F0]">
            <h3 className="font-display text-lg font-semibold">Daftarkan Akun Baru</h3>
            <p className="text-xs text-[#DEC078]">
              Akun yang dibuat langsung aktif untuk login
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
            {errorMsg && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 rounded-lg bg-[#FDF2F2] border border-[#9E2A2B]/30 text-[#7A1C1D] text-xs font-semibold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-[#9E2A2B]" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="reg-nama"
                className="block text-xs font-semibold text-[#2B0A11] mb-1"
              >
                Nama Lengkap <span className="text-[#9E2A2B]">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="reg-nama"
                type="text"
                value={nama}
                onChange={(e) => {
                  setNama(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Contoh: Nadia Pratama"
                className="w-full px-3.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#D6C8B4] text-sm text-[#2B0A11] focus:outline-none focus:border-[#5C1624]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-username"
                  className="block text-xs font-semibold text-[#2B0A11] mb-1"
                >
                  Username <span className="text-[#9E2A2B]">*</span>
                </label>
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Contoh: kasir2"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#D6C8B4] font-mono-num text-xs text-[#2B0A11] focus:outline-none focus:border-[#5C1624]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-[#2B0A11] mb-1"
                >
                  Password <span className="text-[#9E2A2B]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-3 pr-9 py-2 rounded-lg bg-[#FAF6F0] border border-[#D6C8B4] text-xs text-[#2B0A11] focus:outline-none focus:border-[#5C1624]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#755057] hover:text-[#2B0A11] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B0A11] mb-1.5">
                Peran Akses
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {(['kasir', 'bos'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleChange(r)}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      role === r
                        ? 'bg-[#5C1624] text-[#FAF6F0] border-[#C99A3E]'
                        : 'bg-[#FAF6F0] text-[#2B0A11] border-[#D6C8B4] hover:border-[#8F6314]'
                    }`}
                  >
                    {r === 'bos' ? 'Bos (Pemilik)' : 'Kasir'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-jabatan"
                className="block text-xs font-semibold text-[#2B0A11] mb-1"
              >
                Keterangan Jabatan
              </label>
              <input
                id="reg-jabatan"
                type="text"
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                placeholder="Contoh: Kasir Shift Pagi"
                className="w-full px-3.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#D6C8B4] text-xs text-[#2B0A11] focus:outline-none focus:border-[#5C1624]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#5C1624] hover:bg-[#47101B] disabled:opacity-60 text-[#FAF6F0] text-xs font-semibold border border-[#C99A3E]/40 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#DEC078]" />
                  <span>Mendaftarkan...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 text-[#DEC078]" />
                  <span>Simpan &amp; Daftarkan Akun</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right: Daftar Akun Terdaftar */}
        <div className="lg:col-span-7 bg-white border border-[#E6DDD0] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E6DDD0] flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#2B0A11]">
                Daftar Akun Aktif
              </h3>
              <p className="text-xs text-[#755057]">
                {users.length} pengguna terdaftar dalam sistem Masakini
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6DDD0] bg-[#FAF6F0] text-[11px] font-semibold text-[#755057]">
                  <th className="py-3 px-5">Nama Lengkap</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Peran</th>
                  <th className="py-3 px-4">Jabatan</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD0] text-xs">
                {users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id} className="hover:bg-[#FAF6F0]/60 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-[#2B0A11]">
                        {u.nama}
                        {isSelf && (
                          <span className="text-[11px] font-medium text-[#8F6314] ml-1.5">
                            · Sedang aktif
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-[#5C1624] font-medium">
                        {u.username}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#2B0A11]">
                        {u.role === 'bos' ? 'Bos' : 'Kasir'}
                      </td>
                      <td className="py-3.5 px-4 text-[#755057]">{u.jabatan}</td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setDeletingUser(u)}
                          aria-label={`Hapus akun ${u.nama}`}
                          className="p-1.5 rounded-lg border border-[#E6DDD0] text-[#9E2A2B] hover:bg-[#FDF2F2] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B0A11]/55 backdrop-blur-[2px]">
          <div className="bg-white border border-[#E6DDD0] rounded-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#2B0A11]">
              Hapus Akun "{deletingUser.nama}"?
            </h3>
            <p className="text-xs text-[#755057] leading-relaxed">
              Username <strong className="font-mono-num text-[#2B0A11]">{deletingUser.username}</strong>{' '}
              tidak akan dapat digunakan untuk masuk ke sistem lagi.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="px-4 py-2 rounded-lg border border-[#D6C8B4] text-xs font-semibold text-[#2B0A11] hover:bg-[#FAF6F0] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-[#9E2A2B] hover:bg-[#7A1C1D] text-white text-xs font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
