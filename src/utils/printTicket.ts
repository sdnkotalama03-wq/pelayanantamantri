import { DEFAULT_LOGO_URL } from '../data/defaults';
import type { DataLayanan, PengaturanTampilan } from '../types';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toAbsoluteUrl(pathOrUrl: string): string {
  const val = (pathOrUrl || '').trim();
  if (!val) return `${window.location.origin}${DEFAULT_LOGO_URL}`;
  if (/^https?:\/\//i.test(val) || val.startsWith('data:')) return val;
  if (val.startsWith('/')) return `${window.location.origin}${val}`;
  return `${window.location.origin}/${val}`;
}

/**
 * Prints an HTML document using an isolated hidden iframe so printing works
 * reliably across desktop browsers and embedded environments without window.open
 * or CSS visibility clipping bugs.
 */
export function printHtmlDocument(html: string): boolean {
  try {
    const existing = document.getElementById('tamantri-hidden-print-frame');
    if (existing) existing.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'tamantri-hidden-print-frame';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';

    document.body.appendChild(iframe);

    const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!frameDoc || !iframe.contentWindow) {
      iframe.remove();
      window.print();
      return true;
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.print();
      } finally {
        setTimeout(() => {
          iframe.remove();
        }, 3000);
      }
    };

    // Wait briefly for images/fonts in iframe to finish loading
    const imgs = Array.from(frameDoc.images || []);
    if (imgs.length === 0) {
      setTimeout(triggerPrint, 180);
    } else {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        setTimeout(triggerPrint, 120);
      };
      let loadedCount = 0;
      imgs.forEach((img) => {
        if (img.complete) {
          loadedCount++;
        } else {
          img.onload = () => {
            loadedCount++;
            if (loadedCount >= imgs.length) done();
          };
          img.onerror = () => {
            loadedCount++;
            if (loadedCount >= imgs.length) done();
          };
        }
      });
      if (loadedCount >= imgs.length) {
        done();
      } else {
        setTimeout(done, 1000);
      }
    }

    return true;
  } catch {
    try {
      window.print();
      return true;
    } catch {
      return false;
    }
  }
}

