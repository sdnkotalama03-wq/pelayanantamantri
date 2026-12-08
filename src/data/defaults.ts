import type { DataLayanan, JenisLayanan, PengaturanTampilan, StoredDemoAdmin } from '../types';

export const DEFAULT_LOGO_URL = '/assets/aistudio/logo_tamantri_f51b676d.jpeg';
export const DEFAULT_BACKGROUND_URL = '/assets/aistudio/IMG_3010_1efe0d71.JPG';

export const DEFAULT_PENGATURAN: PengaturanTampilan = {
  judul: 'Database Layanan Terintegrasi Tamantri',
  subjudul: 'Sistem Pelayanan Terpadu Satu Pintu SD Negeri Kotalama 3 Kota Malang',
  logo_url: DEFAULT_LOGO_URL,
  background_url: DEFAULT_BACKGROUND_URL,
  qr_guest_url: '',
};

export const DEFAULT_JENIS_LAYANAN: JenisLayanan[] = [
  { ID: 'LYN-001', Nama_Layanan: 'Penerimaan Murid Baru', Status: 'Aktif' },
  { ID: 'LYN-002', Nama_Layanan: 'Mutasi Masuk dan Mutasi Keluar Murid', Status: 'Aktif' },
  { ID: 'LYN-003', Nama_Layanan: 'Layanan Legalisir', Status: 'Aktif' },
  { ID: 'LYN-004', Nama_Layanan: 'Layanan Pengambilan Rapor', Status: 'Aktif' },
  { ID: 'LYN-005', Nama_Layanan: 'Layanan Pengaduan', Status: 'Aktif' },
  { ID: 'LYN-006', Nama_Layanan: 'Layanan Bimbingan Konseling', Status: 'Aktif' },
  { ID: 'LYN-007', Nama_Layanan: 'Layanan Rapat', Status: 'Aktif' },
  { ID: 'LYN-008', Nama_Layanan: 'Layanan Tamu Dinas', Status: 'Aktif' },
  { ID: 'LYN-009', Nama_Layanan: 'Layanan Tamu Umum', Status: 'Aktif' },
  { ID: 'LYN-010', Nama_Layanan: 'Layanan Perpustakaan', Status: 'Aktif' },
  { ID: 'LYN-011', Nama_Layanan: 'Layanan Promosi', Status: 'Aktif' },
  { ID: 'LYN-012', Nama_Layanan: 'Layanan Surat Masuk dan Surat Keluar', Status: 'Aktif' },
  { ID: 'LYN-013', Nama_Layanan: 'Layanan Penggunaan Aset Sekolah', Status: 'Aktif' },
  { ID: 'LYN-014', Nama_Layanan: 'Layanan Penggunaan Musholla', Status: 'Aktif' },
  { ID: 'LYN-015', Nama_Layanan: 'Layanan Lainnya', Status: 'Aktif' },
];

export const DEFAULT_DEMO_ADMINS: StoredDemoAdmin[] = [
  {
    User_ID: 'admin',
    Password: 'tamantri123',
    Nama_Lengkap: 'Administrator Utama',
    Jabatan: 'Koordinator Tata Usaha SDN Kotalama 3',
  },
];

