import { useState, type FormEvent } from 'react';
import { Check, Code2, Copy, Database, Loader2, Plus, Trash2 } from 'lucide-react';
import { buildAppsScriptCode } from '../../data/defaults';
import { addJenisLayanan, deleteJenisLayanan } from '../../services/database';
import type { DataLayanan, JenisLayanan } from '../../types';

interface ServicesTabProps {
  jenisLayanan: JenisLayanan[];
  dataLayanan: DataLayanan[];
  onRefresh: () => Promise<void>;
  onOpenIntegration: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function ServicesTab({
  jenisLayanan,
  dataLayanan,
  onRefresh,
  onOpenIntegration,
  onNotify,
}: ServicesTabProps) {
  const [namaLayanan, setNamaLayanan] = useState('');
  const [adding, setAdding] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedGs, setCopiedGs] = useState(false);

  const countUsage = (name: string) =>
    dataLayanan.filter((d) => d.Jenis_Layanan === name).length;

  const handleCopyUpdatedGs = async () => {
    try {
      const code = buildAppsScriptCode(jenisLayanan);
      await navigator.clipboard.writeText(code);
      setCopiedGs(true);
      onNotify(
        'success',
        'Kode Code.gs Terbaru Disalin',
        `Seluruh ${jenisLayanan.length} jenis layanan telah dimasukkan ke kode Apps Script siap tempel.`
      );
      setTimeout(() => setCopiedGs(false), 2000);
    } catch {
      onNotify('error', 'Gagal Menyalin', 'Silakan salin kode melalui menu Apps Script & Kode GS.');
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!namaLayanan.trim()) return;

    setAdding(true);
    try {
      await addJenisLayanan(namaLayanan);
      setNamaLayanan('');
      await onRefresh();
      onNotify(
        'success',
        'Jenis Layanan Ditambahkan',
        'Pilihan baru otomatis tampil pada formulir Portal Tamu dan kode Code.gs telah diperbarui.'
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Menambah Jenis Layanan',
        err instanceof Error ? err.message : 'Silakan coba lagi.'
      );
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    setDeletingId(id);
    try {
      await deleteJenisLayanan(id);
      setConfirmId(null);
      await onRefresh();
      onNotify('success', 'Jenis Layanan Dihapus', `"${name}" telah dihapus dari daftar.`);
    } catch (err) {
      onNotify(
        'error',
        'Gagal Menghapus Jenis Layanan',
        err instanceof Error ? err.message : 'Silakan coba lagi.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Service Type Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-slate-900">
          Tambah Jenis Layanan Baru
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Jenis layanan yang ditambahkan langsung tersinkronisasi ke sheet <span className="font-mono">Jenis_Layanan</span> dan otomatis memperbarui daftar pilihan pada Portal Tamu.
        </p>

        <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={namaLayanan}
            onChange={(e) => setNamaLayanan(e.target.value)}
            placeholder="Contoh: Layanan Surat Keterangan Aktif Siswa"
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
          />
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
            ) : (
              <Plus className="h-4 w-4 text-amber-300" />
            )}
            <span>{adding ? 'Menambahkan...' : 'Tambah Layanan'}</span>
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-700">
            <Code2 className="h-4 w-4 shrink-0 text-navy-800" />
            <span>
              Menambah layanan baru? Salin kode <span className="font-mono font-semibold">Code.gs</span> terbaru untuk ditempelkan ke Apps Script Spreadsheet Anda.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUpdatedGs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              {copiedGs ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-navy-800" />
              )}
              <span>{copiedGs ? 'Kode GS Tersalin' : 'Salin Kode Code.gs'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenIntegration}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
            >
              <Database className="h-3.5 w-3.5 text-amber-300" />
              <span>Atur URL Apps Script</span>
            </button>
          </div>
        </div>
      </div>

      {/* Existing Service Types Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Daftar Jenis Layanan Terdaftar ({jenisLayanan.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold whitespace-nowrap">Kode ID</th>
                <th className="px-5 py-3 font-semibold">Nama Jenis Layanan</th>
                <th className="px-5 py-3 font-semibold whitespace-nowrap">Status</th>
                <th className="px-5 py-3 text-right font-semibold whitespace-nowrap">
                  Jumlah Pemohon
                </th>
                <th className="px-5 py-3 text-right font-semibold whitespace-nowrap">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {jenisLayanan.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada jenis layanan terdaftar.
                  </td>
                </tr>
              ) : (
                jenisLayanan.map((item) => {
                  const usage = countUsage(item.Nama_Layanan);
                  const isConfirming = confirmId === item.ID;
                  const isDeleting = deletingId === item.ID;

                  return (
                    <tr key={item.ID} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-slate-500 whitespace-nowrap">
                        {item.ID}
                      </td>
                      <td className="px-5 py-3.5 text-sm font-semibold text-slate-900">
                        {item.Nama_Layanan}
                      </td>
                      <td className="px-5 py-3.5 text-emerald-700 font-medium whitespace-nowrap">
                        {item.Status || 'Aktif'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                        {usage}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleDelete(item.ID, item.Nama_Layanan)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                              {isDeleting && <Loader2 className="h-3 w-3 animate-spin" />}
                              <span>Konfirmasi Hapus</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmId(null)}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(item.ID)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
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
