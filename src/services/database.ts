import {
  DEFAULT_BACKGROUND_URL,
  DEFAULT_DEMO_ADMINS,
  DEFAULT_JENIS_LAYANAN,
  DEFAULT_LOGO_URL,
  DEFAULT_PENGATURAN,
  buildInitialDemoLayanan,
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
  StoredDemoAdmin,
} from '../types';

const STORAGE_APPS_SCRIPT_URL = 'tamantri_apps_script_url';
const STORAGE_SPREADSHEET_URL = 'tamantri_spreadsheet_url';
const STORAGE_DEMO_DB = 'tamantri_demo_db_v1';

interface DemoDbShape {
  pengaturan: PengaturanTampilan;
  jenisLayanan: JenisLayanan[];
  dataLayanan: DataLayanan[];
  admins: StoredDemoAdmin[];
}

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

const ENV_APPS_SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
const ENV_SPREADSHEET_URL = (import.meta.env.VITE_SPREADSHEET_URL || '').trim();

let runtimeAppsScriptUrl = '';
let runtimeSpreadsheetUrl = '';
let runtimeConfigPromise: Promise<void> | null = null;

/**
 * Loads optional global /config.json bundled in public/config.json so that
 * any computer or smartphone opening a GitHub Pages deployment automatically
 * connects to the school's Google Spreadsheet without local setup.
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
        if (
          candidateScript &&
          /^https:\/\/script\.google\.com\//i.test(candidateScript) &&
          !candidateScript.endsWith('/dev')
        ) {
          runtimeAppsScriptUrl = candidateScript;
        }
        const candidateSheet = String(data?.spreadsheetUrl || '').trim();
        if (candidateSheet) {
          runtimeSpreadsheetUrl = candidateSheet;
        }
      } finally {
        window.clearTimeout(timer);
      }
    } catch {
      // Optional config.json may not exist or be empty; continue cleanly
    }
  })();

  return runtimeConfigPromise;
}

export function syncAppsScriptUrlFromLocation(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramUrl = (params.get('api') || params.get('script') || '').trim();
    if (
      paramUrl &&
      /^https:\/\/script\.google\.com\//i.test(paramUrl) &&
      !paramUrl.endsWith('/dev')
    ) {
      localStorage.setItem(STORAGE_APPS_SCRIPT_URL, paramUrl);
      return paramUrl;
    }
  } catch {
    // Ignore URL / storage errors
  }
  return getStoredAppsScriptUrl();
}

export function getStoredAppsScriptUrl(): string {
  try {
    const stored = (localStorage.getItem(STORAGE_APPS_SCRIPT_URL) || '').trim();
    if (stored) return stored;
  } catch {
    // Ignore storage errors
  }
  if (runtimeAppsScriptUrl) return runtimeAppsScriptUrl;
  return ENV_APPS_SCRIPT_URL;
}

export function setStoredAppsScriptUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_APPS_SCRIPT_URL, trimmed);
    } else {
      localStorage.removeItem(STORAGE_APPS_SCRIPT_URL);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoredSpreadsheetUrl(): string {
  try {
    const stored = (localStorage.getItem(STORAGE_SPREADSHEET_URL) || '').trim();
    if (stored) return stored;
  } catch {
    // Ignore storage errors
  }
  if (runtimeSpreadsheetUrl) return runtimeSpreadsheetUrl;
  return ENV_SPREADSHEET_URL;
}

export function setStoredSpreadsheetUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_SPREADSHEET_URL, trimmed);
    } else {
      localStorage.removeItem(STORAGE_SPREADSHEET_URL);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeSpreadsheetLink(input: string): string {
  const val = input.trim();
  if (!val) return '';
  if (val.startsWith('http://') || val.startsWith('https://')) {
    return val;
  }
  // Treat plain Google Sheet ID as direct docs.google.com link
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(val)}/edit`;
}

export function getConnectionMode(): ConnectionMode {
  return getStoredAppsScriptUrl() ? 'spreadsheet' : 'demo';
}

function readDemoDb(): DemoDbShape {
  try {
    const raw = localStorage.getItem(STORAGE_DEMO_DB);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoDbShape>;
      return {
        pengaturan: {
          judul: parsed.pengaturan?.judul || DEFAULT_PENGATURAN.judul,
          subjudul: parsed.pengaturan?.subjudul || DEFAULT_PENGATURAN.subjudul,
          logo_url: parsed.pengaturan?.logo_url || DEFAULT_LOGO_URL,
          background_url: parsed.pengaturan?.background_url || DEFAULT_BACKGROUND_URL,
          qr_guest_url: parsed.pengaturan?.qr_guest_url || '',
        },
        jenisLayanan:
          Array.isArray(parsed.jenisLayanan) && parsed.jenisLayanan.length > 0
            ? parsed.jenisLayanan
            : DEFAULT_JENIS_LAYANAN,
        dataLayanan: Array.isArray(parsed.dataLayanan) ? parsed.dataLayanan : buildInitialDemoLayanan(),
        admins:
          Array.isArray(parsed.admins) && parsed.admins.length > 0 ? parsed.admins : DEFAULT_DEMO_ADMINS,
      };
    }
  } catch {
    // Reset corrupted state
  }

  const seeded: DemoDbShape = {
    pengaturan: { ...DEFAULT_PENGATURAN },
    jenisLayanan: [...DEFAULT_JENIS_LAYANAN],
    dataLayanan: buildInitialDemoLayanan(),
    admins: [...DEFAULT_DEMO_ADMINS],
  };
  writeDemoDb(seeded);
  return seeded;
}

function writeDemoDb(db: DemoDbShape): void {
  try {
    localStorage.setItem(STORAGE_DEMO_DB, JSON.stringify(db));
  } catch {
    // Ignore storage errors
  }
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
 * Fetch wrapper tailored for Google Apps Script Web Apps:
 * - Always uses credentials: 'omit' to prevent multi-Google-account Chrome redirects to HTML login pages
 * - Enforces a clean timeout via AbortController so cold starts don't hang forever
 * - Produces clear Indonesian guidance for offline/network/CORS failures
 */
