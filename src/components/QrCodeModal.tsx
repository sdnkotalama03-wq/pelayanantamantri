import { useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Printer, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { DEFAULT_LOGO_URL } from '../data/defaults';
import type { PengaturanTampilan } from '../types';
import { printHtmlDocument } from '../utils/printTicket';

interface QrCodeModalProps {
  open: boolean;
  onClose: () => void;
  pengaturan: PengaturanTampilan;
  guestUrl: string;
  onOpenGuestPortal: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
  posterMode?: boolean;
}

export function QrCodeModal({
  open,
  onClose,
  pengaturan,
  guestUrl,
  onOpenGuestPortal,
  onNotify,
  posterMode = false,
}: QrCodeModalProps) {
  const [copied, setCopied] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(guestUrl);
      setCopied(true);
      onNotify('success', 'Tautan Berhasil Disalin', 'Tautan Portal Tamu siap dibagikan.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('error', 'Gagal Menyalin', 'Silakan salin alamat tautan secara manual.');
    }
  };

  const logoSrc = logoError ? DEFAULT_LOGO_URL : pengaturan.logo_url || DEFAULT_LOGO_URL;

  const handlePrint = () => {
    const svgHtml = qrContainerRef.current?.innerHTML || '';
    const absLogo = /^https?:\/\//i.test(logoSrc)
      ? logoSrc
      : `${window.location.origin}${logoSrc.startsWith('/') ? '' : '/'}${logoSrc}`;

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Poster QR Code Tamu - ${pengaturan.judul}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      background: #fff;
      color: #0f172a;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .poster {
      max-width: 540px;
      margin: 12px auto;
      border-radius: 20px;
      overflow: hidden;
      background: #0b1b36;
      color: #ffffff;
      text-align: center;
      padding: 40px 32px;
      border: 3px solid #dda943;
    }
    .logo {
      width: 92px;
      height: 92px;
      margin: 0 auto 16px;
      background: #ffffff;
      border-radius: 16px;
      padding: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .logo img { max-width: 100%; max-height: 100%; object-fit: contain; }
    .kicker { color: #fcd34d; font-size: 13px; font-weight: 700; letter-spacing: 0.04em; }
    h1 { margin: 8px 0 6px; font-size: 24px; line-height: 1.25; }
    .sub { margin: 0 0 24px; font-size: 13px; color: #e2e8f0; }
    .qr-box {
      display: inline-block;
      background: #ffffff;
      padding: 20px;
      border-radius: 18px;
      margin: 8px 0 22px;
    }
    .cta { font-size: 18px; font-weight: 700; color: #fcd34d; margin: 0 0 8px; }
    .note { font-size: 13px; color: #e2e8f0; line-height: 1.5; margin: 0; }
    .url {
      margin-top: 18px;
      padding: 10px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #f8fafc;
      color: #0f172a;
      font-family: "Courier New", monospace;
      font-size: 11px;
      word-break: break-all;
      max-width: 540px;
      margin-left: auto;
      margin-right: auto;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="poster">
    <div class="logo"><img src="${absLogo}" alt="Logo Sekolah" /></div>
    <div class="kicker">PELAYANAN TERPADU SATU PINTU</div>
    <h1>${pengaturan.judul}</h1>
    <p class="sub">${pengaturan.subjudul}</p>
    <div class="qr-box">${svgHtml}</div>
    <p class="cta">Pindai QR Code di Atas</p>
    <p class="note">Arahkan kamera ponsel Anda untuk mengisi formulir layanan tamu atau melacak status laporan tanpa kata sandi.</p>
  </div>
  <div class="url">${guestUrl}</div>
</body>
</html>`;

    printHtmlDocument(html);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="qr-modal-title" className="text-base font-bold text-slate-900">
              {posterMode ? 'Pratinjau Poster QR Code Tamu' : 'QR Code Akses Portal Tamu'}
            </h2>
            <p className="text-xs text-slate-500">
              Pindai dengan kamera ponsel untuk langsung mengisi buku layanan tamu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal QR Code"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable Poster Area */}
        <div id="tamantri-print-area" className="bg-white p-6 sm:p-8">
          <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-slate-200 bg-gradient-to-b from-navy-900 via-navy-900 to-navy-800 px-6 py-7 text-center text-white">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-xl bg-white p-1.5 shadow-md ring-2 ring-amber-400/60">
              <img
                src={logoSrc}
                alt="Logo Sekolah"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain"
              />
            </div>

            <p className="text-xs font-semibold tracking-wide text-amber-300">
              Pelayanan Terpadu Satu Pintu
            </p>
            <h3 className="mt-1 text-balance text-lg font-bold leading-snug text-white">
              {pengaturan.judul}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">{pengaturan.subjudul}</p>

            <div ref={qrContainerRef} className="my-5 rounded-2xl bg-white p-4 shadow-lg">
              <QRCodeSVG
                value={guestUrl}
                size={216}
                level="H"
                includeMargin={false}
                fgColor="#0B1B36"
                bgColor="#FFFFFF"
              />
            </div>

            <p className="text-sm font-semibold text-amber-300">Pindai QR Code di Atas</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              Arahkan kamera ponsel Anda untuk mengisi formulir layanan tamu secara langsung tanpa kata sandi.
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-center">
            <p className="text-[11px] font-medium text-slate-500">Alamat Tautan Langsung Portal Tamu</p>
            <p className="mt-0.5 break-all font-mono text-xs text-slate-800">{guestUrl}</p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4 text-slate-600" />
              )}
              <span>{copied ? 'Tersalin' : 'Salin Link Tamu'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800 whitespace-nowrap shrink-0"
            >
              <Printer className="h-4 w-4 text-amber-300" />
              <span>Cetak Poster QR</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenGuestPortal();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-slate-200/70 whitespace-nowrap shrink-0"
          >
            <span>Buka Portal Tamu</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
