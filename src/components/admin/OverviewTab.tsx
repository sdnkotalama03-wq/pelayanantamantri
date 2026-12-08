import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Layers,
  Pencil,
  Printer,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DataLayanan, JenisLayanan } from '../../types';

interface OverviewTabProps {
  dataLayanan: DataLayanan[];
  jenisLayanan: JenisLayanan[];
  guestUrl: string;
  onOpenPosterModal: () => void;
  onEditQrLink: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

function extractDateKey(waktu: string): string {
  if (!waktu) return '';
  const match = waktu.match(/(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(waktu);
  if (!Number.isNaN(parsed.getTime())) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
  }
  return '';
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[monthIdx] || parts[1]}`;
}

export function OverviewTab({
  dataLayanan,
  jenisLayanan,
  guestUrl,
  onOpenPosterModal,
  onEditQrLink,
  onNotify,
}: OverviewTabProps) {
  const [copied, setCopied] = useState(false);

  const todayIso = useMemo(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }, []);

  const stats = useMemo(() => {
    const total = dataLayanan.length;
    const hariIni = dataLayanan.filter((d) => extractDateKey(d.Waktu) === todayIso).length;
    const menunggu = dataLayanan.filter(
      (d) => d.Status === 'Menunggu' || d.Status === 'Diproses'
    ).length;
    const selesai = dataLayanan.filter((d) => d.Status === 'Selesai').length;
    return { total, hariIni, menunggu, selesai };
  }, [dataLayanan, todayIso]);

  const serviceChartData = useMemo(() => {
    const counts = new Map<string, number>();
    jenisLayanan.forEach((j) => counts.set(j.Nama_Layanan, 0));
    dataLayanan.forEach((d) => {
      const key = d.Jenis_Layanan || 'Layanan Lainnya';
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([name, jumlah]) => ({
        name,
        shortName: name.length > 26 ? `${name.slice(0, 24)}...` : name,
        jumlah,
      }))
      .filter((item) => item.jumlah > 0)
      .sort((a, b) => b.jumlah - a.jumlah)
      .slice(0, 10);
  }, [dataLayanan, jenisLayanan]);

  const trendChartData = useMemo(() => {
    const counts = new Map<string, number>();
    dataLayanan.forEach((d) => {
      const dateKey = extractDateKey(d.Waktu);
      if (dateKey) {
        counts.set(dateKey, (counts.get(dateKey) || 0) + 1);
      }
    });

    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([iso, kunjungan]) => ({
        tanggal: formatShortDate(iso),
        iso,
        kunjungan,
      }));
  }, [dataLayanan]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(guestUrl);
      setCopied(true);
      onNotify('success', 'Link Tamu Disalin', 'Tautan siap dibagikan ke pengunjung sekolah.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('error', 'Gagal Menyalin', 'Salin alamat tautan secara manual.');
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Total Layanan</p>
            <Layers className="h-4 w-4 text-navy-800" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {stats.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">Seluruh permohonan tercatat</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Layanan Hari Ini</p>
            <CalendarCheck className="h-4 w-4 text-sky-700" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {stats.hariIni}
          </p>
          <p className="mt-1 text-xs text-slate-500">Kunjungan tanggal {formatShortDate(todayIso)}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Menunggu Diproses</p>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-amber-700 tabular-nums">
            {stats.menunggu}
          </p>
          <p className="mt-1 text-xs text-slate-500">Berstatus Menunggu atau Diproses</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Layanan Selesai</p>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {stats.selesai}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.total > 0
              ? `${Math.round((stats.selesai / stats.total) * 100)}% tingkat penyelesaian`
              : 'Belum ada layanan selesai'}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Bar Chart: Jumlah Pengguna Berdasarkan Jenis Layanan */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-7">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Distribusi Jenis Layanan
            </h2>
            <p className="text-xs text-slate-500">
              Jumlah pengguna layanan berdasarkan kategori keperluan (10 teratas)
            </p>
          </div>

          {serviceChartData.length === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
              Belum ada data kunjungan untuk ditampilkan pada grafik.
            </div>
          ) : (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={serviceChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={165}
                    tick={{ fill: '#1E293B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${value} pemohon`, 'Jumlah']}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.name ? String(payload[0].payload.name) : ''
                    }
                  />
                  <Bar
                    dataKey="jumlah"
                    fill="#0B1B36"
                    radius={[0, 6, 6, 0]}
                    barSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Area Chart: Tren Kunjungan Layanan per Tanggal */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Tren Kunjungan Harian
            </h2>
            <p className="text-xs text-slate-500">
              Pergerakan jumlah layanan tamu berdasarkan tanggal kunjungan
            </p>
          </div>

          {trendChartData.length === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
              Belum ada data tanggal kunjungan.
            </div>
          ) : (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={trendChartData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="tamantriTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C8922A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#C8922A" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="tanggal"
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${value} layanan`, 'Kunjungan']}
                  />
                  <Area
                    type="monotone"
                    dataKey="kunjungan"
                    stroke="#C8922A"
                    strokeWidth={2.5}
                    fill="url(#tamantriTrendFill)"
                    activeDot={{ r: 5, fill: '#0B1B36', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Kartu QR Code Akses Cepat Tamu */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-center">
          <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
            <QRCodeSVG
              value={guestUrl}
              size={148}
              level="H"
              fgColor="#0B1B36"
              bgColor="#FFFFFF"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold text-slate-900">
              QR Code Akses Cepat Tamu
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
              Tempelkan poster QR Code ini di meja resepsionis, gerbang sekolah, atau ruang tunggu tata usaha. Pengunjung yang memindai QR Code akan langsung diarahkan ke formulir Portal Tamu tanpa perlu memasukkan kata sandi.
            </p>

            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2">
              <p className="truncate font-mono text-xs text-slate-700" title={guestUrl}>
                {guestUrl}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4 text-slate-600" />
                )}
                <span>{copied ? 'Tautan Tersalin' : 'Salin Link Tamu'}</span>
              </button>

              <button
                type="button"
                onClick={onEditQrLink}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                <Pencil className="h-3.5 w-3.5 text-amber-700" />
                <span>Edit Link QR</span>
              </button>

              <button
                type="button"
                onClick={onOpenPosterModal}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
              >
                <Printer className="h-4 w-4 text-amber-300" />
                <span>Cetak Poster QR Code</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
