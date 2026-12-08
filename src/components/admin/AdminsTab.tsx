import { useState, type FormEvent } from 'react';
import { Loader2, Lock, ShieldAlert, Trash2, UserPlus } from 'lucide-react';
import { addAdminAccount, deleteAdminAccount } from '../../services/database';
import type { AdminUser } from '../../types';

interface AdminsTabProps {
  admins: AdminUser[];
  currentAdmin: AdminUser;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function AdminsTab({
  admins,
  currentAdmin,
  onRefresh,
  onNotify,
}: AdminsTabProps) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmUserId, setConfirmUserId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const isOnlyOneAdmin = admins.length <= 1;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId.trim() || !password || !namaLengkap.trim() || !jabatan.trim()) {
      onNotify('error', 'Data Belum Lengkap', 'Seluruh kolom akun admin wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await addAdminAccount({ userId, password, namaLengkap, jabatan });
      setUserId('');
      setPassword('');
      setNamaLengkap('');
      setJabatan('');
      await onRefresh();
      onNotify(
        'success',
        'Akun Admin Ditambahkan',
        `Petugas "${namaLengkap.trim()}" kini dapat masuk ke Dashboard Admin.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Menambah Admin',
        err instanceof Error ? err.message : 'Silakan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (targetUserId: string, nama: string) => {
    if (isOnlyOneAdmin) {
      onNotify(
        'error',
        'Penghapusan Ditolak',
        'Minimal harus tersisa 1 akun admin agar akses sistem tetap terjaga.'
      );
      return;
    }

    setDeletingUserId(targetUserId);
    try {
      await deleteAdminAccount(targetUserId);
      setConfirmUserId(null);
      await onRefresh();
      onNotify('success', 'Akun Admin Dihapus', `Akun petugas "${nama}" telah dihapus.`);
    } catch (err) {
      onNotify(
        'error',
        'Gagal Menghapus Admin',
        err instanceof Error ? err.message : 'Silakan coba lagi.'
      );
    } finally {
      setDeletingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Admin Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-slate-900">
          Tambah Akun Admin / Petugas Baru
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Berikan akses pengelolaan kepada staf tata usaha, operator sekolah, atau pimpinan yang berwenang. Demi keamanan, User ID dan Kata Sandi disembunyikan dari tampilan aplikasi.
        </p>

        <form onSubmit={handleAdd} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="new-admin-id" className="block text-xs font-semibold text-slate-700">
              User ID <span className="text-rose-600">*</span>
            </label>
            <input
              id="new-admin-id"
              type="password"
              autoComplete="off"
              required
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Masukkan User ID petugas"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
          </div>

          <div>
            <label htmlFor="new-admin-pass" className="block text-xs font-semibold text-slate-700">
              Kata Sandi <span className="text-rose-600">*</span>
            </label>
            <input
              id="new-admin-pass"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi rahasia"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
          </div>

          <div>
            <label htmlFor="new-admin-nama" className="block text-xs font-semibold text-slate-700">
              Nama Lengkap <span className="text-rose-600">*</span>
            </label>
            <input
              id="new-admin-nama"
              type="text"
              required
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              placeholder="Nama lengkap petugas"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
          </div>

          <div>
            <label
              htmlFor="new-admin-jabatan"
              className="block text-xs font-semibold text-slate-700"
            >
              Jabatan <span className="text-rose-600">*</span>
            </label>
            <input
              id="new-admin-jabatan"
              type="text"
              required
              value={jabatan}
              onChange={(e) => setJabatan(e.target.value)}
              placeholder="Jabatan petugas di sekolah"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
            />
          </div>

          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
              ) : (
                <UserPlus className="h-4 w-4 text-amber-300" />
              )}
              <span>{submitting ? 'Menyimpan...' : 'Tambah Akun Admin'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Admin Accounts Table — Credentials Masked */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Daftar Akun Admin Terdaftar ({admins.length})
            </h3>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              <span>Kredensial dilindungi</span>
            </span>
          </div>
          {isOnlyOneAdmin && (
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-800">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>Minimal 1 akun admin aktif wajib dipertahankan</span>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold">Nama Lengkap</th>
                <th className="px-5 py-3 font-semibold">Jabatan</th>
                <th className="px-5 py-3 font-semibold whitespace-nowrap">Kredensial Akses</th>
                <th className="px-5 py-3 text-right font-semibold whitespace-nowrap">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {admins.map((admin, idx) => {
                const isSelf = admin.User_ID === currentAdmin.User_ID;
                const isConfirming = confirmUserId === admin.User_ID;
                const isDeleting = deletingUserId === admin.User_ID;

                return (
                  <tr key={`${admin.Nama_Lengkap}-${idx}`} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 text-sm font-semibold text-slate-900">
                      {admin.Nama_Lengkap}
                      {isSelf && (
                        <span className="ml-2 text-[11px] font-medium text-emerald-700">
                          (Sedang Aktif)
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">{admin.Jabatan}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-400 whitespace-nowrap">
                      •••••••• / ••••••••
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDelete(admin.User_ID, admin.Nama_Lengkap)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            {isDeleting && <Loader2 className="h-3 w-3 animate-spin" />}
                            <span>Konfirmasi Hapus</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmUserId(null)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isOnlyOneAdmin}
                          title={
                            isOnlyOneAdmin
                              ? 'Tidak dapat menghapus satu-satunya akun admin'
                              : `Hapus akun ${admin.Nama_Lengkap}`
                          }
                          onClick={() => setConfirmUserId(admin.User_ID)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
