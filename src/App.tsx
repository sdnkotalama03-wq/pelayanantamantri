import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLogin } from './components/AdminLogin';
import { GuestPortal } from './components/GuestPortal';
import { LandingPage } from './components/LandingPage';
import { QrCodeModal } from './components/QrCodeModal';
import { ToastContainer } from './components/ToastContainer';
import {
  DEFAULT_JENIS_LAYANAN,
  DEFAULT_PENGATURAN,
} from './data/defaults';
import {
  DEFAULT_APPS_SCRIPT_URL,
  fetchDatabase,
  getConnectionMode,
  getStoredAppsScriptUrl,
  loadRuntimeConfig,
  syncAppsScriptUrlFromLocation,
} from './services/database';
import type {
  AdminUser,
  ConnectionMode,
  DataLayanan,
  DatabaseSnapshot,
  PengaturanTampilan,
  ServiceStatus,
  ToastMessage,
  ToastType,
} from './types';

type AppView = 'landing' | 'guest' | 'admin-login' | 'admin-dashboard';

const SESSION_ADMIN_KEY = 'tamantri_admin_session';

function readInitialView(): AppView {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode')?.toLowerCase() === 'tamu') {
      return 'guest';
    }
    const savedAdmin = sessionStorage.getItem(SESSION_ADMIN_KEY);
    if (savedAdmin && params.get('mode')?.toLowerCase() === 'admin') {
      return 'admin-dashboard';
    }
  } catch {
    // Fallback to landing
  }
  return 'landing';
}

