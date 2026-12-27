import { useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { downloadCardImage, shareCardImage } from '../utils/shareCard';

/**
 * Modal pratinjau kartu shareable (PNG 1080×1350).
 * Props:
 * - dataUrl: hasil canvas.toDataURL('image/png')
 * - title, subtitle: teks header modal
 * - filename: nama file unduhan
 * - shareTitle, shareText: metadata untuk Web Share API
 * - note: catatan privasi di bawah pratinjau
 */
export default function ShareCardModal({
  dataUrl,
  title,
  subtitle,
  filename,
  shareTitle,
  shareText,
  note = 'Kartu hanya memuat statistik agregat — isi muhasabah pribadimu tidak pernah disertakan.',
  onClose,
  showToast,
}) {
  const [busy, setBusy] = useState(false);

  const handleDownload = async () => {
    try {
      await downloadCardImage(dataUrl, filename);
      showToast?.('Gambar kartu berhasil diunduh');
    } catch (error) {
      showToast?.(error.message || 'Gagal mengunduh kartu', 'error');
    }
  };

  const handleShare = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await shareCardImage(
        dataUrl,
        filename,
        shareTitle || title,
        shareText || ''
      );
      if (result === 'shared') {
        showToast?.('Kartu berhasil dibagikan');
      } else if (result === 'unsupported') {
        // Browser tidak mendukung berbagi file → unduh sebagai gantinya.
        await downloadCardImage(dataUrl, filename);
        showToast?.('Berbagi file belum didukung — gambar diunduh sebagai gantinya');
      }
    } catch (error) {
      showToast?.(error.message || 'Gagal membagikan kartu', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#1f2e17]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-7 shadow-2xl animate-slide-up max-h-[94dvh] overflow-y-auto"
      >
        <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1f2e17]">{title}</h2>
              {subtitle && (
                <p className="text-[11px] text-[#68775e]">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau kartu"
            className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden border border-[#dce7cb] bg-[#f4f7ee] shadow-sm">
          <img
            src={dataUrl}
            alt={`Pratinjau ${title}`}
            className="w-full h-auto block"
          />
        </div>

        <p className="text-[10px] text-[#7b8b70] leading-relaxed mt-3 flex items-start gap-1.5">
          <span aria-hidden="true">🔒</span>
          <span>{note}</span>
        </p>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <button
            type="button"
            onClick={handleShare}
            disabled={busy}
            className="flex items-center justify-center gap-2 py-3 rounded-full bg-[#4b8326] text-white text-xs font-extrabold hover:bg-[#38661a] active:scale-[0.98] disabled:opacity-60"
          >
            <Share2 className="w-4 h-4" />
            {busy ? 'Menyiapkan...' : 'Bagikan'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center justify-center gap-2 py-3 rounded-full bg-[#eef3e4] text-[#38661a] border border-[#dce7cb] text-xs font-extrabold hover:bg-[#dcecc3] active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            Unduh PNG
          </button>
        </div>

        <p className="num-tabular text-center text-[10px] text-[#8a997f] mt-2.5">
          PNG 1080×1350 · siap dibagikan ke status &amp; media sosial
        </p>
      </div>
    </div>
  );
}