async function fetchAppsScriptWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 25000
): Promise<Response> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'Perangkat sedang offline. Periksa koneksi internet Anda lalu coba kirim kembali.'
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
  if (url.endsWith('/dev')) {
    throw new Error(
      'URL Apps Script berakhiran /dev tidak dapat diakses publik. Gunakan URL deployment resmi yang berakhiran /exec.'
    );
  }

  const response = await fetchAppsScriptWithTimeout(url, {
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

export async function fetchDatabase(overrideUrl?: string): Promise<DatabaseSnapshot> {
  const url = (overrideUrl !== undefined ? overrideUrl : getStoredAppsScriptUrl()).trim();

  if (!url) {
    const db = readDemoDb();
    return normalizeSnapshot({
      status: 'success',
      spreadsheetUrl: getStoredSpreadsheetUrl(),
      pengaturan: db.pengaturan,
      jenisLayanan: db.jenisLayanan,
      dataLayanan: db.dataLayanan,
      admins: db.admins.map(({ User_ID, Nama_Lengkap, Jabatan }) => ({
        User_ID,
        Nama_Lengkap,
        Jabatan,
      })),
    });
  }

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

export function getLocalDemoRecordCount(): number {
  try {
    const raw = localStorage.getItem(STORAGE_DEMO_DB);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Partial<DemoDbShape>;
    return Array.isArray(parsed.dataLayanan) ? parsed.dataLayanan.length : 0;
  } catch {
    return 0;
  }
}

export async function pushLocalDemoToSpreadsheet(targetUrl?: string): Promise<number> {
  const url = (targetUrl || getStoredAppsScriptUrl()).trim();
  if (!url) throw new Error('URL Google Apps Script belum diisi.');

  const demoDb = readDemoDb();
  if (demoDb.dataLayanan.length === 0) {
    throw new Error('Tidak ada data lokal untuk dikirim ke Spreadsheet.');
  }

  const records: ImportRecordInput[] = demoDb.dataLayanan.map((r) => ({
    Waktu: r.Waktu,
    Nama_Lengkap: r.Nama_Lengkap,
    Alamat: r.Alamat,
    No_HP: r.No_HP,
    Jenis_Layanan: r.Jenis_Layanan,
    Tujuan: r.Tujuan,
    Status: r.Status,
  }));

  const res = await postToAppsScript<{ imported?: number }>(url, {
    action: 'impor_data',
    records,
  });

  return typeof res.imported === 'number' ? res.imported : records.length;
}

export async function loginAdmin(userId: string, password: string): Promise<AdminUser> {
  const url = getStoredAppsScriptUrl();

  if (!url) {
    const db = readDemoDb();
    const matched = db.admins.find(
      (a) => a.User_ID.toLowerCase() === userId.trim().toLowerCase() && a.Password === password
    );
    if (!matched) {
      throw new Error('User ID atau kata sandi tidak sesuai.');
    }
    return {
      User_ID: matched.User_ID,
      Nama_Lengkap: matched.Nama_Lengkap,
      Jabatan: matched.Jabatan,
    };
  }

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

  if (!url) {
    const db = readDemoDb();
    const record: DataLayanan = {
      ID_Tiket: generateTicketId(db.dataLayanan.length),
      Waktu: nowFormatted(),
      Nama_Lengkap: payload.nama.trim(),
      Alamat: payload.alamat.trim(),
      No_HP: payload.noHp.trim() || '-',
      Jenis_Layanan: payload.jenisLayanan,
      Tujuan: payload.tujuan.trim(),
      Status: 'Menunggu',
    };
    db.dataLayanan = [record, ...db.dataLayanan];
    writeDemoDb(db);
    return record;
  }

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
    const isTransient =
      /timeout|menjangkau|HTTP 5\d\d|HTTP 429|sibuk/i.test(msg);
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

  if (!url) {
    const db = readDemoDb();
    const idx = db.dataLayanan.findIndex((item) => item.ID_Tiket === idTiket);
    if (idx === -1) throw new Error('Data layanan tidak ditemukan.');
    db.dataLayanan[idx] = { ...db.dataLayanan[idx], Status: statusBaru };
    writeDemoDb(db);
    return;
  }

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

  if (!url) {
    const db = readDemoDb();
    if (db.jenisLayanan.some((j) => j.Nama_Layanan.toLowerCase() === trimmed.toLowerCase())) {
      throw new Error('Jenis layanan tersebut sudah terdaftar.');
    }
    const created: JenisLayanan = {
      ID: `LYN-${String(Date.now()).slice(-4)}`,
      Nama_Layanan: trimmed,
      Status: 'Aktif',
    };
    db.jenisLayanan = [...db.jenisLayanan, created];
    writeDemoDb(db);
    return created;
  }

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

  if (!url) {
    const db = readDemoDb();
    db.jenisLayanan = db.jenisLayanan.filter((j) => j.ID !== id);
    writeDemoDb(db);
    return;
  }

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

  if (!url) {
    const db = readDemoDb();
    if (db.admins.some((a) => a.User_ID.toLowerCase() === userId.toLowerCase())) {
      throw new Error('User ID sudah digunakan. Pilih User ID lainnya.');
    }
    db.admins = [
      ...db.admins,
      {
        User_ID: userId,
        Password: password,
        Nama_Lengkap: namaLengkap,
        Jabatan: jabatan,
      },
    ];
    writeDemoDb(db);
    return;
  }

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

  if (!url) {
    const db = readDemoDb();
    if (db.admins.length <= 1) {
      throw new Error('Tidak dapat menghapus admin terakhir. Minimal harus tersisa 1 akun admin.');
    }
    db.admins = db.admins.filter((a) => a.User_ID !== userId);
    writeDemoDb(db);
    return;
  }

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

  if (!url) {
    const db = readDemoDb();
    db.pengaturan = clean;
    writeDemoDb(db);
    return;
  }

  await postToAppsScript(url, {
    action: 'update_tampilan',
    pengaturan: clean,
  });
}

export async function importLayananRecords(records: ImportRecordInput[]): Promise<number> {
  if (!records.length) throw new Error('Tidak ada data untuk diimpor.');
  const url = getStoredAppsScriptUrl();

  if (!url) {
    const db = readDemoDb();
    const baseCount = db.dataLayanan.length;
    const mapped: DataLayanan[] = records.map((r, idx) => ({
      ID_Tiket: generateTicketId(baseCount + idx),
      Waktu: r.Waktu?.trim() || nowFormatted(),
      Nama_Lengkap: r.Nama_Lengkap.trim(),
      Alamat: r.Alamat.trim() || '-',
      No_HP: r.No_HP?.trim() || '-',
      Jenis_Layanan: r.Jenis_Layanan.trim() || 'Layanan Lainnya',
      Tujuan: r.Tujuan.trim() || '-',
      Status: normalizeStatus(r.Status || 'Selesai'),
    }));
    db.dataLayanan = [...mapped, ...db.dataLayanan];
    writeDemoDb(db);
    return mapped.length;
  }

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
 * against the configured Google Apps Script Web App.
 */
export async function verifySpreadsheetFlow(): Promise<SpreadsheetVerificationResult> {
  const url = getStoredAppsScriptUrl();
  if (!url) {
    throw new Error(
      'URL Web App Google Apps Script belum diatur. Masukkan URL pada menu Apps Script & Kode GS terlebih dahulu.'
    );
  }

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
    // Older deployed Code.gs might not have 'ping' action yet, but responding JSON still confirms POST works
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
 * Pushes all current app records (plus any unsynced local demo records), service types,
 * and appearance settings to Google Spreadsheet without duplicating existing ID_Tiket rows,
 * then fetches back the authoritative live snapshot from Google Spreadsheet.
 */
export async function syncAllDataToSpreadsheet(
  currentSnapshot: DatabaseSnapshot
): Promise<FullSyncResult> {
  const url = getStoredAppsScriptUrl();
  if (!url) {
    throw new Error(
      'URL Web App Google Apps Script belum diatur. Hubungkan Apps Script terlebih dahulu pada menu Apps Script & Kode GS.'
    );
  }

  // Merge current in-memory records with any local demo records without duplicate ID_Tiket
  const demoDb = readDemoDb();
  const seenTickets = new Set<string>();
  const combinedLayanan: DataLayanan[] = [];
  for (const item of [...currentSnapshot.dataLayanan, ...demoDb.dataLayanan]) {
    const key = item.ID_Tiket.trim();
    if (key && !seenTickets.has(key)) {
      seenTickets.add(key);
      combinedLayanan.push(item);
    }
  }

  const seenJenis = new Set<string>();
  const combinedJenis: JenisLayanan[] = [];
  for (const j of [...currentSnapshot.jenisLayanan, ...demoDb.jenisLayanan]) {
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
    // Graceful fallback for older Code.gs deployments that don't have sinkron_penuh yet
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

  // Pull back authoritative fresh snapshot from Google Spreadsheet to confirm flow
  const freshSnapshot = await fetchDatabase(url);
  return {
    addedLayanan,
    addedJenis,
    snapshot: freshSnapshot,
    serverTime,
  };
}

