import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import { importLayananRecords, updateStatusLayanan } from '../../services/database';
import type { DataLayanan, JenisLayanan, ServiceStatus } from '../../types';
import {
  downloadCsvTemplate,
  exportLayananToCsv,
  parseCsvImportFile,
} from '../../utils/csv';

interface RecordsTabProps {
  dataLayanan: DataLayanan[];
  jenisLayanan: JenisLayanan[];
  onRefresh: () => Promise<void>;
  onLocalStatusChange: (idTiket: string, statusBaru: ServiceStatus) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

function extractIsoDate(waktu: string): string {
  const match = waktu.match(/(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const d = new Date(waktu);
  if (!Number.isNaN(d.getTime())) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  return '';
}

export function RecordsTab({
  dataLayanan,
  jenisLayanan,
  onRefresh,
  onLocalStatusChange,
  onNotify,
}: RecordsTabProps) {
  const [search, setSearch] = useState('');
  const [filterService, setFilterService] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const serviceOptions = useMemo(() => {
    const set = new Set<string>();
    jenisLayanan.forEach((j) => set.add(j.Nama_Layanan));
    dataLayanan.forEach((d) => {
      if (d.Jenis_Layanan) set.add(d.Jenis_Layanan);
    });
    return Array.from(set);
  }, [jenisLayanan, dataLayanan]);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataLayanan.filter((row) => {
      if (q) {
        const matchText =
          row.Nama_Lengkap.toLowerCase().includes(q) ||
          row.Alamat.toLowerCase().includes(q) ||
          row.Tujuan.toLowerCase().includes(q) ||
          row.ID_Tiket.toLowerCase().includes(q) ||
          row.No_HP.toLowerCase().includes(q);
        if (!matchText) return false;
      }

      if (filterService !== 'ALL' && row.Jenis_Layanan !== filterService) {
        return false;
      }

      if (filterStatus !== 'ALL' && row.Status !== filterStatus) {
        return false;
      }

      if (dateFrom || dateTo) {
        const rowDate = extractIsoDate(row.Waktu);
        if (!rowDate) return false;
        if (dateFrom && rowDate < dateFrom) return false;
        if (dateTo && rowDate > dateTo) return false;
      }

      return true;
    });
  }, [dataLayanan, search, filterService, filterStatus, dateFrom, dateTo]);

  const hasFilters =
    search !== '' || filterService !== 'ALL' || filterStatus !== 'ALL' || dateFrom !== '' || dateTo !== '';

  const handleResetFilters = () => {
    setSearch('');
    setFilterService('ALL');
    setFilterStatus('ALL');
    setDateFrom('');
    setDateTo('');
  };

  const handleStatusChange = async (idTiket: string, statusBaru: ServiceStatus) => {
    setUpdatingId(idTiket);
    try {
      await updateStatusLayanan(idTiket, statusBaru);
      onLocalStatusChange(idTiket, statusBaru);
      onNotify('success', 'Status Diperbarui', `Tiket ${idTiket} kini berstatus "${statusBaru}".`);
    } catch (err) {
      onNotify(
        'error',
        'Gagal Memperbarui Status',
        err instanceof Error ? err.message : 'Silakan coba lagi.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExport = () => {
    if (filteredData.length === 0) {
      onNotify('info', 'Tidak Ada Data', 'Tidak ada baris data yang cocok dengan filter saat ini.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    exportLayananToCsv(filteredData, `rekap-layanan-tamantri-${today}.csv`);
    onNotify(
      'success',
      'Ekspor CSV Berhasil',
      `${filteredData.length} baris data telah diunduh.`
    );
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const parsedRecords = parseCsvImportFile(text);
      const count = await importLayananRecords(parsedRecords);
      await onRefresh();
      onNotify(
        'success',
        'Impor CSV Berhasil',
        `${count} data layanan lama berhasil disinkronkan ke database.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Mengimpor CSV',
        err instanceof Error ? err.message : 'Periksa format kolom file CSV Anda.'
      );
    } finally {
      setImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Export, Template, Import */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:px-5">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Rekapitulasi Data Layanan Tamu
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            Menampilkan {filteredData.length} dari {dataLayanan.length} total permohonan layanan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-4 w-4 text-slate-500" />
            <span>Unduh Template CSV</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/20 bg-navy-900/5 px-3 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-900/10 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>{importing ? 'Mengimpor...' : 'Impor Data (.CSV)'}</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 text-amber-300" />
            <span>Ekspor Data (.CSV)</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, alamat, tujuan, atau nomor tiket..."
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter jenis layanan"
              value={filterService}
              onChange={(e) => setFilterService(e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            >
              <option value="ALL">Semua Jenis Layanan</option>
              {serviceOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter status layanan"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            >
              <option value="ALL">Semua Status</option>
              <option value="Menunggu">Menunggu</option>
              <option value="Diproses">Diproses</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 md:col-span-3">
            <input
              type="date"
              aria-label="Tanggal mulai"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-800 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
            <input
              type="date"
              aria-label="Tanggal akhir"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-800 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
          </div>
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-end border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800 hover:text-navy-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Atur Ulang Filter</span>
            </button>
          </div>
        )}
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">No Tiket</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Waktu</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Nama Lengkap</th>
                <th className="px-4 py-3 font-semibold">Alamat</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">No HP</th>
                <th className="px-4 py-3 font-semibold">Jenis Layanan</th>
                <th className="px-4 py-3 font-semibold">Tujuan & Keterangan</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-slate-800">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">
                    {dataLayanan.length === 0
                      ? 'Belum ada data layanan tamu yang tercatat.'
                      : 'Tidak ada data layanan yang sesuai dengan kriteria pencarian atau filter Anda.'}
                  </td>
                </tr>
              ) : (
                filteredData.map((row) => {
                  const isBusy = updatingId === row.ID_Tiket;
                  const statusClass =
                    row.Status === 'Selesai'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : row.Status === 'Diproses'
                        ? 'border-sky-300 bg-sky-50 text-sky-900'
                        : 'border-amber-300 bg-amber-50 text-amber-900';

                  return (
                    <tr key={row.ID_Tiket} className="align-top transition-colors hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-semibold text-navy-900 tabular-nums whitespace-nowrap">
                        {row.ID_Tiket}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {row.Waktu}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                        {row.Nama_Lengkap}
                      </td>
                      <td className="max-w-[200px] px-4 py-3 leading-relaxed text-slate-600">
                        {row.Alamat}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {row.No_HP}
                      </td>
                      <td className="max-w-[190px] px-4 py-3 font-medium text-slate-900">
                        {row.Jenis_Layanan}
                      </td>
                      <td className="max-w-[260px] px-4 py-3 leading-relaxed text-slate-600">
                        {row.Tujuan}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label={`Ubah status tiket ${row.ID_Tiket}`}
                            disabled={isBusy}
                            value={row.Status}
                            onChange={(e) =>
                              handleStatusChange(row.ID_Tiket, e.target.value as ServiceStatus)
                            }
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-navy-800/20 disabled:opacity-60 ${statusClass}`}
                          >
                            <option value="Menunggu">Menunggu</option>
                            <option value="Diproses">Diproses</option>
                            <option value="Selesai">Selesai</option>
                          </select>
                          {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-navy-800" />}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
