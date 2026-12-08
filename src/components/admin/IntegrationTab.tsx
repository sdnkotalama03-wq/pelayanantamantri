import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Code2,
  Copy,
  Database,
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  Unlink,
} from 'lucide-react';
import { buildAppsScriptCode } from '../../data/defaults';
import {
  fetchDatabase,
  getLocalDemoRecordCount,
  getStoredAppsScriptUrl,
  getStoredSpreadsheetUrl,
  normalizeSpreadsheetLink,
  pushLocalDemoToSpreadsheet,
  setStoredAppsScriptUrl,
  setStoredSpreadsheetUrl,
} from '../../services/database';
import type { ConnectionMode, DatabaseSnapshot, JenisLayanan } from '../../types';
import { ConnectionBadge } from '../ConnectionBadge';

interface IntegrationTabProps {
  connectionMode: ConnectionMode;
  spreadsheetUrl: string;
  jenisLayanan: JenisLayanan[];
  onConnectedSnapshot: (snapshot: DatabaseSnapshot) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function IntegrationTab({
  connectionMode,
  spreadsheetUrl,
  jenisLayanan,
  onConnectedSnapshot,
  onNotify,
}: IntegrationTabProps) {
  const [scriptUrl, setScriptUrl] = useState(getStoredAppsScriptUrl());
  const [sheetInput, setSheetInput] = useState(getStoredSpreadsheetUrl() || spreadsheetUrl || '');
  const [testing, setTesting] = useState(false);
  const [pushingLocal, setPushingLocal] = useState(false);
  const [testSummary, setTestSummary] = useState<{
    ok: boolean;
    message: string;
    counts?: { layanan: number; jenis: number; admins: number };
  } | null>(null);
  const [showScriptCode, setShowScriptCode] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const dynamicScriptCode = useMemo(() => buildAppsScriptCode(jenisLayanan), [jenisLayanan]);
  const normalizedSheetHref = normalizeSpreadsheetLink(sheetInput || spreadsheetUrl);
  const localRecordCount = getLocalDemoRecordCount();

  const handleSaveAndTest = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedScript = scriptUrl.trim();
    const trimmedSheet = sheetInput.trim();

    if (!trimmedScript) {
      setStoredAppsScriptUrl('');
      setStoredSpreadsheetUrl(trimmedSheet);
      const demoSnapshot = await fetchDatabase('');
      onConnectedSnapshot(demoSnapshot);
      setTestSummary({
        ok: true,
        message: 'URL Apps Script dikosongkan. Aplikasi berjalan pada Mode Demo Lokal.',
        counts: {
          layanan: demoSnapshot.dataLayanan.length,
          jenis: demoSnapshot.jenisLayanan.length,
          admins: demoSnapshot.admins.length,
        },
      });
      onNotify('info', 'Mode Demo Lokal Aktif', 'Data tersimpan secara lokal pada peramban ini.');
      return;
    }

    if (!trimmedScript.startsWith('https://script.google.com/')) {
      onNotify(
        'error',
        'Format URL Tidak Valid',
        'URL Web App Google Apps Script harus diawali dengan https://script.google.com/...'
      );
      return;
    }

    if (trimmedScript.endsWith('/dev')) {
      onNotify(
        'error',
        'Gunakan URL /exec',
        'URL berakhiran /dev hanya untuk uji pribadi. Salin URL Deployment Web App yang berakhiran /exec.'
      );
      return;
    }

    setTesting(true);
    setTestSummary(null);
    try {
      const snapshot = await fetchDatabase(trimmedScript);
      setStoredAppsScriptUrl(trimmedScript);
      if (trimmedSheet) {
        setStoredSpreadsheetUrl(trimmedSheet);
      } else if (snapshot.spreadsheetUrl) {
        setSheetInput(snapshot.spreadsheetUrl);
        setStoredSpreadsheetUrl(snapshot.spreadsheetUrl);
      }

      onConnectedSnapshot(snapshot);
      setTestSummary({
        ok: true,
        message:
          'Koneksi dua arah berhasil! Setiap penambahan layanan, perubahan status, dan pengaturan kini otomatis tersinkron ke Google Spreadsheet.',
        counts: {
          layanan: snapshot.dataLayanan.length,
          jenis: snapshot.jenisLayanan.length,
          admins: snapshot.admins.length,
        },
      });
      onNotify(
        'success',
        'Terhubung ke Google Spreadsheet',
        `Tersinkron ${snapshot.dataLayanan.length} data layanan dan ${snapshot.jenisLayanan.length} jenis layanan.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi Google Apps Script.';
      setTestSummary({ ok: false, message: msg });
      onNotify('error', 'Uji Koneksi Gagal', msg);
    } finally {
      setTesting(false);
    }
  };

  const handlePushLocalRecords = async () => {
    const activeUrl = (scriptUrl.trim() || getStoredAppsScriptUrl()).trim();
    if (!activeUrl) {
      onNotify('error', 'URL Apps Script Kosong', 'Hubungkan URL Web App terlebih dahulu.');
      return;
    }

    setPushingLocal(true);
    try {
      const pushed = await pushLocalDemoToSpreadsheet(activeUrl);
      const fresh = await fetchDatabase(activeUrl);
      onConnectedSnapshot(fresh);
      onNotify(
        'success',
        'Data Lokal Terkirim ke Spreadsheet',
        `${pushed} data layanan lokal telah ditambahkan ke sheet Data_Layanan.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Mengirim Data Lokal',
        err instanceof Error ? err.message : 'Silakan coba kembali.'
      );
    } finally {
      setPushingLocal(false);
    }
  };

