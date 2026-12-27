import { addDays, parseISODate } from './format';

/**
 * Ramadhan 1448 H diperkirakan 8 Februari – 9 Maret 2027 (30 hari)
 * berdasarkan Kalender Hijriah Indonesia 2027 terbitan Kemenag RI.
 * Tanggal resmi dapat bergeser 1 hari menunggu sidang isbat.
 */
export const RAMADAN_1448 = {
  hijriYear: 1448,
  startDate: '2027-02-08',
  endDate: '2027-03-09',
  eidDate: '2027-03-10',
  totalDays: 30,
  label: '8 Feb – 9 Mar 2027',
  note: 'Perkiraan Kalender Hijriah Indonesia 2027 (Kemenag RI)',
};

export const RAMADAN_ITEMS = [
  { key: 'puasa', label: 'Puasa Wajib', hint: 'Fardhu ain' },
  { key: 'tarawih', label: 'Tarawih', hint: 'Sunnah muakkad' },
  { key: 'witir', label: 'Witir', hint: 'Penutup malam' },
  {
    key: 'qiyamul_lail',
    label: 'Qiyamul Lail',
    hint: '10 malam terakhir',
    onlyLastTen: true,
  },
  { key: 'zakat_fitrah', label: 'Zakat Fitrah', hint: 'Sebelum Idul Fitri' },
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function diffDays(startIso, endIso) {
  const a = parseISODate(startIso);
  const b = parseISODate(endIso);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / MS_PER_DAY);
}

export function isInRamadan(isoDate) {
  return isoDate >= RAMADAN_1448.startDate && isoDate <= RAMADAN_1448.endDate;
}

/** Hari ke-1..30 Ramadhan, atau 0 jika di luar rentang. */
export function getRamadanDay(isoDate) {
  if (!isInRamadan(isoDate)) return 0;
  return diffDays(RAMADAN_1448.startDate, isoDate) + 1;
}

export function isLastTenNights(day) {
  return Number(day) >= 21 && Number(day) <= RAMADAN_1448.totalDays;
}

/** Fase Ramadhan relatif terhadap tanggal acuan (default hari ini). */
export function getRamadanPhase(referenceDate) {
  const day = getRamadanDay(referenceDate);
  if (day > 0) {
    const phase =
      day <= 10 ? 'first' : day <= 20 ? 'middle' : 'last';
    const phaseLabel =
      phase === 'first'
        ? '10 hari pertama'
        : phase === 'middle'
          ? 'Pertengahan Ramadhan'
          : '10 malam terakhir';
    return {
      status: 'during',
      day,
      daysLeft: RAMADAN_1448.totalDays - day,
      phase,
      phaseLabel,
    };
  }

  if (referenceDate < RAMADAN_1448.startDate) {
    return {
      status: 'before',
      day: 0,
      daysUntil: diffDays(referenceDate, RAMADAN_1448.startDate),
      phase: 'before',
      phaseLabel: 'Menuju Ramadhan',
    };
  }

  return {
    status: 'after',
    day: 0,
    daysSinceEnd: diffDays(RAMADAN_1448.endDate, referenceDate),
    phase: 'after',
    phaseLabel: 'Ramadhan telah usai',
  };
}

export function ramadanLogId(isoDate, itemKey) {
  return `${isoDate}_${itemKey}`;
}

export function summarizeQadha(logs = []) {
  let debt = 0;
  let paid = 0;
  for (const log of logs) {
    const days = Math.max(0, Number(log.days) || 0);
    if (log.type === 'debt') debt += days;
    else if (log.type === 'paid') paid += days;
  }
  return {
    debt,
    paid,
    remaining: Math.max(0, debt - paid),
    excess: Math.max(0, paid - debt),
  };
}

/** Tanggal Ramadhan yang nyaman dibuka dari kartu Beranda. */
export function getSuggestedRamadanDate(todayIso) {
  if (isInRamadan(todayIso)) return todayIso;
  if (todayIso < RAMADAN_1448.startDate) return RAMADAN_1448.startDate;
  return RAMADAN_1448.endDate;
}

/** Rentang tanggal Ramadhan untuk query pembacaan tilawah. */
export function getRamadanRange() {
  const dates = [];
  let cursor = RAMADAN_1448.startDate;
  while (cursor <= RAMADAN_1448.endDate) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}