export function printGuestTicket(
  record: DataLayanan,
  pengaturan: PengaturanTampilan
): boolean {
  const logoSrc = toAbsoluteUrl(pengaturan.logo_url || DEFAULT_LOGO_URL);
  const statusColor =
    record.Status === 'Selesai'
      ? '#065F46'
      : record.Status === 'Diproses'
        ? '#075985'
        : '#92400E';
  const statusBg =
    record.Status === 'Selesai'
      ? '#ECFDF5'
      : record.Status === 'Diproses'
        ? '#F0F9FF'
        : '#FFFBEB';

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Bukti Tiket Layanan - ${escapeHtml(record.ID_Tiket)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      max-width: 680px;
      margin: 0 auto;
      border: 1.5px solid #cbd5e1;
      border-radius: 14px;
      overflow: hidden;
    }
    .header {
      background: #0b1b36;
      color: #ffffff;
      padding: 22px 26px;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-box {
      width: 64px;
      height: 64px;
      background: #ffffff;
      border-radius: 10px;
      padding: 5px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .logo-box img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
    .header-text h1 {
      margin: 0;
      font-size: 18px;
      line-height: 1.25;
      font-weight: 700;
    }
    .header-text p {
      margin: 4px 0 0;
      font-size: 12px;
      color: #fcd34d;
    }
    .ticket-band {
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      padding: 18px 26px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .ticket-label {
      font-size: 11px;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      font-weight: 600;
    }
    .ticket-number {
      font-family: "Courier New", monospace;
      font-size: 24px;
      font-weight: 700;
      color: #0b1b36;
      margin-top: 2px;
    }
    .status-box {
      padding: 6px 14px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      color: ${statusColor};
      background: ${statusBg};
      border: 1px solid ${statusColor}33;
    }
    .body {
      padding: 22px 26px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    tr {
      border-bottom: 1px solid #f1f5f9;
    }
    tr:last-child {
      border-bottom: none;
    }
    th {
      width: 34%;
      text-align: left;
      padding: 11px 8px 11px 0;
      font-size: 12px;
      font-weight: 600;
      color: #475569;
      vertical-align: top;
    }
    td {
      padding: 11px 0;
      font-size: 13px;
      color: #0f172a;
      line-height: 1.5;
      vertical-align: top;
    }
    .footer {
      border-top: 1px dashed #cbd5e1;
      padding: 16px 26px;
      background: #f8fafc;
      font-size: 11px;
      color: #475569;
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="logo-box">
        <img src="${escapeHtml(logoSrc)}" alt="Logo Sekolah" />
      </div>
      <div class="header-text">
        <h1>${escapeHtml(pengaturan.judul)}</h1>
        <p>${escapeHtml(pengaturan.subjudul)}</p>
      </div>
    </div>

    <div class="ticket-band">
      <div>
        <div class="ticket-label">Nomor Tiket / Laporan Layanan</div>
        <div class="ticket-number">${escapeHtml(record.ID_Tiket)}</div>
      </div>
      <div class="status-box">Status: ${escapeHtml(record.Status)}</div>
    </div>

    <div class="body">
      <table>
        <tr>
          <th>Waktu Pengajuan</th>
          <td style="font-family: 'Courier New', monospace;">${escapeHtml(record.Waktu)}</td>
        </tr>
        <tr>
          <th>Nama Lengkap</th>
          <td><strong>${escapeHtml(record.Nama_Lengkap)}</strong></td>
        </tr>
        <tr>
          <th>Alamat / Instansi</th>
          <td>${escapeHtml(record.Alamat)}</td>
        </tr>
        <tr>
          <th>Nomor HP / WhatsApp</th>
          <td style="font-family: 'Courier New', monospace;">${escapeHtml(record.No_HP || '-')}</td>
        </tr>
        <tr>
          <th>Jenis Keperluan</th>
          <td><strong>${escapeHtml(record.Jenis_Layanan)}</strong></td>
        </tr>
        <tr>
          <th>Tujuan & Keterangan</th>
          <td>${escapeHtml(record.Tujuan)}</td>
        </tr>
      </table>
    </div>

    <div class="footer">
      <span>Simpan bukti ini untuk melacak status layanan pada Portal Tamu.</span>
      <span>Dicetak: ${escapeHtml(new Date().toLocaleString('id-ID'))}</span>
    </div>
  </div>
</body>
</html>`;

  return printHtmlDocument(html);
}

/**
 * Generates a crisp PNG image of the service receipt using HTML5 Canvas
 * so mobile and desktop visitors can save/download proof even when no printer is attached.
 */
export async function downloadTicketAsPng(
  record: DataLayanan,
  pengaturan: PengaturanTampilan
): Promise<void> {
  const width = 900;
  const height = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pembuatan gambar tiket.');

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Outer Border
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Header Banner
  ctx.fillStyle = '#0B1B36';
  ctx.fillRect(24, 24, width - 48, 170);

  // Gold accent strip
  ctx.fillStyle = '#DDA943';
  ctx.fillRect(24, 194, width - 48, 6);

  // Draw Logo if loadable
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('logo load failed'));
      img.src = toAbsoluteUrl(pengaturan.logo_url || DEFAULT_LOGO_URL);
    });
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(56, 54, 108, 108, 14);
    ctx.fill();
    ctx.drawImage(img, 64, 62, 92, 92);
  } catch {
    // Skip logo if cross-origin blocked
  }

  // Header Title & Subtitle
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(pengaturan.judul.slice(0, 44), 190, 98);
  ctx.fillStyle = '#FCD34D';
  ctx.font = '500 18px sans-serif';
  ctx.fillText(pengaturan.subjudul.slice(0, 62), 190, 134);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('BUKTI PENDAFTARAN LAYANAN TAMU', 190, 166);

  // Ticket Box
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(56, 228, width - 112, 118);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 228, width - 112, 118);

  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('NOMOR TIKET / LAPORAN', 82, 264);

  ctx.fillStyle = '#0B1B36';
  ctx.font = 'bold 38px monospace';
  ctx.fillText(record.ID_Tiket, 82, 314);

  // Status Pill on Ticket Box
  const statusText = `Status: ${record.Status}`;
  ctx.font = 'bold 18px sans-serif';
  const statusWidth = ctx.measureText(statusText).width + 36;
  const statusX = width - 82 - statusWidth;
  ctx.fillStyle =
    record.Status === 'Selesai'
      ? '#ECFDF5'
      : record.Status === 'Diproses'
        ? '#F0F9FF'
        : '#FFFBEB';
  ctx.beginPath();
  ctx.roundRect(statusX, 266, statusWidth, 44, 10);
  ctx.fill();
  ctx.fillStyle =
    record.Status === 'Selesai'
      ? '#065F46'
      : record.Status === 'Diproses'
        ? '#075985'
        : '#92400E';
  ctx.fillText(statusText, statusX + 18, 294);

  // Detail Rows
  const drawWrapped = (label: string, val: string, yStart: number): number => {
    ctx.fillStyle = '#64748B';
    ctx.font = '600 17px sans-serif';
    ctx.fillText(label, 64, yStart);

    ctx.fillStyle = '#0F172A';
    ctx.font = '500 19px sans-serif';
    const maxW = 510;
    const words = String(val || '-').split(' ');
    let line = '';
    let y = yStart;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, 310, y);
        line = words[i];
        y += 28;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 310, y);

    const nextY = y + 32;
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, nextY - 12);
    ctx.lineTo(width - 64, nextY - 12);
    ctx.stroke();

    return nextY + 18;
  };

  let curY = 400;
  curY = drawWrapped('Waktu Pengajuan', record.Waktu, curY);
  curY = drawWrapped('Nama Lengkap', record.Nama_Lengkap, curY);
  curY = drawWrapped('Alamat / Instansi', record.Alamat, curY);
  curY = drawWrapped('Nomor HP / WA', record.No_HP || '-', curY);
  curY = drawWrapped('Jenis Layanan', record.Jenis_Layanan, curY);
  drawWrapped('Tujuan & Keterangan', record.Tujuan, curY);

  // Footer
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(26, height - 102, width - 52, 76);
  ctx.fillStyle = '#475569';
  ctx.font = '500 16px sans-serif';
  ctx.fillText(
    'Gunakan Nomor Tiket atau Nama Anda pada menu Lacak Laporan untuk memantau status layanan.',
    56,
    height - 58
  );

  const link = document.createElement('a');
  link.download = `tiket-layanan-${record.ID_Tiket}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
