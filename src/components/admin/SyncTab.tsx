import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  Cloud,
  Database,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  getStoredSpreadsheetUrl,
  normalizeSpreadsheetLink,
  syncAllDataToSpreadsheet,
  verifySpreadsheetFlow,
  type SpreadsheetVerificationResult,
} from '../../services/database';
import type { ConnectionMode, DatabaseSnapshot } from '../../types';
import { ConnectionBadge } from '../ConnectionBadge';

interface SyncLogItem {
  id: string;
  time: string;
  direction: 'Tarik' | 'Kirim' | 'Verifikasi';
  status: 'ok' | 'error';
  message: string;
}

interface SyncTabProps {
  snapshot: DatabaseSnapshot;
  connectionMode: ConnectionMode;
  lastSyncedAt: string | null;
  realtimeEnabled: boolean;
  onToggleRealtime: (enabled: boolean) => void;
  onSyncedSnapshot: (next: DatabaseSnapshot) => void;
  onOpenIntegration: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

function nowTimeStr(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function SyncTab({
  snapshot,
  connectionMode,
  lastSyncedAt,
  realtimeEnabled,
  onToggleRealtime,
  onSyncedSnapshot,
  onOpenIntegration,
  onNotify,
}: SyncTabProps) {
  const [busyAction, setBusyAction] = useState<'pull' | 'push' | 'verify' | null>(null);
  const [verification, setVerification] = useState<SpreadsheetVerificationResult | null>(null);
  const [logs, setLogs] = useState<SyncLogItem[]>([]);

  const isConnected = connectionMode === 'spreadsheet';
  const sheetHref = normalizeSpreadsheetLink(
    snapshot.spreadsheetUrl || getStoredSpreadsheetUrl()
  );

  const appendLog = (
    direction: SyncLogItem['direction'],
    status: SyncLogItem['status'],
    message: string
  ) => {
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: nowTimeStr(),
        direction,
        status,
        message,
      },
      ...prev.slice(0, 14),
    ]);
  };

  const handlePullFromSpreadsheet = async () => {
    setBusyAction('pull');
    try {
      const result = await verifySpreadsheetFlow();
      setVerification(result);
      onSyncedSnapshot(result.snapshot);
      const msg = `Berhasil menarik data terbaru: ${result.counts.dataLayanan} layanan, ${result.counts.jenisLayanan} jenis layanan, ${result.counts.admins} admin.`;
      appendLog('Tarik', 'ok', msg);
      onNotify('success', 'Data Spreadsheet Diperbarui', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menarik data dari Spreadsheet.';
      appendLog('Tarik', 'error', msg);
      onNotify('error', 'Sinkron Masuk Gagal', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handlePushAllToSpreadsheet = async () => {
    setBusyAction('push');
    try {
      const res = await syncAllDataToSpreadsheet(snapshot);
      onSyncedSnapshot(res.snapshot);
      const verifyAfter = await verifySpreadsheetFlow();
      setVerification(verifyAfter);

      const summary =
        res.addedLayanan > 0 || res.addedJenis > 0
          ? `Teralirkan ${res.addedLayanan} data layanan baru & ${res.addedJenis} jenis layanan baru. Total terverifikasi di Spreadsheet: ${verifyAfter.counts.dataLayanan} layanan.`
          : `Seluruh data aplikasi sudah sinkron 100% dengan Google Spreadsheet (${verifyAfter.counts.dataLayanan} layanan & ${verifyAfter.counts.jenisLayanan} jenis layanan).`;

      appendLog('Kirim', 'ok', summary);
      onNotify('success', 'Sinkronisasi ke Spreadsheet Berhasil', summary);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengalirkan data ke Spreadsheet.';
      appendLog('Kirim', 'error', msg);
      onNotify('error', 'Sinkron Keluar Gagal', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyFlow = async () => {
    setBusyAction('verify');
    try {
      const result = await verifySpreadsheetFlow();
      setVerification(result);
      onSyncedSnapshot(result.snapshot);
      const msg = `Aliran dua arah terverifikasi (Baca: OK, Tulis: ${result.writeOk ? 'OK' : 'Perlu Perbarui Code.gs'}) · Waktu server: ${result.serverTime}.`;
      appendLog('Verifikasi', 'ok', msg);
      onNotify('success', 'Aliran Spreadsheet Terverifikasi', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verifikasi aliran Spreadsheet gagal.';
      appendLog('Verifikasi', 'error', msg);
      onNotify('error', 'Verifikasi Gagal', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const verifiedCounts = verification?.counts || {
    dataLayanan: snapshot.dataLayanan.length,
    jenisLayanan: snapshot.jenisLayanan.length,
    admins: snapshot.admins.length,
  };

  return (
    <div className="space-y-6">
      {/* Connection Overview & Realtime Switch */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-base font-bold text-slate-900">
                Pusat Sinkronisasi Realtime Google Spreadsheet
              </h2>
              <ConnectionBadge mode={connectionMode} variant="light" />
            </div>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600">
              Gunakan menu ini untuk memastikan seluruh data layanan tamu, jenis layanan, dan pengaturan tampilan telah mengalir secara online dan real-time antara aplikasi dengan Google Spreadsheet.
            </p>
            <p className="mt-2 font-mono text-xs text-slate-500 tabular-nums">
              Sinkronisasi terakhir: {lastSyncedAt || 'Belum tersinkronisasi'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isConnected && (
              <button
                type="button"
                onClick={() => onToggleRealtime(!realtimeEnabled)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  realtimeEnabled
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${realtimeEnabled ? 'text-emerald-600' : 'text-slate-500'}`} />
                <span>
                  {realtimeEnabled ? 'Sinkron Otomatis 10 Detik: Aktif' : 'Sinkron Otomatis: Nonaktif'}
                </span>
              </button>
            )}

            {sheetHref && (
              <a
                href={sheetHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
              >
                <span>Buka Google Spreadsheet</span>
                <ExternalLink className="h-3.5 w-3.5 text-amber-300" />
              </a>
            )}
          </div>
        </div>

        {!isConnected && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-2.5 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">URL Google Apps Script Belum Terhubung</p>
                <p className="mt-0.5 leading-relaxed text-amber-900">
                  Aplikasi saat ini masih menyimpan data secara lokal (Mode Demo). Tempelkan URL Web App Google Apps Script (<span className="font-mono">/exec</span>) agar sinkronisasi online dan real-time berjalan otomatis.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenIntegration}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
            >
              <Database className="h-4 w-4 text-amber-300" />
              <span>Hubungkan Apps Script</span>
            </button>
          </div>
        )}
      </div>

      {/* 3 Core Sync Action Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Action 1: Push & Sync Out */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-amber-300">
              <ArrowUpFromLine className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-sm font-bold text-slate-900">
              Alirkan Data ke Spreadsheet
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Kirim seluruh data layanan, jenis layanan baru, dan pengaturan tampilan dari aplikasi ke Google Spreadsheet secara otomatis tanpa menggandakan data yang sudah ada.
            </p>
          </div>
          <button
            type="button"
            disabled={!isConnected || busyAction !== null}
            onClick={() => {
              void handlePushAllToSpreadsheet();
            }}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyAction === 'push' ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
            ) : (
              <ArrowUpFromLine className="h-4 w-4 text-amber-300" />
            )}
            <span>{busyAction === 'push' ? 'Mengalirkan Data...' : 'Sinkronkan ke Spreadsheet'}</span>
          </button>
        </div>

        {/* Action 2: Pull & Refresh In */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
              <ArrowDownToLine className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-sm font-bold text-slate-900">
              Tarik Data Terbaru Spreadsheet
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Muat ulang langsung seluruh perubahan terbaru yang diinput dari Google Spreadsheet atau perangkat tamu lainnya ke dalam aplikasi saat ini.
            </p>
          </div>
          <button
            type="button"
            disabled={!isConnected || busyAction !== null}
            onClick={() => {
              void handlePullFromSpreadsheet();
            }}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyAction === 'pull' ? (
              <Loader2 className="h-4 w-4 animate-spin text-navy-800" />
            ) : (
              <ArrowDownToLine className="h-4 w-4 text-navy-800" />
            )}
            <span>{busyAction === 'pull' ? 'Menarik Data...' : 'Tarik dari Spreadsheet'}</span>
          </button>
        </div>

        {/* Action 3: Verify Two-Way Flow */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-sm font-bold text-slate-900">
              Verifikasi Aliran 4 Sheet
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Uji langsung jalur baca (GET) dan jalur tulis (POST) ke seluruh 4 lembar kerja Google Spreadsheet untuk memastikan koneksi dua arah sehat.
            </p>
          </div>
          <button
            type="button"
            disabled={!isConnected || busyAction !== null}
            onClick={() => {
              void handleVerifyFlow();
            }}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyAction === 'verify' ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
            )}
            <span>{busyAction === 'verify' ? 'Memverifikasi...' : 'Uji & Verifikasi Sekarang'}</span>
          </button>
        </div>
      </div>

      {/* Per-Sheet Verification Status Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-navy-800" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              Status Pemetaan Lembar Kerja (Sheet) Google Spreadsheet
            </h3>
          </div>
          {verification && (
            <span className="font-mono text-xs text-emerald-700 tabular-nums">
              Terverifikasi · Server {verification.serverTime}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold">Nama Sheet</th>
                <th className="px-5 py-3 font-semibold">Fungsi Data</th>
                <th className="px-5 py-3 text-right font-semibold">Jumlah Baris Aktif</th>
                <th className="px-5 py-3 font-semibold">Status Aliran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              <tr>
                <td className="px-5 py-3.5 font-mono font-semibold text-navy-900">Data_Layanan</td>
                <td className="px-5 py-3.5 text-slate-600">
                  Seluruh permohonan layanan tamu, nomor tiket, status, dan tracing laporan
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums">
                  {verifiedCounts.dataLayanan}
                </td>
                <td className="px-5 py-3.5 font-semibold text-emerald-700">
                  {isConnected ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Dua Arah Realtime</span>
                    </span>
                  ) : (
                    <span className="text-amber-700">Penyimpanan Lokal</span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-mono font-semibold text-navy-900">Jenis_Layanan</td>
                <td className="px-5 py-3.5 text-slate-600">
                  Daftar pilihan keperluan dinamis pada formulir Portal Tamu
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums">
                  {verifiedCounts.jenisLayanan}
                </td>
                <td className="px-5 py-3.5 font-semibold text-emerald-700">
                  {isConnected ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Dua Arah Realtime</span>
                    </span>
                  ) : (
                    <span className="text-amber-700">Penyimpanan Lokal</span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-mono font-semibold text-navy-900">Data_Admin</td>
                <td className="px-5 py-3.5 text-slate-600">
                  Daftar petugas sekolah berwenang (kredensial dilindungi)
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums">
                  {verifiedCounts.admins}
                </td>
                <td className="px-5 py-3.5 font-semibold text-emerald-700">
                  {isConnected ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Dua Arah Realtime</span>
                    </span>
                  ) : (
                    <span className="text-amber-700">Penyimpanan Lokal</span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-mono font-semibold text-navy-900">
                  Pengaturan_Tampilan
                </td>
                <td className="px-5 py-3.5 text-slate-600">
                  Judul, subjudul, logo sekolah, latar belakang, dan URL kustom QR Code Tamu
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums">5</td>
                <td className="px-5 py-3.5 font-semibold text-emerald-700">
                  {isConnected ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Dua Arah Realtime</span>
                    </span>
                  ) : (
                    <span className="text-amber-700">Penyimpanan Lokal</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Real Session Sync Log */}
      {logs.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Riwayat Aktivitas Sinkronisasi Sesi Ini
            </h3>
          </div>
          <ul className="divide-y divide-slate-100 text-xs">
            {logs.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 font-semibold ${
                      entry.status === 'ok' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    [{entry.direction}]
                  </span>
                  <span className="leading-relaxed text-slate-700">{entry.message}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                  {entry.time}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