function readStoredAdminSession(): AdminUser | null {
  try {
    const raw = sessionStorage.getItem(SESSION_ADMIN_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export default function App() {
  const [view, setView] = useState<AppView>(readInitialView);
  const [loggedInAdmin, setLoggedInAdmin] = useState<AdminUser | null>(readStoredAdminSession);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>(() => {
    syncAppsScriptUrlFromLocation();
    return getConnectionMode();
  });
  const [initialLoading, setInitialLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [realtimeEnabled, setRealtimeEnabled] = useState(true);

  const [snapshot, setSnapshot] = useState<DatabaseSnapshot>({
    pengaturan: DEFAULT_PENGATURAN,
    jenisLayanan: DEFAULT_JENIS_LAYANAN,
    dataLayanan: [],
    admins: [],
    spreadsheetUrl: '',
  });

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrPosterMode, setQrPosterMode] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const defaultGuestUrl = useMemo(() => {
    const base = `${window.location.origin}${window.location.pathname}?mode=tamu`;
    const activeApi = getStoredAppsScriptUrl();
    if (connectionMode === 'spreadsheet' && activeApi && activeApi !== DEFAULT_APPS_SCRIPT_URL) {
      return `${base}&api=${encodeURIComponent(activeApi)}`;
    }
    return base;
  }, [connectionMode]);

  const guestUrl = useMemo(() => {
    const custom = snapshot.pengaturan.qr_guest_url?.trim();
    return custom || defaultGuestUrl;
  }, [snapshot.pengaturan.qr_guest_url, defaultGuestUrl]);

  const notify = useCallback((type: ToastType, title: string, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadDatabase = useCallback(
    async (silent = false) => {
      setSyncing(true);
      try {
        const data = await fetchDatabase();
        setSnapshot(data);
        setConnectionMode(getConnectionMode());
        setLastSyncedAt(
          new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
        if (data.pengaturan.judul) {
          document.title = data.pengaturan.judul;
        }
      } catch (err) {
        if (!silent) {
          notify(
            'error',
            'Gagal Memuat Database',
            err instanceof Error
              ? err.message
              : 'Pastikan URL Google Apps Script sudah benar atau periksa koneksi internet.'
          );
        }
      } finally {
        setSyncing(false);
        setInitialLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      await loadRuntimeConfig();
      syncAppsScriptUrlFromLocation();
      if (!active) return;
      setConnectionMode(getConnectionMode());
      await loadDatabase(false);
    })();
    return () => {
      active = false;
    };
  }, [loadDatabase]);

  // Online real-time two-way sync every 10 seconds + on focus / reconnect
  useEffect(() => {
    if (connectionMode !== 'spreadsheet' || !realtimeEnabled) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void loadDatabase(true);
      }
    }, 10000);

    const handleResumeSync = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void loadDatabase(true);
      }
    };

    window.addEventListener('focus', handleResumeSync);
    window.addEventListener('online', handleResumeSync);
    document.addEventListener('visibilitychange', handleResumeSync);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleResumeSync);
      window.removeEventListener('online', handleResumeSync);
      document.removeEventListener('visibilitychange', handleResumeSync);
    };
  }, [connectionMode, realtimeEnabled, loadDatabase]);

  // Listen to browser URL popstate for ?mode=tamu auto-routing
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode')?.toLowerCase() === 'tamu') {
        setView('guest');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateHome = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('mode');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API restrictions
    }
    setView('landing');
  };

  const navigateGuest = () => {
    setView('guest');
  };

  const navigateAdmin = () => {
    if (loggedInAdmin) {
      setView('admin-dashboard');
    } else {
      setView('admin-login');
    }
  };

  const handleLoginSuccess = (admin: AdminUser) => {
    setLoggedInAdmin(admin);
    try {
      sessionStorage.setItem(SESSION_ADMIN_KEY, JSON.stringify(admin));
    } catch {
      // Ignore storage errors
    }
    setView('admin-dashboard');
    void loadDatabase(true);
  };

  const handleLogout = () => {
    setLoggedInAdmin(null);
    try {
      sessionStorage.removeItem(SESSION_ADMIN_KEY);
    } catch {
      // Ignore storage errors
    }
    notify('info', 'Berhasil Keluar', 'Sesi admin telah diakhiri.');
    navigateHome();
  };

  const handleGuestSubmitted = (record: DataLayanan) => {
    setSnapshot((prev) => ({
      ...prev,
      dataLayanan: [record, ...prev.dataLayanan],
    }));
    if (connectionMode === 'spreadsheet') {
      void loadDatabase(true);
    }
  };

  const handleLocalStatusChange = (idTiket: string, statusBaru: ServiceStatus) => {
    setSnapshot((prev) => ({
      ...prev,
      dataLayanan: prev.dataLayanan.map((row) =>
        row.ID_Tiket === idTiket ? { ...row, Status: statusBaru } : row
      ),
    }));
    if (connectionMode === 'spreadsheet') {
      void loadDatabase(true);
    }
  };

  const handleAppearanceSaved = (next: PengaturanTampilan) => {
    setSnapshot((prev) => ({
      ...prev,
      pengaturan: next,
    }));
    document.title = next.judul;
    if (connectionMode === 'spreadsheet') {
      void loadDatabase(true);
    }
  };

  const handleConnectedSnapshot = (next: DatabaseSnapshot) => {
    setSnapshot(next);
    setConnectionMode(getConnectionMode());
    setLastSyncedAt(
      new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    if (next.pengaturan.judul) {
      document.title = next.pengaturan.judul;
    }
  };

  const openQrModal = (poster = false) => {
    setQrPosterMode(poster);
    setQrModalOpen(true);
  };

  if (initialLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 px-6 text-center text-white">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        <p className="mt-4 font-display text-base font-bold text-white">
          Memuat Database Layanan Terintegrasi Tamantri
        </p>
        <p className="mt-1 text-xs text-slate-300">
          Menyiapkan layanan dan sinkronisasi data...
        </p>
      </div>
    );
  }

  return (
    <>
      {view === 'landing' && (
        <LandingPage
          pengaturan={snapshot.pengaturan}
          connectionMode={connectionMode}
          totalServicesCount={snapshot.jenisLayanan.length}
          onOpenGuest={navigateGuest}
          onOpenAdminLogin={navigateAdmin}
          onOpenQrModal={() => openQrModal(false)}
        />
      )}

      {view === 'guest' && (
        <GuestPortal
          pengaturan={snapshot.pengaturan}
          jenisLayanan={snapshot.jenisLayanan}
          dataLayanan={snapshot.dataLayanan}
          connectionMode={connectionMode}
          syncing={syncing}
          onRefresh={() => loadDatabase(false)}
          onBackHome={navigateHome}
          onSubmitted={handleGuestSubmitted}
          onNotify={notify}
        />
      )}

      {view === 'admin-login' && (
        <AdminLogin
          pengaturan={snapshot.pengaturan}
          connectionMode={connectionMode}
          onBackHome={navigateHome}
          onLoginSuccess={handleLoginSuccess}
          onNotify={notify}
        />
      )}

      {view === 'admin-dashboard' && loggedInAdmin && (
        <AdminDashboard
          admin={loggedInAdmin}
          snapshot={snapshot}
          connectionMode={connectionMode}
          defaultGuestUrl={defaultGuestUrl}
          guestUrl={guestUrl}
          syncing={syncing}
          lastSyncedAt={lastSyncedAt}
          realtimeEnabled={realtimeEnabled}
          onToggleRealtime={setRealtimeEnabled}
          onRefresh={() => loadDatabase(false)}
          onLocalStatusChange={handleLocalStatusChange}
          onAppearanceSaved={handleAppearanceSaved}
          onConnectedSnapshot={handleConnectedSnapshot}
          onOpenPosterModal={() => openQrModal(true)}
          onGoHome={navigateHome}
          onLogout={handleLogout}
          onNotify={notify}
        />
      )}

      <QrCodeModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        pengaturan={snapshot.pengaturan}
        guestUrl={guestUrl}
        onOpenGuestPortal={navigateGuest}
        onNotify={notify}
        posterMode={qrPosterMode}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