  const handleDisconnect = async () => {
    setStoredAppsScriptUrl('');
    setScriptUrl('');
    const demoSnapshot = await fetchDatabase('');
    onConnectedSnapshot(demoSnapshot);
    setTestSummary({
      ok: true,
      message: 'Koneksi diputus. Aplikasi beralih ke Mode Demo Lokal.',
    });
    onNotify('info', 'Beralih ke Mode Demo Lokal', 'Koneksi Google Apps Script telah dihapus.');
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(dynamicScriptCode);
      setCopiedCode(true);
      onNotify(
        'success',
        'Kode Code.gs Berhasil Disalin',
        `Memuat ${jenisLayanan.length} jenis layanan aktif. Tempelkan pada editor Apps Script Spreadsheet Anda.`
      );
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      onNotify('error', 'Gagal Menyalin Kode', 'Silakan salin kode secara manual.');
    }
  };

  const handleCopyConnectedAppLink = async () => {
    const activeUrl = getStoredAppsScriptUrl();
    if (!activeUrl) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?api=${encodeURIComponent(activeUrl)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      onNotify(
        'success',
        'Link Aplikasi Terhubung Disalin',
        'Buka tautan ini di perangkat lain agar otomatis terhubung ke Spreadsheet tanpa input ulang.'
      );
      setTimeout(() => setCopiedShareLink(false), 2000);
    } catch {
      onNotify('error', 'Gagal Menyalin Link', 'Silakan salin secara manual.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Connection Configuration Form */}
        <form
          onSubmit={handleSaveAndTest}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Input URL Google Apps Script (Koneksi Dua Arah)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Masukkan URL Web App Google Apps Script agar seluruh data layanan, jenis layanan, tracing, dan pengaturan otomatis terhubung dua arah dengan Google Spreadsheet.
              </p>
            </div>
            <ConnectionBadge mode={connectionMode} variant="light" />
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="gas-url" className="block text-xs font-semibold text-slate-700">
                URL Web App Google Apps Script (<span className="font-mono">/exec</span>)
              </label>
              <input
                id="gas-url"
                type="url"
                value={scriptUrl}
                onChange={(e) => setScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Permintaan POST menggunakan header{' '}
                <span className="font-mono">text/plain;charset=utf-8</span> agar bebas blokir CORS, dan aplikasi menyegarkan data secara otomatis setiap 30 detik.
              </p>
            </div>

            <div>
              <label htmlFor="sheet-url" className="block text-xs font-semibold text-slate-700">
                Tautan atau ID Google Spreadsheet{' '}
                <span className="font-normal text-slate-400">(Opsional, otomatis terisi saat terhubung)</span>
              </label>
              <input
                id="sheet-url"
                type="text"
                value={sheetInput}
                onChange={(e) => setSheetInput(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/... atau ID Spreadsheet"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
              />
            </div>
          </div>

          {testSummary && (
            <div
              className={`rounded-xl border p-4 text-xs ${
                testSummary.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {testSummary.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                )}
                <div>
                  <p className="font-semibold">{testSummary.message}</p>
                  {testSummary.counts && (
                    <p className="mt-1 font-mono text-[11px] tabular-nums">
                      Data Layanan: {testSummary.counts.layanan} · Jenis Layanan:{' '}
                      {testSummary.counts.jenis} · Akun Admin: {testSummary.counts.admins}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={testing}
                className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {testing ? (
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                ) : (
                  <RefreshCw className="h-4 w-4 text-amber-300" />
                )}
                <span>{testing ? 'Menghubungkan...' : 'Simpan & Uji Koneksi'}</span>
              </button>

              {connectionMode === 'spreadsheet' && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  <span>Mode Demo</span>
                </button>
              )}
            </div>

            {normalizedSheetHref && (
              <a
                href={normalizedSheetHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0"
              >
                <span>Buka Google Spreadsheet</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {connectionMode === 'spreadsheet' && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyConnectedAppLink}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  {copiedShareLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5 text-navy-800" />
                  )}
                  <span>
                    {copiedShareLink ? 'Link Tersalin' : 'Salin Link Auto-Koneksi Perangkat Lain'}
                  </span>
                </button>

                {localRecordCount > 0 && (
                  <button
                    type="button"
                    disabled={pushingLocal}
                    onClick={handlePushLocalRecords}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {pushingLocal ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="h-3.5 w-3.5 text-amber-700" />
                    )}
                    <span>
                      {pushingLocal
                        ? 'Mengirim...'
                        : `Kirim ${localRecordCount} Data Lokal ke Sheet`}
                    </span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                QR Code Tamu otomatis menyertakan koneksi Spreadsheet ini.
              </p>
            </div>
          )}
        </form>

        {/* Short Sync Guide */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-5">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Langkah Sinkronisasi Dua Arah Spreadsheet
          </h3>
          <ol className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700">
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-navy-900 font-mono text-[11px] font-bold text-amber-300">
                1
              </span>
              <span>
                Buka Google Spreadsheet sekolah Anda, lalu klik menu{' '}
                <strong className="text-slate-900">Ekstensi &gt; Apps Script</strong>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-navy-900 font-mono text-[11px] font-bold text-amber-300">
                2
              </span>
              <span>
                Hapus isi bawaan pada file <span className="font-mono">Code.gs</span>, klik tombol{' '}
                <strong className="text-slate-900">Salin Kode Code.gs</strong> di bawah, tempelkan, lalu simpan. Kode sudah mencakup seluruh{' '}
                <strong>{jenisLayanan.length} jenis layanan</strong> Anda saat ini.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-navy-900 font-mono text-[11px] font-bold text-amber-300">
                3
              </span>
              <span>
                Klik <strong className="text-slate-900">Terapkan (Deploy) &gt; Deployment Baru &gt; Aplikasi Web</strong>. Pilih <em>Execute as</em>: <strong>Me</strong> dan <em>Who has access</em>: <strong>Anyone (Siapa saja)</strong>, lalu beri izin akses.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-navy-900 font-mono text-[11px] font-bold text-amber-300">
                4
              </span>
              <span>
                Salin URL Web App berakhiran <span className="font-mono">/exec</span> ke kolom di sebelah kiri lalu klik <strong className="text-slate-900">Simpan &amp; Uji Koneksi</strong>. Jika ada penambahan jenis layanan di kemudian hari, perubahan otomatis tersimpan langsung ke sheet <span className="font-mono">Jenis_Layanan</span>.
              </span>
            </li>
          </ol>
        </div>
      </div>

      {/* Always-Accessible Dynamic Apps Script Code Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-navy-800" />
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Kode Google Apps Script (Code.gs) — Siap Salin ke Spreadsheet
              </h3>
              <p className="text-xs text-slate-500">
                Otomatis menyertakan {jenisLayanan.length} jenis layanan aktif, penguncian antrean (<span className="font-mono">LockService</span>), serta sinkronisasi dua arah GET &amp; POST
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyScript}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
            >
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-amber-300" />
              )}
              <span>{copiedCode ? 'Kode Code.gs Tersalin' : 'Salin Kode Code.gs'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowScriptCode((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <span>{showScriptCode ? 'Sembunyikan' : 'Tampilkan Kode'}</span>
              {showScriptCode ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {showScriptCode && (
          <div className="border-t border-slate-200 bg-navy-950 p-4">
            <pre className="max-h-[420px] overflow-auto font-mono text-[11px] leading-relaxed text-slate-200">
              <code>{dynamicScriptCode}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
