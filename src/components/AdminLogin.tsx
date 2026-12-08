import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from 'lucide-react';
import { DEFAULT_BACKGROUND_URL, DEFAULT_LOGO_URL } from '../data/defaults';
import { loginAdmin } from '../services/database';
import type { AdminUser, ConnectionMode, PengaturanTampilan } from '../types';
import { ConnectionBadge } from './ConnectionBadge';

interface AdminLoginProps {
  pengaturan: PengaturanTampilan;
  connectionMode: ConnectionMode;
  onBackHome: () => void;
  onLoginSuccess: (admin: AdminUser) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function AdminLogin({
  pengaturan,
  connectionMode,
  onBackHome,
  onLoginSuccess,
  onNotify,
}: AdminLoginProps) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [logoError, setLogoError] = useState(false);
  const [bgError, setBgError] = useState(false);

  const logoSrc = logoError ? DEFAULT_LOGO_URL : pengaturan.logo_url || DEFAULT_LOGO_URL;
  const bgSrc = bgError ? DEFAULT_BACKGROUND_URL : pengaturan.background_url || DEFAULT_BACKGROUND_URL;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!userId.trim() || !password) {
      setErrorMsg('Mohon masukkan User ID dan Kata Sandi.');
      return;
    }

    setLoading(true);
    try {
      const admin = await loginAdmin(userId, password);
      onNotify('success', 'Login Berhasil', `Selamat datang, ${admin.Nama_Lengkap}.`);
      onLoginSuccess(admin);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk ke dashboard admin.';
      setErrorMsg(msg);
      onNotify('error', 'Login Gagal', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between bg-navy-950">
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={bgSrc}
          alt="Latar Belakang Sekolah"
          referrerPolicy="no-referrer"
          onError={() => setBgError(true)}
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-navy-950/88 backdrop-blur-[2px]" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-5">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Beranda</span>
        </button>

        <ConnectionBadge mode={connectionMode} variant="dark" />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 items-center px-5 py-8">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 p-2 ring-1 ring-slate-200">
              <img
                src={logoSrc}
                alt="Logo Sekolah"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain"
              />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              Login Admin Sekolah
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {pengaturan.judul}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="admin-userid" className="block text-sm font-semibold text-slate-800">
                User ID
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-userid"
                  type="text"
                  autoComplete="username"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Masukkan User ID"
                  className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-slate-800"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan Kata Sandi"
                  className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 text-amber-300" />
                  <span>Masuk Dashboard</span>
                </>
              )}
            </button>
          </form>
        </div>
      </main>

      <footer className="relative z-10 py-4 text-center text-xs text-slate-400">
        SD Negeri Kotalama 3 · Panel Administrasi Layanan Terpadu
      </footer>
    </div>
  );
}
