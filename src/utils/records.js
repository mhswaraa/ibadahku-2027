import { db, setSetting } from '../db/database';
import { toISODate, toMonthKey } from './format';

const TOTAL_MUSHAF_PAGES = 604;

function calculateNextBookmark(pos, pages) {
  const currentPage = Number(pos?.page) || 0;
  const rawNext = currentPage + pages;
  const page = rawNext > TOTAL_MUSHAF_PAGES ? ((rawNext - 1) % TOTAL_MUSHAF_PAGES) + 1 : rawNext;
  const juz = Math.min(30, Math.max(1, Math.ceil(page / 20.14)));
  return { page, juz };
}

/**
 * Menambah catatan tilawah sekaligus memajukan bookmark halaman terakhir.
 * Dipakai oleh Quick-Add global dan halaman Tilawah.
 */
export async function addReadingLog({
  date = toISODate(),
  pages,
  lastPosition = '',
  note = '',
}) {
  const numPages = Math.max(1, Number(pages) || 0);
  const posRow = await db.settings.get('lastReadingPosition');
  const pos = posRow?.value || {
    juz: 1,
    surah: 'Al-Fatihah',
    ayat: 1,
    page: 1,
  };
  const { page, juz } = calculateNextBookmark(pos, numPages);

  await db.readingLogs.add({
    date,
    month: toMonthKey(date),
    pages: numPages,
    lastPosition: lastPosition.trim() || `Juz ${juz} · Hal ${page}`,
    note: note.trim(),
    createdAt: new Date().toISOString(),
  });

  await setSetting('lastReadingPosition', {
    ...pos,
    page,
    juz,
  });

  return { page, juz };
}

export async function addGoodDeed({
  date = toISODate(),
  type = 'kindness',
  amount = 0,
  note = '',
}) {
  const numericAmount = type === 'charity' ? Math.max(0, Number(amount) || 0) : 0;
  const cleanNote = note.trim();
  const id = await db.goodDeeds.add({
    date,
    month: toMonthKey(date),
    type,
    amount: numericAmount,
    note: cleanNote || (type === 'charity' ? 'Sedekah / Infaq' : 'Kebaikan Harian'),
    createdAt: new Date().toISOString(),
  });
  return id;
}

export async function addPrayer({ title, category, note = '' }) {
  const id = await db.prayers.add({
    title: title.trim(),
    category,
    status: 'pending',
    createdAt: new Date().toISOString(),
    answeredAt: null,
    note: note.trim(),
  });
  return id;
}
