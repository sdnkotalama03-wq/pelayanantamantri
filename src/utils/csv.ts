import type { DataLayanan, ImportRecordInput } from '../types';

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportLayananToCsv(records: DataLayanan[], filename = 'rekap-layanan-tamantri.csv'): void {
  const headers = [
    'ID_Tiket',
    'Waktu',
    'Nama_Lengkap',
    'Alamat',
    'No_HP',
    'Jenis_Layanan',
    'Tujuan',
    'Status',
  ];

  const rows = records.map((item) =>
    [
      item.ID_Tiket,
      item.Waktu,
      item.Nama_Lengkap,
      item.Alamat,
      item.No_HP,
      item.Jenis_Layanan,
      item.Tujuan,
      item.Status,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  // Add UTF-8 BOM so Microsoft Excel & Google Sheets open Indonesian characters cleanly
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadCsvTemplate(): void {
  const headers = ['Waktu', 'Nama_Lengkap', 'Alamat', 'No_HP', 'Jenis_Layanan', 'Tujuan', 'Status'];
  const sampleRow = [
    '2026-12-01 09:00:00',
    'Budi Santoso',
    'Jl. Kebalen Wetan No. 10, Kotalama, Kota Malang',
    '081234567890',
    'Layanan Legalisir',
    'Legalisir fotokopi ijazah sebanyak 3 lembar',
    'Selesai',
  ];
  const csvContent = '\uFEFF' + [headers.join(','), sampleRow.map(escapeCsvCell).join(',')].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'template-impor-layanan-tamantri.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * RFC-4180 compliant CSV parser supporting quoted commas, escaped quotes, and semicolon fallback.
 */
function parseCsvLines(text: string): string[][] {
  const cleanText = text.replace(/^\uFEFF/, '').trim();
  if (!cleanText) return [];

  // Auto-detect delimiter from header line (Excel Indonesia often exports with semicolon ;)
  const firstLine = cleanText.split(/\r?\n/)[0] || '';
  const delimiter = (firstLine.match(/;/g)?.length || 0) > (firstLine.match(/,/g)?.length || 0) ? ';' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell !== ''));
}

export function parseCsvImportFile(csvText: string): ImportRecordInput[] {
  const rows = parseCsvLines(csvText);
  if (rows.length < 2) {
    throw new Error('File CSV kosong atau hanya berisi baris judul kolom.');
  }

  const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const findIdx = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const idxWaktu = findIdx(['waktu', 'tanggal', 'timestamp', 'date']);
  const idxNama = findIdx(['namalengkap', 'nama', 'name', 'tamu']);
  const idxAlamat = findIdx(['alamat', 'address']);
  const idxHp = findIdx(['nohp', 'hp', 'whatsapp', 'telepon', 'telp', 'phone']);
  const idxJenis = findIdx(['jenislayanan', 'layanan', 'keperluan', 'kategori']);
  const idxTujuan = findIdx(['tujuan', 'keterangan', 'detail', 'catatan']);
  const idxStatus = findIdx(['status']);

  if (idxNama === -1) {
    throw new Error('Kolom "Nama_Lengkap" atau "Nama" tidak ditemukan pada file CSV.');
  }

  const records: ImportRecordInput[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const nama = r[idxNama]?.trim() || '';
    if (!nama) continue;

    const rawStatus = idxStatus !== -1 ? (r[idxStatus]?.trim() || '') : '';
    const normalizedStatus =
      rawStatus === 'Menunggu' || rawStatus === 'Diproses' || rawStatus === 'Selesai'
        ? rawStatus
        : 'Selesai';

    records.push({
      Waktu: idxWaktu !== -1 ? r[idxWaktu] : undefined,
      Nama_Lengkap: nama,
      Alamat: idxAlamat !== -1 ? r[idxAlamat] || '-' : '-',
      No_HP: idxHp !== -1 ? r[idxHp] || '-' : '-',
      Jenis_Layanan: idxJenis !== -1 ? r[idxJenis] || 'Layanan Lainnya' : 'Layanan Lainnya',
      Tujuan: idxTujuan !== -1 ? r[idxTujuan] || '-' : '-',
      Status: normalizedStatus,
    });
  }

  if (records.length === 0) {
    throw new Error('Tidak ada baris data valid yang dapat diimpor dari file CSV.');
  }

  return records;
}
