import {
  DEFAULT_BACKGROUND_URL,
  DEFAULT_JENIS_LAYANAN,
  DEFAULT_LOGO_URL,
  DEFAULT_PENGATURAN,
} from '../data/defaults';
import type {
  AdminUser,
  ConnectionMode,
  DataLayanan,
  DatabaseSnapshot,
  ImportRecordInput,
  JenisLayanan,
  NewLayananPayload,
  PengaturanTampilan,
  ServiceStatus,
} from '../types';

export const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxKhEsiFFRqv6jys5Kh4IZy4dLwPhTpPZ91jv30vzbugLi1-In2ijYSwmEJnNePj9Kg/exec';

const ENV_APPS_SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
const ENV_SPREADSHEET_URL = (import.meta.env.VITE_SPREADSHEET_URL || '').trim();

let activeAppsScriptUrl = ENV_APPS_SCRIPT_URL || DEFAULT_APPS_SCRIPT_URL;
let activeSpreadsheetUrl = ENV_SPREADSHEET_URL;
let runtimeConfigPromise: Promise<void> | null = null;

function nowFormatted(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function generateTicketId(existingCount: number): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const seq = String(existingCount + 1).padStart(4, '0');
  return `TM-${ymd}-${seq}`;
}

function isValidAppsScriptExecUrl(url: string): boolean {
  return (
    /^https:\/\/script\.google\.com\//i.test(url) &&
    !url.endsWith('/dev')
  );
}

/**
 * Loads optional global public/config.json at startup so deployed builds can
 * override the Apps Script Web App URL or Spreadsheet link without rebuilding.
 */
export async function loadRuntimeConfig(): Promise<void> {
  if (runtimeConfigPromise) return runtimeConfigPromise;

  runtimeConfigPromise = (async () => {
    try {
      const base = import.meta.env.BASE_URL || './';
      const normalizedBase = base.endsWith('/') ? base : `${base}/`;
      const configUrl = `${normalizedBase}config.json?_t=${Date.now()}`;
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 6000);
      try {
        const res = await fetch(configUrl, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          appsScriptUrl?: string;
          spreadsheetUrl?: string;
        };
        const candidateScript = String(data?.appsScriptUrl || '').trim();
        if (candidateScript && isValidAppsScriptExecUrl(candidateScript)) {
          activeAppsScriptUrl = candidateScript;
        }
        const candidateSheet = String(data?.spreadsheetUrl || '').trim();
        if (candidateSheet) {
          activeSpreadsheetUrl = candidateSheet;
        }
      } finally {
        window.clearTimeout(timer);
      }
    } catch {
      // Fallback safely to DEFAULT_APPS_SCRIPT_URL
    }
  })();

  return runtimeConfigPromise;
}

export function syncAppsScriptUrlFromLocation(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramUrl = (params.get('api') || params.get('script') || '').trim();
    if (paramUrl && isValidAppsScriptExecUrl(paramUrl)) {
      activeAppsScriptUrl = paramUrl;
      return paramUrl;
    }
  } catch {
    // Ignore URL parsing issues
  }
  return getStoredAppsScriptUrl();
}

export function getStoredAppsScriptUrl(): string {
  return activeAppsScriptUrl || ENV_APPS_SCRIPT_URL || DEFAULT_APPS_SCRIPT_URL;
}

export function setStoredAppsScriptUrl(url: string): void {
  const trimmed = url.trim();
  activeAppsScriptUrl = trimmed || DEFAULT_APPS_SCRIPT_URL;
}

export function getStoredSpreadsheetUrl(): string {
  return activeSpreadsheetUrl;
}

export function setStoredSpreadsheetUrl(url: string): void {
  activeSpreadsheetUrl = url.trim();
}

