import { useEffect, useState, type FormEvent } from 'react';
import { Image as ImageIcon, Loader2, RotateCcw, Save } from 'lucide-react';
import {
  DEFAULT_BACKGROUND_URL,
  DEFAULT_LOGO_URL,
  DEFAULT_PENGATURAN,
} from '../../data/defaults';
import { updateTampilan } from '../../services/database';
import type { PengaturanTampilan } from '../../types';

interface AppearanceTabProps {
  pengaturan: PengaturanTampilan;
  onSaved: (next: PengaturanTampilan) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function AppearanceTab({ pengaturan, onSaved, onNotify }: AppearanceTabProps) {
  const [judul, setJudul] = useState(pengaturan.judul);
  const [subjudul, setSubjudul] = useState(pengaturan.subjudul);
  const [logoUrl, setLogoUrl] = useState(pengaturan.logo_url);
  const [backgroundUrl, setBackgroundUrl] = useState(pengaturan.background_url);
  const [saving, setSaving] = useState(false);
  const [logoPreviewErr, setLogoPreviewErr] = useState(false);
  const [bgPreviewErr, setBgPreviewErr] = useState(false);

  useEffect(() => {
    setJudul(pengaturan.judul);
    setSubjudul(pengaturan.subjudul);
    setLogoUrl(pengaturan.logo_url);
    setBackgroundUrl(pengaturan.background_url);
  }, [pengaturan]);

  const handleRestoreDefaults = () => {
    setJudul(DEFAULT_PENGATURAN.judul);
    setSubjudul(DEFAULT_PENGATURAN.subjudul);
    setLogoUrl(DEFAULT_LOGO_URL);
    setBackgroundUrl(DEFAULT_BACKGROUND_URL);
    setLogoPreviewErr(false);
    setBgPreviewErr(false);
    onNotify(
      'info',
      'Aset Bawaan Dimuat',
      'Klik "Simpan Tampilan" untuk menerapkan perubahan ke database.'
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: PengaturanTampilan = {
      judul: judul.trim() || DEFAULT_PENGATURAN.judul,
      subjudul: subjudul.trim() || DEFAULT_PENGATURAN.subjudul,
      logo_url: logoUrl.trim() || DEFAULT_LOGO_URL,
      background_url: backgroundUrl.trim() || DEFAULT_BACKGROUND_URL,
      qr_guest_url: pengaturan.qr_guest_url || '',
    };

    setSaving(true);
    try {
      await updateTampilan(next);
      onSaved(next);
      onNotify(
        'success',
        'Tampilan Berhasil Disimpan',
        'Identitas visual dan pengaturan beranda telah diperbarui.'
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Menyimpan Tampilan',
        err instanceof Error ? err.message : 'Silakan coba lagi.'
      );
    } finally {
      setSaving(false);
    }
  };

  const effectiveLogo = logoPreviewErr ? DEFAULT_LOGO_URL : logoUrl || DEFAULT_LOGO_URL;
  const effectiveBg = bgPreviewErr
    ? DEFAULT_BACKGROUND_URL
    : backgroundUrl || DEFAULT_BACKGROUND_URL;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Form Column */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Edit Tampilan Aplikasi
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Perubahan langsung disinkronkan ke sheet <span className="font-mono">Pengaturan_Tampilan</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Aset Bawaan Sekolah</span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="app-judul" className="block text-xs font-semibold text-slate-700">
              Judul Aplikasi
            </label>
            <input
              id="app-judul"
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
          </div>

          <div>
            <label htmlFor="app-subjudul" className="block text-xs font-semibold text-slate-700">
              Subjudul Layanan
            </label>
            <textarea
              id="app-subjudul"
              rows={2}
              required
              value={subjudul}
              onChange={(e) => setSubjudul(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
          </div>

          <div>
            <label htmlFor="app-logo" className="block text-xs font-semibold text-slate-700">
              URL Logo Sekolah
            </label>
            <input
              id="app-logo"
              type="text"
              value={logoUrl}
              onChange={(e) => {
                setLogoUrl(e.target.value);
                setLogoPreviewErr(false);
              }}
              placeholder="/assets/aistudio/logo_tamantri_f51b676d.jpeg atau https://..."
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Kosongkan untuk menggunakan logo resmi bawaan SD Negeri Kotalama 3.
            </p>
          </div>

          <div>
            <label htmlFor="app-bg" className="block text-xs font-semibold text-slate-700">
              URL Foto Background Sekolah
            </label>
            <input
              id="app-bg"
              type="text"
              value={backgroundUrl}
              onChange={(e) => {
                setBackgroundUrl(e.target.value);
                setBgPreviewErr(false);
              }}
              placeholder="/assets/aistudio/IMG_3010_1efe0d71.JPG atau https://..."
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Disarankan gambar lanskap beresolusi tinggi (rasio 16:9 atau 4:3).
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
            ) : (
              <Save className="h-4 w-4 text-amber-300" />
            )}
            <span>{saving ? 'Menyimpan...' : 'Simpan Tampilan'}</span>
          </button>
        </div>
      </form>

      {/* Live Preview Column */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-5">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-navy-800" />
          <h3 className="font-display text-sm font-bold text-slate-900">
            Pratinjau Langsung Beranda
          </h3>
        </div>

        {/* Simulated Hero Preview */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-navy-950 p-6 text-center text-white">
          <img
            src={effectiveBg}
            alt="Pratinjau Latar Belakang Sekolah"
            referrerPolicy="no-referrer"
            onError={() => setBgPreviewErr(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-navy-950/90 via-navy-900/75 to-navy-950/92" />

          <div className="relative z-10 flex flex-col items-center py-4">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-xl bg-white p-1.5 shadow-lg ring-2 ring-amber-400/60">
              <img
                src={effectiveLogo}
                alt="Pratinjau Logo Sekolah"
                referrerPolicy="no-referrer"
                onError={() => setLogoPreviewErr(true)}
                className="h-full w-full object-contain"
              />
            </div>
            <p className="font-display text-base font-bold leading-snug text-white">
              {judul || DEFAULT_PENGATURAN.judul}
            </p>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-200">
              {subjudul || DEFAULT_PENGATURAN.subjudul}
            </p>
          </div>
        </div>

        {/* Individual Asset Thumbnails */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold text-slate-600">Pratinjau Logo</p>
            <div className="mt-2 flex h-24 items-center justify-center rounded-lg bg-white p-2">
              <img
                src={effectiveLogo}
                alt="Logo Sekolah"
                referrerPolicy="no-referrer"
                onError={() => setLogoPreviewErr(true)}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold text-slate-600">Pratinjau Foto Latar</p>
            <div className="mt-2 h-24 overflow-hidden rounded-lg bg-navy-900">
              <img
                src={effectiveBg}
                alt="Background Sekolah"
                referrerPolicy="no-referrer"
                onError={() => setBgPreviewErr(true)}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
