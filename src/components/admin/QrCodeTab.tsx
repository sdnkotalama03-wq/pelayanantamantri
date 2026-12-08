import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { updateTampilan } from '../../services/database';
import type { PengaturanTampilan } from '../../types';

interface QrCodeTabProps {
  pengaturan: PengaturanTampilan;
  defaultGuestUrl: string;
  activeGuestUrl: string;
  onSaved: (next: PengaturanTampilan) => void;
  onOpenPosterModal: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function QrCodeTab({
  pengaturan,
  defaultGuestUrl,
  activeGuestUrl,
  onSaved,
  onOpenPosterModal,
  onNotify,
}: QrCodeTabProps) {
  const [customUrl, setCustomUrl] = useState(pengaturan.qr_guest_url || '');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCustomUrl(pengaturan.qr_guest_url || '');
  }, [pengaturan.qr_guest_url]);

  const previewUrl = customUrl.trim() || defaultGuestUrl;
  const isCustomActive = Boolean(pengaturan.qr_guest_url?.trim());

  const handleAppendGuestParam = () => {
    const base = (customUrl.trim() || defaultGuestUrl).trim();
    try {
      const parsed = new URL(base);
      parsed.searchParams.set('mode', 'tamu');
      setCustomUrl(parsed.toString());
    } catch {
      onNotify(
        'error',
        'Format URL Belum Valid',
        'Pastikan alamat diawali dengan https:// atau http:// sebelum menambahkan parameter.'
      );
    }
  };

  const handleResetToDefault = async () => {
    setSaving(true);
    try {
      const next: PengaturanTampilan = {
        ...pengaturan,
        qr_guest_url: '',
      };
      await updateTampilan(next);
      setCustomUrl('');
      onSaved(next);
      onNotify(
        'success',
        'URL QR Code Dikembalikan ke Otomatis',
        'QR Code kini kembali mengarah ke alamat aplikasi saat ini (?mode=tamu).'
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Menyimpan Pengaturan',
        err instanceof Error ? err.message : 'Silakan coba lagi.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customUrl.trim();

    if (trimmed && !/^https?:\/\/.+/i.test(trimmed)) {
      onNotify(
        'error',
        'Alamat URL Tidak Valid',
        'Alamat link QR Code harus diawali dengan https:// atau http://'
      );
      return;
    }

    setSaving(true);
    try {
      const next: PengaturanTampilan = {
        ...pengaturan,
        qr_guest_url: trimmed,
      };
      await updateTampilan(next);
      onSaved(next);
      onNotify(
        'success',
        'Alamat Link QR Code Disimpan',
        trimmed
          ? 'Seluruh QR Code tamu pada Beranda, Dashboard, dan Poster telah diperbarui.'
          : 'QR Code kini menggunakan alamat otomatis aplikasi.'
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Menyimpan Alamat Link QR',
        err instanceof Error ? err.message : 'Silakan coba lagi.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeGuestUrl);
      setCopied(true);
      onNotify('success', 'Link QR Tamu Disalin', 'Tautan siap dibagikan kepada pengunjung.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('error', 'Gagal Menyalin', 'Silakan salin tautan secara manual.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left: URL Editor Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-7"
      >
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Edit Alamat Link URL QR Code Menu Tamu
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Ubah alamat tujuan ketika pengunjung memindai QR Code Tamu. Berguna jika sekolah menggunakan domain khusus, tautan pendek (seperti s.id / bit.ly), atau alamat publik tertentu. Perubahan otomatis tersinkron ke seluruh tampilan QR Code dan Poster Cetak.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="custom-qr-url"
              className="block text-xs font-semibold text-slate-700"
            >
              Alamat Link URL Tujuan QR Code Tamu
            </label>
            <div className="relative mt-1.5">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="custom-qr-url"
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder={defaultGuestUrl}
                className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
              />
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
              Kosongkan kolom ini untuk menggunakan alamat otomatis aplikasi saat ini. Pastikan menyertakan <span className="font-mono font-semibold text-slate-700">?mode=tamu</span> di akhir URL agar pengunjung langsung masuk ke formulir tamu tanpa melalui beranda.
            </p>
          </div>

          {/* Helper Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAppendGuestParam}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>Tambahkan ?mode=tamu</span>
            </button>

            <button
              type="button"
              disabled={saving || (!customUrl && !isCustomActive)}
              onClick={handleResetToDefault}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Gunakan URL Otomatis</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Alamat Otomatis Aplikasi Saat Ini</p>
            <p className="mt-1 break-all font-mono text-[11px] text-slate-600">{defaultGuestUrl}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <span className="text-xs text-slate-500">
            Status saat ini:{' '}
            <strong className="text-slate-800">
              {isCustomActive ? 'Menggunakan URL Kustom' : 'Menggunakan URL Otomatis'}
            </strong>
          </span>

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
            <span>{saving ? 'Menyimpan...' : 'Simpan Link QR'}</span>
          </button>
        </div>
      </form>

      {/* Right: Live QR Preview */}
      <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-5">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900">
            Pratinjau Langsung QR Code Tamu
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            QR Code berubah secara langsung mengikuti alamat URL yang Anda ketikkan.
          </p>

          <div className="mt-5 flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <QRCodeSVG
                value={previewUrl}
                size={200}
                level="H"
                fgColor="#0B1B36"
                bgColor="#FFFFFF"
              />
            </div>

            <p className="mt-4 text-xs font-semibold text-slate-800">Target URL Pratinjau</p>
            <p className="mt-1 w-full break-all rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-700">
              {previewUrl}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Copy className="h-4 w-4 text-slate-600" />
            )}
            <span>{copied ? 'Tersalin' : 'Salin Link Aktif'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPosterModal}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4 text-amber-300" />
            <span>Cetak Poster QR</span>
          </button>
        </div>
      </div>
    </div>
  );
}