export function normalizeSpreadsheetLink(input: string): string {
  const val = input.trim();
  if (!val) return '';
  if (val.startsWith('http://') || val.startsWith('https://')) {
    return val;
  }
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(val)}/edit`;
}

export function getConnectionMode(): ConnectionMode {
  return 'spreadsheet';
}

function normalizeStatus(raw: unknown): ServiceStatus {
  const s = String(raw || '').trim();
  if (s === 'Diproses') return 'Diproses';
  if (s === 'Selesai') return 'Selesai';
  return 'Menunggu';
}

function stripSheetQuote(val: unknown): string {
  return String(val ?? '').replace(/^'+/, '').trim();
}

function normalizeSnapshot(raw: Partial<DatabaseSnapshot>): DatabaseSnapshot {
  const p = raw.pengaturan || ({} as Partial<PengaturanTampilan>);
  const pengaturan: PengaturanTampilan = {
    judul: p.judul?.trim() || DEFAULT_PENGATURAN.judul,
    subjudul: p.subjudul?.trim() || DEFAULT_PENGATURAN.subjudul,
    logo_url: p.logo_url?.trim() || DEFAULT_LOGO_URL,
    background_url: p.background_url?.trim() || DEFAULT_BACKGROUND_URL,
    qr_guest_url: p.qr_guest_url?.trim() || '',
  };

  const jenisLayanan: JenisLayanan[] = Array.isArray(raw.jenisLayanan)
    ? raw.jenisLayanan
        .filter((j) => j && j.Nama_Layanan)
        .map((j, idx) => ({
          ID: String(j.ID || `LYN-${idx + 1}`),
          Nama_Layanan: String(j.Nama_Layanan),
          Status: String(j.Status || 'Aktif'),
        }))
    : [...DEFAULT_JENIS_LAYANAN];

  const dataLayanan: DataLayanan[] = Array.isArray(raw.dataLayanan)
    ? raw.dataLayanan.map((d, idx) => ({
        ID_Tiket: stripSheetQuote(d.ID_Tiket) || `TM-${idx + 1}`,
        Waktu: stripSheetQuote(d.Waktu),
        Nama_Lengkap: String(d.Nama_Lengkap || ''),
        Alamat: String(d.Alamat || ''),
        No_HP: stripSheetQuote(d.No_HP) || '-',
        Jenis_Layanan: String(d.Jenis_Layanan || 'Layanan Lainnya'),
        Tujuan: String(d.Tujuan || ''),
        Status: normalizeStatus(d.Status),
      }))
    : [];

  const admins: AdminUser[] = Array.isArray(raw.admins)
    ? raw.admins.map((a) => ({
        User_ID: String(a.User_ID || ''),
        Nama_Lengkap: String(a.Nama_Lengkap || ''),
        Jabatan: String(a.Jabatan || ''),
      }))
    : [];

  return {
    status: raw.status || 'success',
    spreadsheetUrl: raw.spreadsheetUrl || getStoredSpreadsheetUrl(),
    pengaturan,
    jenisLayanan,
    dataLayanan,
    admins,
  };
}

/**
 * Online fetch() helper tailored for Google Apps Script Web Apps:
 * - Uses credentials: 'omit' to prevent multi-Google-account Chrome redirects to HTML login pages
 * - Enforces a clean timeout via AbortController so cold starts do not hang
 */
async function fetchAppsScriptWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 25000
): Promise<Response> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'Perangkat sedang offline. Periksa koneksi internet Anda lalu coba kembali.'
    );
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'Waktu tunggu ke server Google Spreadsheet habis (timeout). Silakan coba beberapa saat lagi.'
      );
    }
    throw new Error(
      'Tidak dapat menjangkau server Google Apps Script. Pastikan koneksi internet aktif, URL berakhiran /exec, dan izin Web App disetel ke "Anyone" (Siapa saja).'
    );
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Mandatory CORS-safe POST helper for Google Apps Script Web Apps.
 * Uses 'Content-Type': 'text/plain;charset=utf-8' to avoid CORS preflight blockage.
 */
async function postToAppsScript<T = Record<string, unknown>>(
  url: string,
  payload: Record<string, unknown>
): Promise<T> {
  const targetUrl = url.trim() || getStoredAppsScriptUrl();
  if (targetUrl.endsWith('/dev')) {
    throw new Error(
      'URL Apps Script berakhiran /dev tidak dapat diakses publik. Gunakan URL deployment resmi yang berakhiran /exec.'
    );
  }

  const response = await fetchAppsScriptWithTimeout(targetUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Server Apps Script mengembalikan status HTTP ${response.status}.`);
  }

  const text = await response.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      'Respons dari Google Apps Script bukan JSON yang valid. Pastikan fungsi inisialisasiDatabase sudah dijalankan sekali, Web App di-deploy dengan Execute as: Me dan Who has access: Anyone (Siapa saja), serta URL berakhiran /exec.'
    );
  }

  if (parsed.status === 'error') {
    throw new Error(String(parsed.message || 'Terjadi kesalahan pada Google Apps Script.'));
  }

  return parsed as T;
}

