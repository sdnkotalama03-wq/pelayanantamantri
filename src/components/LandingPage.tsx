import { useState } from 'react';
import { ArrowRight, ClipboardList, Lock, QrCode, ShieldCheck } from 'lucide-react';
import { DEFAULT_BACKGROUND_URL, DEFAULT_LOGO_URL } from '../data/defaults';
import type { ConnectionMode, PengaturanTampilan } from '../types';
import { ConnectionBadge } from './ConnectionBadge';

interface LandingPageProps {
  pengaturan: PengaturanTampilan;
  connectionMode: ConnectionMode;
  totalServicesCount: number;
  onOpenGuest: () => void;
  onOpenAdminLogin: () => void;
  onOpenQrModal: () => void;
}

export function LandingPage({
  pengaturan,
  connectionMode,
  totalServicesCount,
  onOpenGuest,
  onOpenAdminLogin,
  onOpenQrModal,
}: LandingPageProps) {
  const [logoError, setLogoError] = useState(false);
  const [bgError, setBgError] = useState(false);

  const logoSrc = logoError ? DEFAULT_LOGO_URL : pengaturan.logo_url || DEFAULT_LOGO_URL;
  const bgSrc = bgError ? DEFAULT_BACKGROUND_URL : pengaturan.background_url || DEFAULT_BACKGROUND_URL;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-navy-950 text-white">
      {/* Full-Screen School Photo Background with Measured Institutional Scrim */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={bgSrc}
          alt="Foto Gedung dan Pendidik Sekolah"
          referrerPolicy="no-referrer"
          onError={() => setBgError(true)}
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/90 via-navy-900/72 to-navy-950/92" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/50 via-transparent to-navy-950/50" />
      </div>

      {/* Top Utility Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <ConnectionBadge mode={connectionMode} variant="dark" />

        <button
          type="button"
          onClick={onOpenQrModal}
          className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
        >
          <QrCode className="h-4 w-4 text-amber-300" />
          <span>Tampilkan QR Code Tamu</span>
        </button>
      </header>

      {/* Main Centered Institutional Hero & Dual Portal Cards */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8 sm:py-12">
        <div className="flex flex-col items-center text-center">
          <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-2xl bg-white/95 p-2.5 shadow-2xl ring-2 ring-amber-400/60 sm:h-28 sm:w-28">
            <img
              src={logoSrc}
              alt="Logo SD Negeri Kotalama 3"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-full w-full object-contain"
            />
          </div>

          <p className="text-xs font-semibold tracking-wide text-amber-300 sm:text-sm">
            Pelayanan Publik Pendidikan Terpadu · {totalServicesCount} Jenis Layanan Aktif
          </p>

          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl sm:leading-[1.12]">
            {pengaturan.judul}
          </h1>

          <p className="mt-4 max-w-2xl text-balance text-sm leading-relaxed text-slate-200 sm:text-base">
            {pengaturan.subjudul}
          </p>
        </div>

        {/* Two Prominent Navigation Cards with Glassmorphism */}
        <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-5 sm:mt-12 md:grid-cols-2">
          {/* Card 1: Portal Layanan Tamu (Primary Focal Action) */}
          <button
            type="button"
            onClick={onOpenGuest}
            className="group relative flex flex-col justify-between rounded-2xl border border-amber-300/35 bg-navy-900/70 p-6 text-left shadow-xl backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/65 hover:bg-navy-900/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:p-7"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/30">
                  <ClipboardList className="h-6 w-6" />
                </div>
                <span className="text-xs font-medium text-amber-200/90">Akses Terbuka</span>
              </div>

              <h2 className="mt-5 font-display text-xl font-bold text-white">
                Portal Layanan Tamu
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-200/90">
                Pendaftaran layanan bagi orang tua, wali murid, tamu dinas, dan masyarakat umum tanpa memerlukan kata sandi.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
              <span className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-navy-950 transition-colors group-hover:bg-amber-400 whitespace-nowrap shrink-0">
                <span>Isi Formulir Layanan</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          {/* Card 2: Login Admin Sekolah */}
          <button
            type="button"
            onClick={onOpenAdminLogin}
            className="group relative flex flex-col justify-between rounded-2xl border border-white/20 bg-navy-950/65 p-6 text-left shadow-xl backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-navy-950/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:p-7"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-300">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Khusus Petugas</span>
                </span>
              </div>

              <h2 className="mt-5 font-display text-xl font-bold text-white">
                Login Admin Sekolah
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Kelola rekap layanan, ubah status permohonan, pantau grafik statistik, ekspor/impor CSV, serta sinkronisasi Google Spreadsheet.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
              <span className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-white/20 whitespace-nowrap shrink-0">
                <span>Masuk Dashboard Admin</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        </div>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-navy-950/60 px-5 py-4 text-center backdrop-blur-sm">
        <p className="text-xs text-slate-300">
          SD Negeri Kotalama 3 · Dinas Pendidikan dan Kebudayaan Kota Malang
        </p>
      </footer>
    </div>
  );
}
