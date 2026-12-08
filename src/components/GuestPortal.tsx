import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileSearch,
  Loader2,
  PlusCircle,
  Printer,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import { DEFAULT_LOGO_URL } from '../data/defaults';
import { submitGuestLayanan } from '../services/database';
import type {
  ConnectionMode,
  DataLayanan,
  JenisLayanan,
  PengaturanTampilan,
} from '../types';
import { downloadTicketAsPng, printGuestTicket } from '../utils/printTicket';
import { ConnectionBadge } from './ConnectionBadge';

interface GuestPortalProps {
  pengaturan: PengaturanTampilan;
  jenisLayanan: JenisLayanan[];
  dataLayanan: DataLayanan[];
  connectionMode: ConnectionMode;
  syncing: boolean;
  onRefresh: () => Promise<void>;
  onBackHome: () => void;
  onSubmitted: (record: DataLayanan) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type GuestTab = 'form' | 'tracing';
type TraceSource = 'ticket' | 'name';

function StatusTimeline({ status }: { status: DataLayanan['Status'] }) {
  const stepIndex = status === 'Selesai' ? 2 : status === 'Diproses' ? 1 : 0;
  const steps = [
    { label: 'Menunggu', desc: 'Laporan diterima' },
    { label: 'Diproses', desc: 'Ditangani petugas' },
    { label: 'Selesai', desc: 'Layanan tuntas' },
  ];

  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {steps.map((step, idx) => {
        const isReached = idx <= stepIndex;
        const isCurrent = idx === stepIndex;
        return (
          <div
            key={step.label}
            className={`rounded-lg border px-3 py-2.5 text-center transition-colors ${
              isCurrent
                ? step.label === 'Selesai'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : step.label === 'Diproses'
                    ? 'border-sky-300 bg-sky-50 text-sky-900'
                    : 'border-amber-300 bg-amber-50 text-amber-900'
                : isReached
                  ? 'border-slate-200 bg-slate-100 text-slate-800'
                  : 'border-slate-200 bg-white text-slate-400'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold">
              {isReached ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Clock className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{step.label}</span>
            </div>
            <p className="mt-0.5 text-[11px] opacity-85">{step.desc}</p>
          </div>
        );
      })}
    </div>
  );
}

export function GuestPortal({
  pengaturan,
  jenisLayanan,
  dataLayanan,
  connectionMode,
  syncing,
  onRefresh,
  onBackHome,
  onSubmitted,
  onNotify,
}: GuestPortalProps) {
  const activeServices = jenisLayanan.filter(
    (j) => !j.Status || j.Status.toLowerCase() !== 'nonaktif'
  );

  const [activeTab, setActiveTab] = useState<GuestTab>('form');

  // Form states
  const [nama, setNama] = useState('');
  const [alamat, setAlamat] = useState('');
  const [noHp, setNoHp] = useState('');
  const [selectedService, setSelectedService] = useState(
    activeServices[0]?.Nama_Layanan || ''
  );
  const [tujuan, setTujuan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<DataLayanan | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  // Tracing states
  const [traceSource, setTraceSource] = useState<TraceSource>('ticket');
  const [traceQuery, setTraceQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const logoSrc = logoError ? DEFAULT_LOGO_URL : pengaturan.logo_url || DEFAULT_LOGO_URL;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const serviceChoice = selectedService || activeServices[0]?.Nama_Layanan || 'Layanan Lainnya';

    if (!nama.trim() || !alamat.trim() || !tujuan.trim()) {
      onNotify(
        'error',
        'Data Belum Lengkap',
        'Mohon lengkapi Nama Lengkap, Alamat Lengkap, dan Tujuan Layanan.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const record = await submitGuestLayanan({
        nama,
        alamat,
        noHp,
        jenisLayanan: serviceChoice,
        tujuan,
      });
      setSubmittedRecord(record);
      onSubmitted(record);
      onNotify(
        'success',
        'Layanan Berhasil Dikirim',
        `Nomor tiket Anda adalah ${record.ID_Tiket}.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Menyimpan Layanan',
        err instanceof Error ? err.message : 'Silakan periksa koneksi internet Anda dan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setNama('');
    setAlamat('');
    setNoHp('');
    setSelectedService(activeServices[0]?.Nama_Layanan || '');
    setTujuan('');
    setSubmittedRecord(null);
  };

  const handlePrintTicket = (record: DataLayanan) => {
    const ok = printGuestTicket(record, pengaturan);
    if (ok) {
      onNotify(
        'info',
        'Membuka Dialog Cetak',
        'Jika dialog cetak dibatasi oleh peramban, gunakan tombol "Unduh Bukti (.PNG)".'
      );
    } else {
      onNotify(
        'error',
        'Dialog Cetak Tidak Tersedia',
        'Silakan gunakan tombol "Unduh Bukti (.PNG)" untuk menyimpan tiket layanan.'
      );
    }
  };

  const handleDownloadPng = async (record: DataLayanan) => {
    setDownloadingId(record.ID_Tiket);
    try {
      await downloadTicketAsPng(record, pengaturan);
      onNotify(
        'success',
        'Bukti Tiket Diunduh',
        `Gambar tiket ${record.ID_Tiket}.png berhasil disimpan.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal Mengunduh Tiket',
        err instanceof Error ? err.message : 'Silakan coba kembali.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleTraceThisTicket = (ticketId: string) => {
    setTraceSource('ticket');
    setTraceQuery(ticketId);
    setHasSearched(true);
    setActiveTab('tracing');
  };

  const handleTraceSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!traceQuery.trim()) {
      onNotify(
        'info',
        'Masukkan Kata Kunci',
        traceSource === 'ticket'
          ? 'Ketikkan Nomor Laporan / Tiket untuk melacak status.'
          : 'Ketikkan Nama Pelapor untuk melacak status.'
      );
      return;
    }
    setHasSearched(true);
    if (connectionMode === 'spreadsheet') {
      await onRefresh();
    }
  };

  const traceResults = useMemo(() => {
    const q = traceQuery.trim().toLowerCase();
    if (!q) return [];
    return dataLayanan.filter((item) => {
      if (traceSource === 'ticket') {
        return item.ID_Tiket.toLowerCase().includes(q);
      }
      return item.Nama_Lengkap.toLowerCase().includes(q);
    });
  }, [dataLayanan, traceQuery, traceSource]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Institutional Header */}
      <header className="no-print border-b border-slate-200 bg-navy-900 text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white p-1 ring-1 ring-amber-400/50">
              <img
                src={logoSrc}
                alt="Logo Sekolah"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-white sm:text-base">
                {pengaturan.judul}
              </p>
              <p className="truncate text-xs text-amber-300">Portal Layanan Tamu</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Beranda</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Guest Navigation Switcher: Formulir vs Tracing Laporan */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('form')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'form'
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <ClipboardList
                className={`h-4 w-4 ${activeTab === 'form' ? 'text-amber-300' : 'text-slate-500'}`}
              />
              <span>Formulir Layanan Tamu</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('tracing')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'tracing'
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <FileSearch
                className={`h-4 w-4 ${activeTab === 'tracing' ? 'text-amber-300' : 'text-slate-500'}`}
              />
              <span>Tracing / Lacak Laporan</span>
            </button>
          </div>

          <ConnectionBadge mode={connectionMode} variant="light" />
        </div>

        {activeTab === 'tracing' ? (
          /* Tracing / Report Tracking Panel */
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                    Tracing &amp; Pelacakan Laporan Layanan
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Pantau perkembangan permohonan Anda secara langsung menggunakan Nomor Laporan/Tiket dari formulir layanan tamu atau Nama Pelapor.
                  </p>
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
                  <span>{syncing ? 'Menyegarkan...' : 'Segarkan Status'}</span>
                </button>
              </div>

              {/* Search Source Selector */}
              <div className="mt-5">
                <p className="text-xs font-semibold text-slate-700">Pilih Sumber Pencarian</p>
                <div className="mt-2 inline-flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTraceSource('ticket');
                      setHasSearched(false);
                    }}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      traceSource === 'ticket'
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Nomor Laporan / Tiket
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTraceSource('name');
                      setHasSearched(false);
                    }}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      traceSource === 'name'
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Nama Pelapor
                  </button>
                </div>
              </div>

              {/* Search Input Form */}
              <form onSubmit={handleTraceSearchSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={traceQuery}
                    onChange={(e) => {
                      setTraceQuery(e.target.value);
                      if (e.target.value.trim()) setHasSearched(true);
                    }}
                    placeholder={
                      traceSource === 'ticket'
                        ? 'Masukkan Nomor Tiket (contoh: TM-2026-0008)'
                        : 'Masukkan Nama Lengkap Pelapor (contoh: Siti Rahmawati)'
                    }
                    className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={syncing}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {syncing ? (
                    <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                  ) : (
                    <Search className="h-4 w-4 text-amber-300" />
                  )}
                  <span>Lacak Laporan</span>
                </button>
              </form>
            </div>

            {/* Search Results */}
            {hasSearched && traceQuery.trim() !== '' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <p className="text-xs font-semibold text-slate-600 tabular-nums">
                    Ditemukan {traceResults.length} laporan untuk{' '}
                    {traceSource === 'ticket' ? 'Nomor Laporan' : 'Nama Pelapor'}{' '}
                    <span className="font-mono text-slate-900">&ldquo;{traceQuery.trim()}&rdquo;</span>
                  </p>
                </div>

                {traceResults.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      Laporan Tidak Ditemukan
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Periksa kembali penulisan{' '}
                      {traceSource === 'ticket' ? 'Nomor Tiket / Laporan' : 'Nama Pelapor'} Anda, atau tekan tombol &ldquo;Segarkan Status&rdquo; untuk memuat data terbaru.
                    </p>
                  </div>
                ) : (
                  traceResults.map((item) => {
                    const isDownloading = downloadingId === item.ID_Tiket;
                    return (
                      <div
                        key={item.ID_Tiket}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                          <div>
                            <p className="text-[11px] font-semibold text-slate-500">
                              Nomor Laporan / Tiket
                            </p>
                            <p className="mt-0.5 font-mono text-lg font-bold text-navy-900 tabular-nums">
                              {item.ID_Tiket}
                            </p>
                            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                              Diajukan: {item.Waktu}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handlePrintTicket(item)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span>Cetak</span>
                            </button>
                            <button
                              type="button"
                              disabled={isDownloading}
                              onClick={() => {
                                void handleDownloadPng(item);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                            >
                              {isDownloading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
                              ) : (
                                <Download className="h-3.5 w-3.5 text-amber-300" />
                              )}
                              <span>Unduh PNG</span>
                            </button>
                          </div>
                        </div>

                        <StatusTimeline status={item.Status} />

                        <dl className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
                          <div>
                            <dt className="font-medium text-slate-500">Nama Pelapor</dt>
                            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                              {item.Nama_Lengkap}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-medium text-slate-500">Jenis Layanan</dt>
                            <dd className="mt-0.5 text-sm font-semibold text-navy-900">
                              {item.Jenis_Layanan}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-medium text-slate-500">Alamat / Instansi</dt>
                            <dd className="mt-0.5 text-slate-700">{item.Alamat}</dd>
                          </div>
                          <div>
                            <dt className="font-medium text-slate-500">Tujuan &amp; Keterangan</dt>
                            <dd className="mt-0.5 leading-relaxed text-slate-700">{item.Tujuan}</dd>
                          </div>
                        </dl>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        ) : submittedRecord ? (
          /* Confirmation Receipt Card */
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div id="tamantri-print-area" className="p-6 sm:p-8">
              <div className="flex flex-col items-center border-b border-slate-200 pb-6 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                  Permohonan Layanan Tercatat
                </h1>
                <p className="mt-1.5 max-w-md text-sm text-slate-600">
                  Terima kasih telah menggunakan layanan terpadu kami. Mohon simpan atau cetak nomor tiket di bawah ini untuk melacak status layanan Anda.
                </p>

                <div className="mt-5 w-full max-w-sm rounded-xl border border-navy-900/15 bg-navy-900 px-5 py-4 text-white">
                  <p className="text-xs font-medium text-amber-300">Nomor Tiket / Laporan</p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-white tabular-nums">
                    {submittedRecord.ID_Tiket}
                  </p>
                  <p className="mt-1.5 font-mono text-xs text-slate-300 tabular-nums">
                    {submittedRecord.Waktu}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="text-xs font-semibold tracking-wide text-slate-500">
                  Ringkasan Data Tamu
                </h2>
                <dl className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-xs font-medium text-slate-500">Nama Lengkap</dt>
                    <dd className="text-sm font-semibold text-slate-900 sm:col-span-2">
                      {submittedRecord.Nama_Lengkap}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-xs font-medium text-slate-500">Alamat Lengkap</dt>
                    <dd className="text-sm text-slate-800 sm:col-span-2">
                      {submittedRecord.Alamat}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-xs font-medium text-slate-500">Nomor HP / WhatsApp</dt>
                    <dd className="font-mono text-sm text-slate-800 tabular-nums sm:col-span-2">
                      {submittedRecord.No_HP}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-xs font-medium text-slate-500">Jenis Keperluan</dt>
                    <dd className="text-sm font-semibold text-navy-900 sm:col-span-2">
                      {submittedRecord.Jenis_Layanan}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-xs font-medium text-slate-500">Tujuan &amp; Keterangan</dt>
                    <dd className="text-sm leading-relaxed text-slate-800 sm:col-span-2">
                      {submittedRecord.Tujuan}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-xs font-medium text-slate-500">Status Antrean</dt>
                    <dd className="text-sm font-semibold text-amber-700 sm:col-span-2">
                      {submittedRecord.Status}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:px-8">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintTicket(submittedRecord)}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
                >
                  <Printer className="h-4 w-4 text-amber-300" />
                  <span>Cetak Bukti Tiket</span>
                </button>

                <button
                  type="button"
                  disabled={downloadingId === submittedRecord.ID_Tiket}
                  onClick={() => {
                    void handleDownloadPng(submittedRecord);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-navy-900/20 bg-white px-4 py-2.5 text-xs font-semibold text-navy-900 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {downloadingId === submittedRecord.ID_Tiket ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>Unduh Bukti (.PNG)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTraceThisTicket(submittedRecord.ID_Tiket)}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0"
                >
                  <FileSearch className="h-4 w-4 text-amber-700" />
                  <span>Lacak Status</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Isi Layanan Baru</span>
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Beranda</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Guest Service Submission Form */
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-5 sm:px-8">
              <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                Formulir Layanan Tamu
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Silakan lengkapi data kunjungan dan keperluan Anda agar petugas dapat melayani dengan cepat dan tepat.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6 sm:px-8 sm:py-7">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="guest-nama"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Nama Lengkap <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="guest-nama"
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Masukkan nama lengkap Anda"
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="guest-alamat"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Alamat Lengkap / Asal Instansi <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="guest-alamat"
                    type="text"
                    required
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    placeholder="Contoh: Jl. Kebalen Wetan No. 14, Kotalama, Kota Malang"
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guest-hp"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Nomor HP / WhatsApp{' '}
                    <span className="font-normal text-slate-400">(Opsional)</span>
                  </label>
                  <input
                    id="guest-hp"
                    type="tel"
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guest-jenis"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Jenis Keperluan / Layanan <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="guest-jenis"
                    required
                    value={selectedService || activeServices[0]?.Nama_Layanan || ''}
                    onChange={(e) => setSelectedService(e.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
                  >
                    {activeServices.map((item) => (
                      <option key={item.ID} value={item.Nama_Layanan}>
                        {item.Nama_Layanan}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="guest-tujuan"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Tujuan &amp; Keterangan Detail <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="guest-tujuan"
                    required
                    rows={4}
                    value={tujuan}
                    onChange={(e) => setTujuan(e.target.value)}
                    placeholder="Uraikan keperluan atau keterangan tambahan agar petugas dapat menyiapkan berkas atau informasi yang dibutuhkan"
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-800/15"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                <p className="text-xs text-slate-500">
                  Kolom bertanda <span className="font-semibold text-rose-600">*</span> wajib diisi.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto whitespace-nowrap shrink-0"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                      <span>Menyimpan Data...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 text-amber-300" />
                      <span>Kirim Layanan</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
