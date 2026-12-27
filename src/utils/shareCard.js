// Generator kartu ringkasan shareable (PNG 1080x1350) menggunakan Canvas API.
// Hanya memuat statistik agregat — tidak pernah memuat isi muhasabah pribadi.

const W = 1080;
const H = 1350;
const CARD_FONT = '"Plus Jakarta Sans", "Segoe UI", sans-serif';

/**
 * Menyesuaikan ukuran font agar teks tidak melewati lebar maksimum.
 * Mengembalikan ukuran font final dan memasangnya ke ctx.font.
 */
function fitTextFont(ctx, text, maxWidth, weight, size, minSize = 18) {
  let current = size;
  const value = String(text ?? '');
  ctx.font = `${weight} ${current}px ${CARD_FONT}`;
  while (current > minSize && ctx.measureText(value).width > maxWidth) {
    current -= 2;
    ctx.font = `${weight} ${current}px ${CARD_FONT}`;
  }
  return current;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawBackground(ctx, accent = 'emerald') {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (accent === 'gold') {
    bg.addColorStop(0, '#1e2b16');
    bg.addColorStop(0.48, '#33491f');
    bg.addColorStop(1, '#5d7f2d');
  } else {
    bg.addColorStop(0, '#1f3215');
    bg.addColorStop(0.5, '#3e6b21');
    bg.addColorStop(1, '#6b9c3f');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ornamen lingkaran lembut
  const glow = ctx.createRadialGradient(900, 140, 20, 900, 140, 460);
  glow.addColorStop(0, 'rgba(226, 243, 199, 0.30)');
  glow.addColorStop(1, 'rgba(226, 243, 199, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(900, 140, 460, 0, Math.PI * 2);
  ctx.fill();

  const glow2 = ctx.createRadialGradient(80, 1200, 10, 80, 1200, 380);
  glow2.addColorStop(0, 'rgba(236, 213, 147, 0.20)');
  glow2.addColorStop(1, 'rgba(236, 213, 147, 0)');
  ctx.fillStyle = glow2;
  ctx.beginPath();
  ctx.arc(80, 1200, 380, 0, Math.PI * 2);
  ctx.fill();

  // Pola titik halus
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let y = 440; y < H - 80; y += 44) {
    for (let x = 80; x < W - 40; x += 44) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTopBrand(ctx, subtitle) {
  fillRoundRect(ctx, 72, 66, 290, 64, 32, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = '#f4f9ec';
  ctx.font = '700 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('IbadahKu 2027', 100, 99);

  ctx.textAlign = 'right';
  ctx.font = '600 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(244,249,236,0.72)';
  ctx.fillText(subtitle, W - 72, 99);
  ctx.textAlign = 'left';
}

function drawFooter(ctx, text = 'Tumbuh konsisten, satu ibadah setiap hari.') {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(244,249,236,0.74)';
  ctx.font = '600 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(text, W / 2, H - 76);
  ctx.textAlign = 'left';
}

function drawProgressRing(ctx, cx, cy, radius, percent, color = '#d8f0b4') {
  const safePercent = Math.max(0, Math.min(100, Number(percent) || 0));
  const lineWidth = 30;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * safePercent) / 100);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.lineCap = 'butt';
  return safePercent;
}

function drawStatTile(ctx, x, y, w, h, label, value) {
  fillRoundRect(ctx, x, y, w, h, 34, 'rgba(255,255,255,0.11)');
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, x, y, w, h, 34);
  ctx.stroke();

  ctx.fillStyle = 'rgba(239,247,226,0.72)';
  ctx.font = '600 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 36, y + 58);

  ctx.fillStyle = '#f8fbf2';
  fitTextFont(ctx, value, w - 72, 800, 58, 26);
  ctx.fillText(String(value), x + 36, y + h - 62);
}

function drawPill(ctx, x, y, text) {
  ctx.font = '700 27px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  const width = ctx.measureText(text).width + 58;
  fillRoundRect(ctx, x, y, width, 58, 29, 'rgba(255,255,255,0.15)');
  ctx.fillStyle = '#f4f9ec';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 29, y + 30);
  return width;
}

/**
 * Kartu ringkasan bulanan.
 */
export function generateMonthlySummaryCard({
  monthLabel,
  avgScore = 0,
  activeDays = 0,
  totalDays = 30,
  completedWorship = 0,
  tilawahPages = 0,
  onTimeCount = 0,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  drawBackground(ctx, 'emerald');
  drawTopBrand(ctx, 'Rekap Bulanan');

  // Judul bulan
  ctx.fillStyle = '#ffffff';
  fitTextFont(ctx, monthLabel, 936, 800, 76, 40);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(monthLabel, 72, 270);
  ctx.fillStyle = 'rgba(244,249,236,0.78)';
  ctx.font = '600 31px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('Ringkasan perjalanan ibadah', 74, 326);

  // Kartu skor utama
  fillRoundRect(ctx, 72, 386, 936, 392, 46, 'rgba(255,255,255,0.12)');
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 72, 386, 936, 392, 46);
  ctx.stroke();

  drawProgressRing(ctx, 282, 582, 124, avgScore);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 72px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(`${Math.round(avgScore)}%`, 282, 578);
  ctx.fillStyle = 'rgba(244,249,236,0.76)';
  ctx.font = '600 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('Skor Rata²', 282, 628);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(244,249,236,0.75)';
  ctx.font = '600 29px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('Konsistensi Ibadah', 486, 476);
  ctx.fillStyle = '#ffffff';
  const monthlyMood =
    avgScore >= 80 ? 'Sangat Baik' : avgScore >= 60 ? 'Terus Tumbuh' : avgScore > 0 ? 'Mulai Melangkah' : 'Awal Baru';
  fitTextFont(ctx, monthlyMood, 470, 800, 48, 30);
  ctx.fillText(monthlyMood, 486, 544);
  ctx.fillStyle = 'rgba(244,249,236,0.78)';
  fitTextFont(ctx, `${activeDays} hari aktif dari ${totalDays} hari`, 470, 600, 28, 18);
  ctx.fillText(`${activeDays} hari aktif dari ${totalDays} hari`, 486, 602);
  fitTextFont(ctx, `${onTimeCount} ibadah tercatat tepat waktu`, 470, 600, 28, 18);
  ctx.fillText(`${onTimeCount} ibadah tercatat tepat waktu`, 486, 646);

  // Bar progres hari aktif
  const barX = 486;
  const barY = 690;
  const barW = 460;
  fillRoundRect(ctx, barX, barY, barW, 18, 9, 'rgba(255,255,255,0.16)');
  const dayRatio = totalDays > 0 ? Math.min(1, activeDays / totalDays) : 0;
  if (dayRatio > 0) {
    fillRoundRect(ctx, barX, barY, Math.max(18, barW * dayRatio), 18, 9, '#d8f0b4');
  }

  // 3 statistik utama
  drawStatTile(ctx, 72, 834, 292, 200, 'Ibadah Selesai', completedWorship);
  drawStatTile(ctx, 394, 834, 292, 200, 'Halaman Tilawah', tilawahPages);
  drawStatTile(ctx, 716, 834, 292, 200, 'Hari Aktif', `${activeDays}/${totalDays}`);

  // Strip kutipan — teks panjang otomatis mengecil agar tetap di dalam strip
  fillRoundRect(ctx, 72, 1094, 936, 120, 34, 'rgba(12,24,8,0.24)');
  const quote =
    avgScore >= 80
      ? '“Istiqamah adalah kemenangan yang paling indah.”'
      : '“Langkah kecil yang konsisten lebih baik daripada sempurna sesaat.”';
  ctx.fillStyle = '#f2f8e7';
  ctx.textAlign = 'center';
  fitTextFont(ctx, quote, 856, 700, 32, 20);
  ctx.fillText(quote, W / 2, 1160);
  ctx.textAlign = 'left';

  drawFooter(ctx, 'Rekap statistik · tanpa isi muhasabah pribadi');
  return canvas.toDataURL('image/png');
}

/**
 * Kartu pencapaian khatam / perjalanan tilawah.
 */
export function generateKhatamSummaryCard({
  totalPages = 0,
  khatamCount = 0,
  currentCyclePages = 0,
  cycleProgressPercent = 0,
  remainingPages = 604,
  estimatedDateLabel = '-',
  targetPerDay = 4,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  drawBackground(ctx, 'gold');
  drawTopBrand(ctx, 'Pencapaian Tilawah');

  ctx.fillStyle = '#ffffff';
  const khatamTitle = khatamCount > 0 ? 'Khatam Al-Qur’an' : 'Perjalanan Menuju Khatam';
  fitTextFont(ctx, khatamTitle, 936, 800, 76, 40);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(khatamTitle, 72, 258);

  ctx.fillStyle = 'rgba(244,249,236,0.82)';
  const khatamSubtitle =
    khatamCount > 0
      ? `Alhamdulillah, ${khatamCount} kali khatam tercatat`
      : 'Setiap halaman membawa cahaya';
  fitTextFont(ctx, khatamSubtitle, 936, 600, 31, 20);
  ctx.fillText(khatamSubtitle, 74, 316);

  // Kartu utama
  fillRoundRect(ctx, 72, 376, 936, 396, 46, 'rgba(255,255,255,0.12)');
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 72, 376, 936, 396, 46);
  ctx.stroke();

  drawProgressRing(ctx, 282, 574, 124, cycleProgressPercent, '#f4dea3');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 72px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(`${Math.round(cycleProgressPercent)}%`, 282, 570);
  ctx.fillStyle = 'rgba(244,249,236,0.76)';
  ctx.font = '600 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('Siklus Saat Ini', 282, 620);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(244,249,236,0.75)';
  ctx.font = '600 29px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('Total Halaman Dibaca', 486, 466);
  ctx.fillStyle = '#ffffff';
  const totalPagesLabel = Number(totalPages).toLocaleString('id-ID');
  fitTextFont(ctx, totalPagesLabel, 460, 800, 78, 36);
  ctx.fillText(totalPagesLabel, 486, 550);
  ctx.fillStyle = 'rgba(244,249,236,0.78)';
  ctx.font = '600 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('halaman dari 604 per mushaf', 486, 602);
  const cycleLine = `${currentCyclePages} hal di siklus berjalan · sisa ${remainingPages} hal`;
  fitTextFont(ctx, cycleLine, 480, 600, 28, 18);
  ctx.fillText(cycleLine, 486, 646);

  const barX = 486;
  const barY = 690;
  const barW = 460;
  fillRoundRect(ctx, barX, barY, barW, 18, 9, 'rgba(255,255,255,0.16)');
  const ratio = Math.min(1, Math.max(0, (Number(cycleProgressPercent) || 0) / 100));
  if (ratio > 0) {
    fillRoundRect(ctx, barX, barY, Math.max(18, barW * ratio), 18, 9, '#f4dea3');
  }

  // 3 statistik
  drawStatTile(ctx, 72, 834, 292, 200, 'Khatam', `${khatamCount}x`);
  drawStatTile(ctx, 394, 834, 292, 200, 'Siklus Berjalan', `${currentCyclePages} hal`);
  drawStatTile(ctx, 716, 834, 292, 200, 'Target Harian', `${targetPerDay} hal`);

  // Estimasi
  fillRoundRect(ctx, 72, 1082, 936, 132, 34, 'rgba(12,24,8,0.24)');
  ctx.fillStyle = 'rgba(244,249,236,0.72)';
  ctx.font = '600 26px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('Estimasi khatam berikutnya', 112, 1130);
  ctx.fillStyle = '#ffffff';
  fitTextFont(ctx, estimatedDateLabel, 740, 800, 42, 24);
  ctx.fillText(estimatedDateLabel, 112, 1178);

  // Ornamen bintang kecil
  ctx.fillStyle = 'rgba(244,222,163,0.68)';
  ctx.font = '700 42px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('✦', 900, 1168);

  drawFooter(ctx, 'Dibaca, diresapi, diamalkan.');
  return canvas.toDataURL('image/png');
}

export async function downloadCardImage(dataUrl, filename) {
  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export async function shareCardImage(dataUrl, filename, title, text) {
  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const file = new File([blob], filename, { type: 'image/png' });
    const shareData = { files: [file], title, text };

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share(shareData);
      return 'shared';
    }
    return 'unsupported';
  } catch (err) {
    if (err?.name === 'AbortError') return 'cancelled';
    throw err;
  }
}
