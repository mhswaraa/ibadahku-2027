import * as XLSX from 'xlsx';
import { db, WORSHIP_STATUS } from '../db/database';
import {
  STATUS_META,
  MOOD_META,
  toISODate,
  toMonthKey,
  formatMonthYear,
  calculateDailyScore,
} from './format';
import { RAMADAN_ITEMS } from './ramadan';

/**
 * Menghitung lebar kolom otomatis agar sheet Excel rapi saat dibuka.
 */
function buildAutoColumnWidths(rows, minWidth = 12, maxWidth = 48) {
  if (!rows || rows.length === 0) return [];
  const headers = Object.keys(rows[0]);
  return headers.map((key) => {
    let longest = key.length;
    for (const row of rows) {
      const val = row[key];
      const str = val === null || val === undefined ? '' : String(val);
      // Ambil baris terpanjang jika ada newline
      const maxLine = str.split('\n').reduce((m, line) => Math.max(m, line.length), 0);
      if (maxLine > longest) longest = maxLine;
    }
    return { wch: Math.min(maxWidth, Math.max(minWidth, longest + 3)) };
  });
}

function appendSheet(workbook, sheetName, rows, emptyHeaders) {
  const data = rows.length > 0 ? rows : [Object.fromEntries(emptyHeaders.map((h) => [h, '']))];
  const worksheet = XLSX.utils.json_to_sheet(data);
  worksheet['!cols'] = buildAutoColumnWidths(data);
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
}

/**
 * Export seluruh data IbadahKu 2027 ke file Excel (.xlsx) berisi 8 sheet:
 * 1. Ringkasan_Bulanan
 * 2. Log_Ibadah_Harian
 * 3. Tilawah_Bacaan
 * 4. Sedekah_Kebaikan
 * 5. Jurnal_Doa_Kajian
 * 6. Muhasabah_Malam
 * 7. Checklist_Ramadhan
 * 8. Hutang_Qadha_Puasa
 */