/**
 * Reads the complete database snapshot online from Google Apps Script via HTTP GET.
 */
export async function fetchDatabase(overrideUrl?: string): Promise<DatabaseSnapshot> {
  const url = (overrideUrl?.trim() || getStoredAppsScriptUrl()).trim();

  if (url.endsWith('/dev')) {
    throw new Error(
      'URL berakhiran /dev adalah tautan uji coba pribadi. Salin URL Web App hasil Deploy yang berakhiran /exec.'
    );
  }

  const sep = url.includes('?') ? '&' : '?';
  const response = await fetchAppsScriptWithTimeout(`${url}${sep}_t=${Date.now()}`, {
    method: 'GET',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Gagal menghubungi Google Apps Script (HTTP ${response.status}).`);
  }

  const text = await response.text();
  let parsed: Partial<DatabaseSnapshot> & { message?: string };
  try {
    parsed = JSON.parse(text) as Partial<DatabaseSnapshot> & { message?: string };
  } catch {
    throw new Error(
      'Format data tidak valid. Pastikan URL berakhiran /exec, inisialisasiDatabase telah dijalankan, dan izin deployment diatur ke "Anyone" (Siapa saja).'
    );
  }

  if (parsed.status === 'error') {
    throw new Error(parsed.message || 'Gagal memuat data dari Google Spreadsheet.');
  }

  if (parsed.spreadsheetUrl && !getStoredSpreadsheetUrl()) {
    setStoredSpreadsheetUrl(parsed.spreadsheetUrl);
  }

  return normalizeSnapshot(parsed);
}

export async function loginAdmin(userId: string, password: string): Promise<AdminUser> {
  const url = getStoredAppsScriptUrl();

  const res = await postToAppsScript<{
    status: string;
    admin?: AdminUser;
    user?: AdminUser;
    data?: AdminUser;
    User_ID?: string;
    Nama_Lengkap?: string;
    Jabatan?: string;
  }>(url, {
    action: 'login',
    userId: userId.trim(),
    password,
  });

  const found = res.admin || res.user || res.data;
  if (found && found.User_ID) {
    return found;
  }
  return {
    User_ID: res.User_ID || userId.trim(),
    Nama_Lengkap: res.Nama_Lengkap || userId.trim(),
    Jabatan: res.Jabatan || 'Admin Sekolah',
  };
}

export async function submitGuestLayanan(payload: NewLayananPayload): Promise<DataLayanan> {
  const url = getStoredAppsScriptUrl();

  const requestBody = {
    action: 'tambah_layanan',
    nama: payload.nama.trim(),
    alamat: payload.alamat.trim(),
    noHp: payload.noHp.trim() || '-',
    jenisLayanan: payload.jenisLayanan,
    tujuan: payload.tujuan.trim(),
  };

  type SubmitRes = {
    status: string;
    data?: Partial<DataLayanan>;
    idTiket?: string;
    ID_Tiket?: string;
    waktu?: string;
    Waktu?: string;
  };

  // Automatic 1x retry with backoff handles Google Apps Script cold starts;
  // Code.gs deduplicates matching requests within 90 seconds so no duplicate tickets occur.
  let res: SubmitRes;
  try {
    res = await postToAppsScript<SubmitRes>(url, requestBody);
  } catch (firstErr) {
    const msg = firstErr instanceof Error ? firstErr.message : '';
    const isTransient = /timeout|menjangkau|HTTP 5\d\d|HTTP 429|sibuk/i.test(msg);
    if (!isTransient || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      throw firstErr;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 1200));
    res = await postToAppsScript<SubmitRes>(url, requestBody);
  }

  const d = res.data || {};
  return {
    ID_Tiket:
      stripSheetQuote(d.ID_Tiket || res.ID_Tiket || res.idTiket) ||
      generateTicketId(Date.now() % 9000),
    Waktu: stripSheetQuote(d.Waktu || res.Waktu || res.waktu) || nowFormatted(),
    Nama_Lengkap: d.Nama_Lengkap || payload.nama.trim(),
    Alamat: d.Alamat || payload.alamat.trim(),
    No_HP: stripSheetQuote(d.No_HP) || payload.noHp.trim() || '-',
    Jenis_Layanan: d.Jenis_Layanan || payload.jenisLayanan,
    Tujuan: d.Tujuan || payload.tujuan.trim(),
    Status: normalizeStatus(d.Status || 'Menunggu'),
  };
}

export async function updateStatusLayanan(idTiket: string, statusBaru: ServiceStatus): Promise<void> {
  const url = getStoredAppsScriptUrl();
  await postToAppsScript(url, {
    action: 'update_status_layanan',
    idTiket,
    statusBaru,
  });
}

export async function addJenisLayanan(namaLayanan: string): Promise<JenisLayanan> {
  const trimmed = namaLayanan.trim();
  if (!trimmed) throw new Error('Nama jenis layanan tidak boleh kosong.');
  const url = getStoredAppsScriptUrl();

  const res = await postToAppsScript<{ data?: JenisLayanan }>(url, {
    action: 'tambah_jenis_layanan',
    namaLayanan: trimmed,
  });

  return (
    res.data || {
      ID: `LYN-${String(Date.now()).slice(-4)}`,
      Nama_Layanan: trimmed,
      Status: 'Aktif',
    }
  );
}

export async function deleteJenisLayanan(id: string): Promise<void> {
  const url = getStoredAppsScriptUrl();
  await postToAppsScript(url, {
    action: 'hapus_jenis_layanan',
    id,
  });
}

export async function addAdminAccount(payload: {
  userId: string;
  password: string;
  namaLengkap: string;
  jabatan: string;
}): Promise<void> {
  const userId = payload.userId.trim();
  const password = payload.password;
  const namaLengkap = payload.namaLengkap.trim();
  const jabatan = payload.jabatan.trim();

  if (!userId || !password || !namaLengkap || !jabatan) {
    throw new Error('Seluruh kolom akun admin wajib diisi.');
  }

  const url = getStoredAppsScriptUrl();
  await postToAppsScript(url, {
    action: 'tambah_admin',
    userId,
    password,
    namaLengkap,
    jabatan,
  });
}

export async function deleteAdminAccount(userId: string): Promise<void> {
  const url = getStoredAppsScriptUrl();
  await postToAppsScript(url, {
    action: 'hapus_admin',
    userId,
  });
}

export async function updateTampilan(pengaturan: PengaturanTampilan): Promise<void> {
  const clean: PengaturanTampilan = {
    judul: pengaturan.judul.trim() || DEFAULT_PENGATURAN.judul,
    subjudul: pengaturan.subjudul.trim() || DEFAULT_PENGATURAN.subjudul,
    logo_url: pengaturan.logo_url.trim() || DEFAULT_LOGO_URL,
    background_url: pengaturan.background_url.trim() || DEFAULT_BACKGROUND_URL,
    qr_guest_url: pengaturan.qr_guest_url?.trim() || '',
  };

  const url = getStoredAppsScriptUrl();
  await postToAppsScript(url, {
    action: 'update_tampilan',
    pengaturan: clean,
  });
}

export async function importLayananRecords(records: ImportRecordInput[]): Promise<number> {
  if (!records.length) throw new Error('Tidak ada data untuk diimpor.');
  const url = getStoredAppsScriptUrl();

  const res = await postToAppsScript<{ imported?: number }>(url, {
    action: 'impor_data',
    records,
  });

  return typeof res.imported === 'number' ? res.imported : records.length;
}

export interface SpreadsheetVerificationResult {
  connected: boolean;
  readOk: boolean;
  writeOk: boolean;
  serverTime: string;
  spreadsheetUrl: string;
  snapshot: DatabaseSnapshot;
  counts: {
    dataLayanan: number;
    jenisLayanan: number;
    admins: number;
  };
}

export interface FullSyncResult {
  addedLayanan: number;
  addedJenis: number;
  snapshot: DatabaseSnapshot;
  serverTime: string;
}

/**
 * Verifies real-time two-way connectivity (GET read + POST ping write channel)
 * against the active Google Apps Script Web App.
 */
export async function verifySpreadsheetFlow(): Promise<SpreadsheetVerificationResult> {
  const url = getStoredAppsScriptUrl();
  const snapshot = await fetchDatabase(url);
  let writeOk = true;
  let serverTime = nowFormatted();

  try {
    const pingRes = await postToAppsScript<{ serverTime?: string }>(url, {
      action: 'ping',
    });
    if (pingRes.serverTime) {
      serverTime = pingRes.serverTime;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (!msg.toLowerCase().includes('aksi tidak dikenali')) {
      writeOk = false;
    }
  }

  return {
    connected: true,
    readOk: true,
    writeOk,
    serverTime,
    spreadsheetUrl: snapshot.spreadsheetUrl || getStoredSpreadsheetUrl(),
    snapshot,
    counts: {
      dataLayanan: snapshot.dataLayanan.length,
      jenisLayanan: snapshot.jenisLayanan.length,
      admins: snapshot.admins.length,
    },
  };
}

/**
 * Synchronizes current in-memory data with Google Spreadsheet via POST and
 * pulls back the authoritative live snapshot via GET.
 */
export async function syncAllDataToSpreadsheet(
  currentSnapshot: DatabaseSnapshot
): Promise<FullSyncResult> {
  const url = getStoredAppsScriptUrl();

  const seenTickets = new Set<string>();
  const combinedLayanan: DataLayanan[] = [];
  for (const item of currentSnapshot.dataLayanan) {
    const key = item.ID_Tiket.trim();
    if (key && !seenTickets.has(key)) {
      seenTickets.add(key);
      combinedLayanan.push(item);
    }
  }

  const seenJenis = new Set<string>();
  const combinedJenis: JenisLayanan[] = [];
  for (const j of currentSnapshot.jenisLayanan) {
    const key = j.Nama_Layanan.trim().toLowerCase();
    if (key && !seenJenis.has(key)) {
      seenJenis.add(key);
      combinedJenis.push(j);
    }
  }

  let addedLayanan = 0;
  let addedJenis = 0;
  let serverTime = nowFormatted();

  try {
    const res = await postToAppsScript<{
      addedLayanan?: number;
      addedJenis?: number;
      serverTime?: string;
    }>(url, {
      action: 'sinkron_penuh',
      dataLayanan: combinedLayanan,
      jenisLayanan: combinedJenis,
      pengaturan: currentSnapshot.pengaturan,
    });
    addedLayanan = typeof res.addedLayanan === 'number' ? res.addedLayanan : 0;
    addedJenis = typeof res.addedJenis === 'number' ? res.addedJenis : 0;
    if (res.serverTime) serverTime = res.serverTime;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (!msg.toLowerCase().includes('aksi tidak dikenali')) {
      throw err;
    }

    const remoteBefore = await fetchDatabase(url);
    const remoteTickets = new Set(remoteBefore.dataLayanan.map((r) => r.ID_Tiket.trim()));
    const missingLayanan = combinedLayanan.filter((r) => !remoteTickets.has(r.ID_Tiket.trim()));

    if (missingLayanan.length > 0) {
      addedLayanan = await importLayananRecords(
        missingLayanan.map((r) => ({
          Waktu: r.Waktu,
          Nama_Lengkap: r.Nama_Lengkap,
          Alamat: r.Alamat,
          No_HP: r.No_HP,
          Jenis_Layanan: r.Jenis_Layanan,
          Tujuan: r.Tujuan,
          Status: r.Status,
        }))
      );
    }

    const remoteJenisNames = new Set(
      remoteBefore.jenisLayanan.map((j) => j.Nama_Layanan.trim().toLowerCase())
    );
    const missingJenis = combinedJenis.filter(
      (j) => !remoteJenisNames.has(j.Nama_Layanan.trim().toLowerCase())
    );
    for (const j of missingJenis) {
      await addJenisLayanan(j.Nama_Layanan);
      addedJenis++;
    }

    await updateTampilan(currentSnapshot.pengaturan);
  }

  const freshSnapshot = await fetchDatabase(url);
  return {
    addedLayanan,
    addedJenis,
    snapshot: freshSnapshot,
    serverTime,
  };
}
