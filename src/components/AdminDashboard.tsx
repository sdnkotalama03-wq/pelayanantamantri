import { useState } from 'react';
import {
  BarChart3,
  Database,
  FileSpreadsheet,
  Home,
  Layers,
  Loader2,
  LogOut,
  Menu,
  Palette,
  QrCode,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_LOGO_URL } from '../data/defaults';
import type {
  AdminUser,
  ConnectionMode,
  DatabaseSnapshot,
  PengaturanTampilan,
  ServiceStatus,
} from '../types';
import { ConnectionBadge } from './ConnectionBadge';
import { AdminsTab } from './admin/AdminsTab';
import { AppearanceTab } from './admin/AppearanceTab';
import { IntegrationTab } from './admin/IntegrationTab';
import { OverviewTab } from './admin/OverviewTab';
import { QrCodeTab } from './admin/QrCodeTab';
import { RecordsTab } from './admin/RecordsTab';
import { ServicesTab } from './admin/ServicesTab';
import { SyncTab } from './admin/SyncTab';

type AdminMenuKey =
  | 'overview'
  | 'records'
  | 'qrcode'
  | 'services'
  | 'admins'
  | 'appearance'
  | 'sync'
  | 'integration';

interface AdminDashboardProps {
  admin: AdminUser;
  snapshot: DatabaseSnapshot;
  connectionMode: ConnectionMode;
  defaultGuestUrl: string;
  guestUrl: string;
  syncing: boolean;
  lastSyncedAt: string | null;
  realtimeEnabled: boolean;
  onToggleRealtime: (enabled: boolean) => void;
  onRefresh: () => Promise<void>;
  onLocalStatusChange: (idTiket: string, statusBaru: ServiceStatus) => void;
  onAppearanceSaved: (next: PengaturanTampilan) => void;
  onConnectedSnapshot: (next: DatabaseSnapshot) => void;
  onOpenPosterModal: () => void;
  onGoHome: () => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

const MENU_ITEMS: { key: AdminMenuKey; label: string; subtitle: string; icon: typeof BarChart3 }[] =
  [
    {
      key: 'overview',
      label: 'Ringkasan & Grafik',
      subtitle: 'Statistik kunjungan, grafik layanan, dan QR Code tamu',
      icon: BarChart3,
    },
    {
      key: 'records',
      label: 'Rekap Data, Ekspor & Impor',
      subtitle: 'Kelola antrean layanan, filter data, ekspor & impor CSV',
      icon: FileSpreadsheet,
    },
    {
      key: 'qrcode',
      label: 'QR Code & Link Tamu',
      subtitle: 'Edit alamat link URL QR Code menu tamu dan cetak poster',
      icon: QrCode,
    },
    {
      key: 'services',
      label: 'Kelola Jenis Layanan',
      subtitle: 'Tambah atau hapus pilihan layanan dinamis untuk Portal Tamu',
      icon: Layers,
    },
    {
      key: 'admins',
      label: 'Kelola Akun Admin',
      subtitle: 'Kelola hak akses petugas dan operator layanan sekolah',
      icon: Users,
    },
    {
      key: 'appearance',
      label: 'Edit Tampilan Aplikasi',
      subtitle: 'Atur judul, subjudul, logo, dan latar belakang sekolah',
      icon: Palette,
    },
    {
      key: 'sync',
      label: 'Sinkron Data Spreadsheet',
      subtitle: 'Alirkan, tarik, dan verifikasi data secara online & realtime dengan Google Spreadsheet',
      icon: RefreshCw,
    },
    {
      key: 'integration',
      label: 'Apps Script & Kode GS',
      subtitle: 'Input URL Apps Script dua arah & salin kode Code.gs Google Spreadsheet',
      icon: Database,
    },
  ];

export function AdminDashboard({
  admin,
  snapshot,
  connectionMode,
  defaultGuestUrl,
  guestUrl,
  syncing,
  lastSyncedAt,
  realtimeEnabled,
  onToggleRealtime,
  onRefresh,
  onLocalStatusChange,
  onAppearanceSaved,
  onConnectedSnapshot,
  onOpenPosterModal,
  onGoHome,
  onLogout,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminMenuKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const activeMeta = MENU_ITEMS.find((m) => m.key === activeTab) || MENU_ITEMS[0];
  const logoSrc = logoError ? DEFAULT_LOGO_URL : snapshot.pengaturan.logo_url || DEFAULT_LOGO_URL;

  const handleSelectTab = (key: AdminMenuKey) => {
    setActiveTab(key);
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Responsive Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-navy-900 text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 ring-1 ring-amber-400/50">
              <img
                src={logoSrc}
                alt="Logo Sekolah"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-white">
                Tamantri Admin
              </p>
              <p className="truncate text-[11px] text-amber-300">SD Negeri Kotalama 3</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu navigasi"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menu Admin">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectTab(item.key)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-amber-500 text-navy-950 shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-navy-950' : 'text-amber-300/90'}`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Admin Profile & Session Controls */}
        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl bg-white/5 px-3.5 py-3">
            <p className="truncate text-xs font-bold text-white">{admin.Nama_Lengkap}</p>
            <p className="truncate text-[11px] text-slate-300">{admin.Jabatan}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/15 whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Bar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-bold text-slate-900 sm:text-lg">
                {activeMeta.label}
              </h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                {activeMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:block">
              <ConnectionBadge mode={connectionMode} variant="light" />
            </div>
            <button
              type="button"
              disabled={syncing}
              onClick={() => {
                void onRefresh();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {syncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-navy-800" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 text-navy-800" />
              )}
              <span>{syncing ? 'Menyinkronkan...' : 'Muat Ulang'}</span>
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {activeTab === 'overview' && (
            <OverviewTab
              dataLayanan={snapshot.dataLayanan}
              jenisLayanan={snapshot.jenisLayanan}
              guestUrl={guestUrl}
              onOpenPosterModal={onOpenPosterModal}
              onEditQrLink={() => setActiveTab('qrcode')}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'records' && (
            <RecordsTab
              dataLayanan={snapshot.dataLayanan}
              jenisLayanan={snapshot.jenisLayanan}
              onRefresh={onRefresh}
              onLocalStatusChange={onLocalStatusChange}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'qrcode' && (
            <QrCodeTab
              pengaturan={snapshot.pengaturan}
              defaultGuestUrl={defaultGuestUrl}
              activeGuestUrl={guestUrl}
              onSaved={onAppearanceSaved}
              onOpenPosterModal={onOpenPosterModal}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'services' && (
            <ServicesTab
              jenisLayanan={snapshot.jenisLayanan}
              dataLayanan={snapshot.dataLayanan}
              onRefresh={onRefresh}
              onOpenIntegration={() => setActiveTab('integration')}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'admins' && (
            <AdminsTab
              admins={snapshot.admins}
              currentAdmin={admin}
              onRefresh={onRefresh}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'appearance' && (
            <AppearanceTab
              pengaturan={snapshot.pengaturan}
              onSaved={onAppearanceSaved}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'sync' && (
            <SyncTab
              snapshot={snapshot}
              connectionMode={connectionMode}
              lastSyncedAt={lastSyncedAt}
              realtimeEnabled={realtimeEnabled}
              onToggleRealtime={onToggleRealtime}
              onSyncedSnapshot={onConnectedSnapshot}
              onOpenIntegration={() => setActiveTab('integration')}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'integration' && (
            <IntegrationTab
              connectionMode={connectionMode}
              spreadsheetUrl={snapshot.spreadsheetUrl || ''}
              jenisLayanan={snapshot.jenisLayanan}
              onConnectedSnapshot={onConnectedSnapshot}
              onNotify={onNotify}
            />
          )}
        </main>
      </div>
    </div>
  );
}