export async function exportAllDataToExcel() {
  const [
    worshipItems,
    dailyLogs,
    readingLogs,
    goodDeeds,
    prayers,
    studyNotes,
    reflections,
    ramadanLogs,
    qadhaLogs,
  ] = await Promise.all([
    db.worshipItems.toArray(),
    db.dailyLogs.toArray(),
    db.readingLogs.toArray(),
    db.goodDeeds.toArray(),
    db.prayers.toArray(),
    db.studyNotes.toArray(),
    db.reflections.toArray(),
    db.ramadanLogs.toArray(),
    db.qadhaLogs.toArray(),
  ]);

  const itemMap = new Map(worshipItems.map((item) => [item.id, item]));
  const activeItems = worshipItems.filter((item) => item.active === 1);

  /* ---------------------------------------------------------
   * SHEET 1: Ringkasan_Bulanan
   * --------------------------------------------------------- */
  const monthSet = new Set([toMonthKey()]);
  dailyLogs.forEach((r) => r.month && monthSet.add(r.month));
  readingLogs.forEach((r) => r.month && monthSet.add(r.month));
  goodDeeds.forEach((r) => r.month && monthSet.add(r.month));
  reflections.forEach((r) => r.month && monthSet.add(r.month));

  const sortedMonths = Array.from(monthSet).sort();

  const summaryRows = sortedMonths.map((month) => {
    const mDaily = dailyLogs.filter((l) => l.month === month);
    const mReading = readingLogs.filter((l) => l.month === month);
    const mDeeds = goodDeeds.filter((d) => d.month === month);
    const mReflections = reflections.filter((r) => r.month === month);

    // Hitung rata-rata skor dari tanggal-tanggal yang memiliki catatan ibadah
    const logsByDate = new Map();
    for (const log of mDaily) {
      if (!logsByDate.has(log.date)) logsByDate.set(log.date, []);
      logsByDate.get(log.date).push(log);
    }

    let totalScore = 0;
    for (const [, dateLogs] of logsByDate.entries()) {
      const score = calculateDailyScore(activeItems, dateLogs);
      totalScore += score.scorePercent;
    }

    const activeDays = logsByDate.size;
    const avgScore = activeDays > 0 ? Math.round(totalScore / activeDays) : 0;

    const onTime = mDaily.filter((l) => l.status === WORSHIP_STATUS.ON_TIME).length;
    const late = mDaily.filter((l) => l.status === WORSHIP_STATUS.LATE).length;
    const missed = mDaily.filter((l) => l.status === WORSHIP_STATUS.MISSED).length;
    const udzur = mDaily.filter((l) => l.status === WORSHIP_STATUS.UDZUR).length;

    const totalPages = mReading.reduce((s, r) => s + (Number(r.pages) || 0), 0);
    const totalCharity = mDeeds
      .filter((d) => d.type === 'charity')
      .reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const totalKindness = mDeeds.filter((d) => d.type === 'kindness').length;

    const avgMood =
      mReflections.length > 0
        ? Number(
            (
              mReflections.reduce((s, r) => s + (Number(r.mood) || 0), 0) /
              mReflections.length
            ).toFixed(1)
          )
        : 0;

    return {
      Kode_Bulan: month,
      Bulan: formatMonthYear(month),
      Hari_Tercatat: activeDays,
      Rata_Rata_Skor_Persen: avgScore,
      Tepat_Waktu: onTime,
      Terlambat: late,
      Terlewat: missed,
      Udzur: udzur,
      Total_Halaman_Tilawah: totalPages,
      Total_Sedekah_Rp: totalCharity,
      Jumlah_Kebaikan: totalKindness,
      Jumlah_Muhasabah: mReflections.length,
      Rata_Rata_Mood: avgMood,
    };
  });

  /* ---------------------------------------------------------
   * SHEET 2: Log_Ibadah_Harian
   * --------------------------------------------------------- */
  const dailyLogRows = [...dailyLogs]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.itemId - b.itemId))
    .map((log) => {
      const item = itemMap.get(log.itemId);
      const meta = STATUS_META[log.status];
      return {
        Tanggal: log.date,
        Bulan: log.month,
        Nama_Ibadah: item?.name || `Item #${log.itemId}`,
        Kategori: item?.category === 'wajib' ? 'Wajib' : 'Sunnah',
        Status: meta?.label || log.status,
        Alasan_Terlewat: log.reason || '-',
        Catatan: log.note || '-',
      };
    });

  /* ---------------------------------------------------------
   * SHEET 3: Tilawah_Bacaan
   * --------------------------------------------------------- */
  const readingRows = [...readingLogs]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id))
    .map((log) => ({
      Tanggal: log.date,
      Bulan: log.month,
      Halaman_Dibaca: Number(log.pages) || 0,
      Posisi_Terakhir: log.lastPosition || '-',
      Catatan: log.note || '-',
      Waktu_Catat: log.createdAt ? new Date(log.createdAt).toLocaleString('id-ID') : '-',
    }));

  /* ---------------------------------------------------------
   * SHEET 4: Sedekah_Kebaikan
   * --------------------------------------------------------- */
  const deedsRows = [...goodDeeds]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id))
    .map((deed) => ({
      Tanggal: deed.date,
      Bulan: deed.month,
      Jenis: deed.type === 'charity' ? 'Sedekah / Infaq' : 'Kebaikan Harian',
      Nominal_Rp: deed.type === 'charity' ? Number(deed.amount) || 0 : 0,
      Catatan: deed.note || '-',
      Waktu_Catat: deed.createdAt ? new Date(deed.createdAt).toLocaleString('id-ID') : '-',
    }));

  /* ---------------------------------------------------------
   * SHEET 5: Jurnal_Doa_Kajian
   * --------------------------------------------------------- */
  const prayerRows = prayers.map((p) => ({
    Tipe: 'Daftar Doa',
    Tanggal: p.createdAt ? p.createdAt.slice(0, 10) : '-',
    Judul_atau_Doa: p.title || '-',
    Kategori_atau_Pemateri: p.category || '-',
    Status: p.status === 'answered' ? 'Terkabul' : 'Dalam Perjuangan',
    Tanggal_Terkabul: p.answeredAt ? p.answeredAt.slice(0, 10) : '-',
    Ringkasan_atau_Catatan: p.note || '-',
    Action_Item: '-',
  }));

  const studyRows = studyNotes.map((s) => ({
    Tipe: 'Catatan Kajian',
    Tanggal: s.date || '-',
    Judul_atau_Doa: s.title || '-',
    Kategori_atau_Pemateri: s.speaker || '-',
    Status: 'Selesai',
    Tanggal_Terkabul: '-',
    Ringkasan_atau_Catatan: s.summary || '-',
    Action_Item: s.actionItem || '-',
  }));

  const journalCombinedRows = [...prayerRows, ...studyRows].sort((a, b) =>
    a.Tanggal < b.Tanggal ? 1 : a.Tanggal > b.Tanggal ? -1 : 0
  );

  /* ---------------------------------------------------------
   * SHEET 6: Muhasabah_Malam
   * --------------------------------------------------------- */
  const reflectionRows = [...reflections]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .map((r) => ({
      Tanggal: r.date,
      Bulan: r.month,
      Skor_Mood: Number(r.mood) || 0,
      Status_Mood: MOOD_META[r.mood]?.label || '-',
      Hal_Paling_Disyukuri: r.gratitude || '-',
      Perbaikan_Besok: r.improvement || '-',
      Terakhir_Diperbarui: r.updatedAt ? new Date(r.updatedAt).toLocaleString('id-ID') : '-',
    }));

  /* ---------------------------------------------------------
   * SHEET 7: Checklist_Ramadhan
   * --------------------------------------------------------- */
  const ramadanItemMap = new Map(RAMADAN_ITEMS.map((item) => [item.key, item]));
  const ramadanRows = [...ramadanLogs]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : String(a.item).localeCompare(String(b.item))))
    .map((log) => ({
      Tanggal: log.date,
      Bulan: log.month || toMonthKey(log.date),
      Amalan: ramadanItemMap.get(log.item)?.label || log.item || '-',
      Status: 'Selesai',
    }));

  /* ---------------------------------------------------------
   * SHEET 8: Hutang_Qadha_Puasa
   * --------------------------------------------------------- */
  const qadhaRows = [...qadhaLogs]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.id || 0) - (a.id || 0)))
    .map((log) => ({
      Tanggal: log.date || '-',
      Jenis: log.type === 'debt' ? 'Hutang Puasa' : 'Qadha Puasa',
      Jumlah_Hari: Number(log.days) || 0,
      Catatan: log.note || '-',
      Waktu_Catat: log.createdAt ? new Date(log.createdAt).toLocaleString('id-ID') : '-',
    }));

  /* ---------------------------------------------------------
   * SUSUN WORKBOOK & UNDUH FILE
   * --------------------------------------------------------- */
  const workbook = XLSX.utils.book_new();

  appendSheet(workbook, 'Ringkasan_Bulanan', summaryRows, [
    'Kode_Bulan',
    'Bulan',
    'Hari_Tercatat',
    'Rata_Rata_Skor_Persen',
    'Tepat_Waktu',
    'Terlambat',
    'Terlewat',
    'Udzur',
    'Total_Halaman_Tilawah',
    'Total_Sedekah_Rp',
    'Jumlah_Kebaikan',
    'Jumlah_Muhasabah',
    'Rata_Rata_Mood',
  ]);

  appendSheet(workbook, 'Log_Ibadah_Harian', dailyLogRows, [
    'Tanggal',
    'Bulan',
    'Nama_Ibadah',
    'Kategori',
    'Status',
    'Alasan_Terlewat',
    'Catatan',
  ]);

  appendSheet(workbook, 'Tilawah_Bacaan', readingRows, [
    'Tanggal',
    'Bulan',
    'Halaman_Dibaca',
    'Posisi_Terakhir',
    'Catatan',
    'Waktu_Catat',
  ]);

  appendSheet(workbook, 'Sedekah_Kebaikan', deedsRows, [
    'Tanggal',
    'Bulan',
    'Jenis',
    'Nominal_Rp',
    'Catatan',
    'Waktu_Catat',
  ]);

  appendSheet(workbook, 'Jurnal_Doa_Kajian', journalCombinedRows, [
    'Tipe',
    'Tanggal',
    'Judul_atau_Doa',
    'Kategori_atau_Pemateri',
    'Status',
    'Tanggal_Terkabul',
    'Ringkasan_atau_Catatan',
    'Action_Item',
  ]);

  appendSheet(workbook, 'Muhasabah_Malam', reflectionRows, [
    'Tanggal',
    'Bulan',
    'Skor_Mood',
    'Status_Mood',
    'Hal_Paling_Disyukuri',
    'Perbaikan_Besok',
    'Terakhir_Diperbarui',
  ]);

  appendSheet(workbook, 'Checklist_Ramadhan', ramadanRows, [
    'Tanggal',
    'Bulan',
    'Amalan',
    'Status',
  ]);

  appendSheet(workbook, 'Hutang_Qadha_Puasa', qadhaRows, [
    'Tanggal',
    'Jenis',
    'Jumlah_Hari',
    'Catatan',
    'Waktu_Catat',
  ]);

  const filename = `ibadahku-2027-laporan-${toISODate()}.xlsx`;
  XLSX.writeFile(workbook, filename);

  return {
    filename,
    counts: {
      summary: summaryRows.length,
      dailyLogs: dailyLogRows.length,
      readingLogs: readingRows.length,
      goodDeeds: deedsRows.length,
      journal: journalCombinedRows.length,
      reflections: reflectionRows.length,
      ramadan: ramadanRows.length,
      qadha: qadhaRows.length,
    },
  };
}