function formatDaysAgo(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

export function buildInitialDemoLayanan(): DataLayanan[] {
  return [
    {
      ID_Tiket: 'TM-2026-0001',
      Waktu: formatDaysAgo(5, 8, 15),
      Nama_Lengkap: 'Siti Rahmawati',
      Alamat: 'Jl. Kebalen Wetan Gang III No. 14, Kotalama, Kota Malang',
      No_HP: '081234561102',
      Jenis_Layanan: 'Layanan Legalisir',
      Tujuan: 'Pengajuan legalisir fotokopi ijazah dan SKHU alumni tahun ajaran 2023/2024 sebanyak 5 lembar.',
      Status: 'Selesai',
    },
    {
      ID_Tiket: 'TM-2026-0002',
      Waktu: formatDaysAgo(4, 9, 30),
      Nama_Lengkap: 'Hendra Wijaya',
      Alamat: 'Jl. Muharto Gang V No. 22, Kedungkandang, Kota Malang',
      No_HP: '085648229011',
      Jenis_Layanan: 'Penerimaan Murid Baru',
      Tujuan: 'Konsultasi persyaratan zonasi dan jadwal verifikasi berkas PPDB kelas 1.',
      Status: 'Selesai',
    },
    {
      ID_Tiket: 'TM-2026-0003',
      Waktu: formatDaysAgo(4, 11, 5),
      Nama_Lengkap: 'Dra. Endang Sulistyorini',
      Alamat: 'Dinas Pendidikan dan Kebudayaan Kota Malang',
      No_HP: '081334908812',
      Jenis_Layanan: 'Layanan Tamu Dinas',
      Tujuan: 'Monitoring kesiapan administrasi Dapodik dan supervisi mutu pembelajaran semester berjalan.',
      Status: 'Selesai',
    },
    {
      ID_Tiket: 'TM-2026-0004',
      Waktu: formatDaysAgo(3, 8, 45),
      Nama_Lengkap: 'Ahmad Fauzi',
      Alamat: 'Jl. Laksamana Martadinata No. 48, Kotalama, Kota Malang',
      No_HP: '082141778209',
      Jenis_Layanan: 'Mutasi Masuk dan Mutasi Keluar Murid',
      Tujuan: 'Pengurusan surat keterangan pindah sekolah untuk putra kelas 4 ke Kabupaten Malang.',
      Status: 'Selesai',
    },
    {
      ID_Tiket: 'TM-2026-0005',
      Waktu: formatDaysAgo(2, 10, 10),
      Nama_Lengkap: 'Nurul Hidayah',
      Alamat: 'Jl. Zaenal Zakse Gang II No. 9, Kotalama, Kota Malang',
      No_HP: '081945112340',
      Jenis_Layanan: 'Layanan Pengambilan Rapor',
      Tujuan: 'Pengambilan rapor sisipan dan tanda tangan berita acara evaluasi belajar kelas 5B.',
      Status: 'Selesai',
    },
    {
      ID_Tiket: 'TM-2026-0006',
      Waktu: formatDaysAgo(1, 9, 0),
      Nama_Lengkap: 'Bambang Sutrisno',
      Alamat: 'Kelurahan Kotalama, Kec. Kedungkandang, Kota Malang',
      No_HP: '081252009184',
      Jenis_Layanan: 'Layanan Surat Masuk dan Surat Keluar',
      Tujuan: 'Penyerahan surat undangan kegiatan kerja bakti lingkungan dan peringatan hari besar nasional.',
      Status: 'Diproses',
    },
    {
      ID_Tiket: 'TM-2026-0007',
      Waktu: formatDaysAgo(1, 13, 20),
      Nama_Lengkap: 'Dewi Kartika Sari',
      Alamat: 'Jl. Kyai Parseh Jaya No. 17, Bumiayu, Kota Malang',
      No_HP: '085755402198',
      Jenis_Layanan: 'Layanan Bimbingan Konseling',
      Tujuan: 'Diskusi pendampingan belajar dan penyesuaian minat ekstrakurikuler siswa kelas 3A.',
      Status: 'Selesai',
    },
    {
      ID_Tiket: 'TM-2026-0008',
      Waktu: formatDaysAgo(0, 8, 12),
      Nama_Lengkap: 'Muhammad Irfan',
      Alamat: 'Jl. Kebalen Wetan No. 31, Kotalama, Kota Malang',
      No_HP: '082231094418',
      Jenis_Layanan: 'Layanan Legalisir',
      Tujuan: 'Permohonan legalisir surat keterangan aktif siswa untuk keperluan administrasi beasiswa.',
      Status: 'Diproses',
    },
    {
      ID_Tiket: 'TM-2026-0009',
      Waktu: formatDaysAgo(0, 9, 40),
      Nama_Lengkap: 'Rina Kusuma Wardhani',
      Alamat: 'Jl. Kolonel Sugiono Gang IV No. 5, Mergosono, Kota Malang',
      No_HP: '081357882901',
      Jenis_Layanan: 'Layanan Penggunaan Musholla',
      Tujuan: 'Koordinasi izin penggunaan musholla sekolah untuk kegiatan pengajian rutin wali murid.',
      Status: 'Menunggu',
    },
    {
      ID_Tiket: 'TM-2026-0010',
      Waktu: formatDaysAgo(0, 10, 25),
      Nama_Lengkap: 'Agus Prasetyo',
      Alamat: 'Jl. Muharto Gang VII No. 12, Kotalama, Kota Malang',
      No_HP: '087859013422',
      Jenis_Layanan: 'Penerimaan Murid Baru',
      Tujuan: 'Menanyakan kelengkapan akta kelahiran dan kartu keluarga untuk pendaftaran siswa baru.',
      Status: 'Menunggu',
    },
  ];
}

export function buildAppsScriptCode(jenisLayananList?: JenisLayanan[]): string {
  const names = (
    jenisLayananList && jenisLayananList.length > 0 ? jenisLayananList : DEFAULT_JENIS_LAYANAN
  ).map((j) => j.Nama_Layanan);

  const defaultsArrayCode = names
    .map((n) => `      '${n.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`)
    .join(',\n');

  return `// ============================================================
// GOOGLE APPS SCRIPT (Code.gs) - DATABASE LAYANAN TERINTEGRASI TAMANTRI
// Tempelkan kode ini pada Google Spreadsheet: Ekstensi > Apps Script
// Deploy sebagai Web App: Execute as "Me", Who has access "Anyone"
// ============================================================

const SHEET_LAYANAN = 'Data_Layanan';
const SHEET_JENIS = 'Jenis_Layanan';
const SHEET_ADMIN = 'Data_Admin';
const SHEET_PENGATURAN = 'Pengaturan_Tampilan';

const DEFAULT_LAYANAN_LIST = [
${defaultsArrayCode}
];

function ensureSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (!ss.getSheetByName(SHEET_LAYANAN)) {
    const s = ss.insertSheet(SHEET_LAYANAN);
    s.appendRow(['ID_Tiket', 'Waktu', 'Nama_Lengkap', 'Alamat', 'No_HP', 'Jenis_Layanan', 'Tujuan', 'Status']);
    s.setFrozenRows(1);
  }

  let sJenis = ss.getSheetByName(SHEET_JENIS);
  if (!sJenis) {
    sJenis = ss.insertSheet(SHEET_JENIS);
    sJenis.appendRow(['ID', 'Nama_Layanan', 'Status']);
    sJenis.setFrozenRows(1);
    DEFAULT_LAYANAN_LIST.forEach(function(nama, i) {
      sJenis.appendRow(['LYN-' + String(i + 1).padStart(3, '0'), nama, 'Aktif']);
    });
  } else {
    // Sinkronkan otomatis jenis layanan baru dari daftar bawaan jika belum ada di sheet
    const existing = sheetToObjects(sJenis).map(function(r) {
      return String(r.Nama_Layanan || '').toLowerCase();
    });
    DEFAULT_LAYANAN_LIST.forEach(function(nama) {
      if (existing.indexOf(nama.toLowerCase()) === -1) {
        sJenis.appendRow(['LYN-' + String(sJenis.getLastRow()).padStart(3, '0'), nama, 'Aktif']);
      }
    });
  }

  if (!ss.getSheetByName(SHEET_ADMIN)) {
    const s = ss.insertSheet(SHEET_ADMIN);
    s.appendRow(['User_ID', 'Password', 'Nama_Lengkap', 'Jabatan']);
    s.setFrozenRows(1);
    // Tambahkan akun admin pertama Anda langsung pada baris 2 sheet Data_Admin di Google Spreadsheet
  }

  if (!ss.getSheetByName(SHEET_PENGATURAN)) {
    const s = ss.insertSheet(SHEET_PENGATURAN);
    s.appendRow(['Kunci', 'Nilai']);
    s.setFrozenRows(1);
    s.appendRow(['judul', 'Database Layanan Terintegrasi Tamantri']);
    s.appendRow(['subjudul', 'Sistem Pelayanan Terpadu Satu Pintu SD Negeri Kotalama 3 Kota Malang']);
    s.appendRow(['logo_url', '']);
    s.appendRow(['background_url', '']);
    s.appendRow(['qr_guest_url', '']);
  }

  return ss;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Gunakan getDisplayValues agar tanggal/jam & nomor HP tidak berubah format
function sheetToObjects(sheet) {
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length <= 1) return [];
  const headers = values[0].map(function(h) { return String(h).trim(); });
  return values.slice(1)
    .filter(function(r) { return r.some(function(c) { return String(c).trim() !== ''; }); })
    .map(function(row) {
      const obj = {};
      headers.forEach(function(h, i) {
        obj[h] = row[i] !== undefined ? String(row[i]).trim() : '';
      });
      return obj;
    });
}

function doGet(e) {
  try {
    const ss = ensureSheets();
    const pengaturanRows = sheetToObjects(ss.getSheetByName(SHEET_PENGATURAN));
    const pengaturan = { judul: '', subjudul: '', logo_url: '', background_url: '', qr_guest_url: '' };
    pengaturanRows.forEach(function(r) {
      if (r.Kunci) pengaturan[r.Kunci] = r.Nilai || '';
    });

    const admins = sheetToObjects(ss.getSheetByName(SHEET_ADMIN)).map(function(a) {
      return {
        User_ID: a.User_ID,
        Nama_Lengkap: a.Nama_Lengkap,
        Jabatan: a.Jabatan
      };
    });

    // Urutkan data layanan terbaru di paling atas
    const dataLayanan = sheetToObjects(ss.getSheetByName(SHEET_LAYANAN)).reverse();

    return jsonOut({
      status: 'success',
      spreadsheetUrl: ss.getUrl(),
      pengaturan: pengaturan,
      jenisLayanan: sheetToObjects(ss.getSheetByName(SHEET_JENIS)),
      dataLayanan: dataLayanan,
      admins: admins
    });
  } catch (err) {
    return jsonOut({ status: 'error', message: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const ss = ensureSheets();
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(rawBody);
    const action = payload.action;

    if (action === 'login') {
      const admins = sheetToObjects(ss.getSheetByName(SHEET_ADMIN));
      const found = admins.find(function(a) {
        return a.User_ID.toLowerCase() === String(payload.userId || '').toLowerCase() &&
               a.Password === String(payload.password || '');
      });
      if (!found) {
        return jsonOut({ status: 'error', message: 'User ID atau kata sandi tidak sesuai.' });
      }
      return jsonOut({
        status: 'success',
        admin: {
          User_ID: found.User_ID,
          Nama_Lengkap: found.Nama_Lengkap,
          Jabatan: found.Jabatan
        }
      });
    }

    if (action === 'tambah_layanan') {
      const sheet = ss.getSheetByName(SHEET_LAYANAN);
      const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
      const now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss');
      const ymd = Utilities.formatDate(new Date(), tz, 'yyyyMMdd');
      const ticket = 'TM-' + ymd + '-' + String(sheet.getLastRow()).padStart(4, '0');
      const noHpClean = payload.noHp ? ("'" + String(payload.noHp).trim()) : '-';
      const record = {
        ID_Tiket: ticket,
        Waktu: now,
        Nama_Lengkap: String(payload.nama || '').trim(),
        Alamat: String(payload.alamat || '').trim(),
        No_HP: String(payload.noHp || '-').trim(),
        Jenis_Layanan: String(payload.jenisLayanan || 'Layanan Lainnya').trim(),
        Tujuan: String(payload.tujuan || '').trim(),
        Status: 'Menunggu'
      };
      sheet.appendRow([
        record.ID_Tiket,
        "'" + record.Waktu,
        record.Nama_Lengkap,
        record.Alamat,
        noHpClean,
        record.Jenis_Layanan,
        record.Tujuan,
        record.Status
      ]);
      SpreadsheetApp.flush();
      return jsonOut({ status: 'success', data: record });
    }

    if (action === 'update_status_layanan') {
      const sheet = ss.getSheetByName(SHEET_LAYANAN);
      const data = sheet.getDataRange().getDisplayValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim() === String(payload.idTiket).trim()) {
          sheet.getRange(i + 1, 8).setValue(String(payload.statusBaru || 'Menunggu'));
          SpreadsheetApp.flush();
          return jsonOut({ status: 'success' });
        }
      }
      return jsonOut({ status: 'error', message: 'Nomor tiket tidak ditemukan.' });
    }

    if (action === 'tambah_jenis_layanan') {
      const sheet = ss.getSheetByName(SHEET_JENIS);
      const nama = String(payload.namaLayanan || '').trim();
      if (!nama) return jsonOut({ status: 'error', message: 'Nama layanan kosong.' });
      const existing = sheetToObjects(sheet);
      if (existing.some(function(j) { return j.Nama_Layanan.toLowerCase() === nama.toLowerCase(); })) {
        return jsonOut({ status: 'error', message: 'Jenis layanan tersebut sudah terdaftar.' });
      }
      const id = 'LYN-' + String(Date.now()).slice(-4);
      sheet.appendRow([id, nama, 'Aktif']);
      SpreadsheetApp.flush();
      return jsonOut({ status: 'success', data: { ID: id, Nama_Layanan: nama, Status: 'Aktif' } });
    }

    if (action === 'hapus_jenis_layanan') {
      const sheet = ss.getSheetByName(SHEET_JENIS);
      const data = sheet.getDataRange().getDisplayValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim() === String(payload.id).trim()) {
          sheet.deleteRow(i + 1);
          SpreadsheetApp.flush();
          return jsonOut({ status: 'success' });
        }
      }
      return jsonOut({ status: 'error', message: 'Jenis layanan tidak ditemukan.' });
    }

    if (action === 'tambah_admin') {
      const sheet = ss.getSheetByName(SHEET_ADMIN);
      const existing = sheetToObjects(sheet);
      if (existing.some(function(a) { return a.User_ID.toLowerCase() === String(payload.userId || '').toLowerCase(); })) {
        return jsonOut({ status: 'error', message: 'User ID sudah terdaftar.' });
      }
      sheet.appendRow([payload.userId, payload.password, payload.namaLengkap, payload.jabatan]);
      SpreadsheetApp.flush();
      return jsonOut({ status: 'success' });
    }

    if (action === 'hapus_admin') {
      const sheet = ss.getSheetByName(SHEET_ADMIN);
      const data = sheet.getDataRange().getDisplayValues();
      if (data.length <= 2) {
        return jsonOut({ status: 'error', message: 'Minimal harus tersisa 1 akun admin.' });
      }
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim() === String(payload.userId).trim()) {
          sheet.deleteRow(i + 1);
          SpreadsheetApp.flush();
          return jsonOut({ status: 'success' });
        }
      }
      return jsonOut({ status: 'error', message: 'Akun admin tidak ditemukan.' });
    }

    if (action === 'update_tampilan') {
      const sheet = ss.getSheetByName(SHEET_PENGATURAN);
      sheet.clearContents();
      sheet.appendRow(['Kunci', 'Nilai']);
      const p = payload.pengaturan || {};
      ['judul', 'subjudul', 'logo_url', 'background_url', 'qr_guest_url'].forEach(function(k) {
        sheet.appendRow([k, p[k] || '']);
      });
      SpreadsheetApp.flush();
      return jsonOut({ status: 'success' });
    }

    if (action === 'impor_data') {
      const sheet = ss.getSheetByName(SHEET_LAYANAN);
      const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
      const records = payload.records || [];
      let count = 0;
      records.forEach(function(r) {
        const now = r.Waktu || Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss');
        const ticket = r.ID_Tiket || ('TM-IMP-' + String(Date.now()).slice(-5) + '-' + String(count + 1));
        const noHpVal = r.No_HP && r.No_HP !== '-' ? ("'" + String(r.No_HP).trim()) : '-';
        sheet.appendRow([
          ticket,
          "'" + now,
          r.Nama_Lengkap || '',
          r.Alamat || '',
          noHpVal,
          r.Jenis_Layanan || 'Layanan Lainnya',
          r.Tujuan || '',
          r.Status || 'Selesai'
        ]);
        count++;
      });
      SpreadsheetApp.flush();
      return jsonOut({ status: 'success', imported: count });
    }

    if (action === 'ping') {
      const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
      return jsonOut({
        status: 'success',
        serverTime: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss'),
        spreadsheetUrl: ss.getUrl(),
        counts: {
          dataLayanan: sheetToObjects(ss.getSheetByName(SHEET_LAYANAN)).length,
          jenisLayanan: sheetToObjects(ss.getSheetByName(SHEET_JENIS)).length,
          admins: sheetToObjects(ss.getSheetByName(SHEET_ADMIN)).length,
          pengaturan: sheetToObjects(ss.getSheetByName(SHEET_PENGATURAN)).length
        }
      });
    }

    if (action === 'sinkron_penuh') {
      const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
      const sheetLayanan = ss.getSheetByName(SHEET_LAYANAN);
      const sheetJenis = ss.getSheetByName(SHEET_JENIS);
      const sheetPengaturan = ss.getSheetByName(SHEET_PENGATURAN);

      // 1. Sinkron Data_Layanan tanpa duplikasi ID_Tiket
      const existingTickets = {};
      sheetToObjects(sheetLayanan).forEach(function(r) {
        if (r.ID_Tiket) existingTickets[String(r.ID_Tiket).trim()] = true;
      });

      const incomingLayanan = payload.dataLayanan || [];
      let addedLayanan = 0;
      incomingLayanan.forEach(function(r) {
        const ticket = String(r.ID_Tiket || '').trim();
        if (ticket && existingTickets[ticket]) return;
        const finalTicket = ticket || ('TM-SYNC-' + String(Date.now()).slice(-5) + '-' + String(addedLayanan + 1));
        const waktu = r.Waktu || Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss');
        const noHpVal = r.No_HP && r.No_HP !== '-' ? ("'" + String(r.No_HP).trim()) : '-';
        sheetLayanan.appendRow([
          finalTicket,
          "'" + waktu,
          r.Nama_Lengkap || '',
          r.Alamat || '',
          noHpVal,
          r.Jenis_Layanan || 'Layanan Lainnya',
          r.Tujuan || '',
          r.Status || 'Menunggu'
        ]);
        existingTickets[finalTicket] = true;
        addedLayanan++;
      });

      // 2. Sinkron Jenis_Layanan tanpa duplikasi Nama_Layanan
      const existingJenis = {};
      sheetToObjects(sheetJenis).forEach(function(j) {
        if (j.Nama_Layanan) existingJenis[String(j.Nama_Layanan).trim().toLowerCase()] = true;
      });

      const incomingJenis = payload.jenisLayanan || [];
      let addedJenis = 0;
      incomingJenis.forEach(function(j) {
        const nama = String(j.Nama_Layanan || '').trim();
        if (!nama || existingJenis[nama.toLowerCase()]) return;
        const id = String(j.ID || ('LYN-' + String(Date.now()).slice(-4) + addedJenis));
        sheetJenis.appendRow([id, nama, j.Status || 'Aktif']);
        existingJenis[nama.toLowerCase()] = true;
        addedJenis++;
      });

      // 3. Sinkron Pengaturan_Tampilan jika disertakan
      if (payload.pengaturan) {
        sheetPengaturan.clearContents();
        sheetPengaturan.appendRow(['Kunci', 'Nilai']);
        const p = payload.pengaturan;
        ['judul', 'subjudul', 'logo_url', 'background_url', 'qr_guest_url'].forEach(function(k) {
          sheetPengaturan.appendRow([k, p[k] || '']);
        });
      }

      SpreadsheetApp.flush();
      return jsonOut({
        status: 'success',
        serverTime: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss'),
        addedLayanan: addedLayanan,
        addedJenis: addedJenis,
        totalLayanan: sheetToObjects(sheetLayanan).length,
        totalJenis: sheetToObjects(sheetJenis).length
      });
    }

    return jsonOut({ status: 'error', message: 'Aksi tidak dikenali: ' + action });
  } catch (err) {
    return jsonOut({ status: 'error', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}`;
}

export const APPS_SCRIPT_TEMPLATE = buildAppsScriptCode(DEFAULT_JENIS_LAYANAN);
