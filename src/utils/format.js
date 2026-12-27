import { WORSHIP_STATUS } from '../db/database';

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const DAY_NAMES_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export const STATUS_META = {
  [WORSHIP_STATUS.ON_TIME]: {
    label: 'Tepat Waktu / Berjamaah',
    shortLabel: 'Tepat Waktu',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  [WORSHIP_STATUS.LATE]: {
    label: 'Terlambat / Sendiri',
    shortLabel: 'Terlambat',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  [WORSHIP_STATUS.MISSED]: {
    label: 'Terlewat',
    shortLabel: 'Terlewat',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  [WORSHIP_STATUS.UDZUR]: {
    label: 'Udzur / Halangan',
    shortLabel: 'Udzur',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

export const MOOD_META = {
  1: { label: 'Sangat Berat', color: 'bg-rose-100 text-rose-700 border-rose-200' },
  2: { label: 'Kurang Fit', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  3: { label: 'Cukup Baik', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  4: { label: 'Tenang', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  5: { label: 'Sangat Syukur', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
};

/* =========================================================
 * FORMATTER TANGGAL & WAKTU (LOKAL TIMEZONE)
 * ========================================================= */

export function toISODate(date = new Date()) {
  const d = date instanceof Date ? date : parseISODate(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toMonthKey(dateOrIso = new Date()) {
  if (typeof dateOrIso === 'string' && /^\d{4}-\d{2}/.test(dateOrIso)) {
    return dateOrIso.slice(0, 7);
  }
  return toISODate(dateOrIso).slice(0, 7);
}

export function parseISODate(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return new Date();
  const [y, m, d] = isoStr.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDays(isoStr, delta) {
  const d = parseISODate(isoStr);
  d.setDate(d.getDate() + delta);
  return toISODate(d);
}

export function shiftMonth(monthKey, deltaMonths) {
  const [year, month] = monthKey.split('-').map(Number);
  const d = new Date(year, month - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getDaysInMonth(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

export function getMonthDateList(monthKey) {
  const totalDays = getDaysInMonth(monthKey);
  const dates = [];
  for (let day = 1; day <= totalDays; day += 1) {
    dates.push(`${monthKey}-${String(day).padStart(2, '0')}`);
  }
  return dates;
}

export function isWeekend(isoStr) {
  const day = parseISODate(isoStr).getDay();
  return day === 0 || day === 6; // Minggu atau Sabtu
}

export function formatDateLong(isoStr) {
  if (!isoStr) return '-';
  const d = parseISODate(isoStr);
  return `${DAY_NAMES_ID[d.getDay()]}, ${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateShort(isoStr) {
  if (!isoStr) return '-';
  const d = parseISODate(isoStr);
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatMonthYear(monthKey) {
  if (!monthKey) return '-';
  const [year, month] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES_ID[(month || 1) - 1]} ${year}`;
}

export function getMonthShortLabel(monthIndexZeroBased) {
  return MONTH_SHORT_ID[monthIndexZeroBased] || '';
}

export function getRelativeDateLabel(isoStr) {
  const today = toISODate();
  if (isoStr === today) return 'Hari Ini';
  if (isoStr === addDays(today, -1)) return 'Kemarin';
  if (isoStr === addDays(today, 1)) return 'Besok';
  return formatDateShort(isoStr);
}

export function formatRelativeBackup(isoTimestamp) {
  if (!isoTimestamp) return 'Belum pernah backup';
  const last = new Date(isoTimestamp);
  if (Number.isNaN(last.getTime())) return 'Belum pernah backup';

  const now = new Date();
  const diffMs = now.getTime() - last.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Hari ini';
  if (diffDays === 1) return '1 hari lalu';
  return `${diffDays} hari lalu`;
}

/* =========================================================
 * FORMATTER ANGKA & MATA UANG
 * ========================================================= */

export function formatNumber(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('id-ID').format(num);
}

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(num))}`;
}

export function formatPercent(value) {
  const num = Number(value) || 0;
  return `${Math.round(num)}%`;
}

/* =========================================================
 * PERHITUNGAN SKOR IBADAH, STREAK, & ESTIMASI KHATAM
 * ========================================================= */

/**
 * Menghitung skor konsistensi ibadah pada satu tanggal.
 * - Status `on_time` = bobot 1.0
 * - Status `late` = bobot 0.75 (tetap dihitung selesai)
 * - Status `missed` / belum diisi = bobot 0
 * - Status `udzur` = dikeluarkan dari pembagi agar tidak menurunkan skor
 */
export function calculateDailyScore(activeItems = [], logsForDate = []) {
  const logMap = new Map();
  for (const log of logsForDate) {
    logMap.set(log.itemId, log);
  }

  let effectiveTotal = 0;
  let weightedPoints = 0;
  let completedCount = 0;
  let onTimeCount = 0;
  let lateCount = 0;
  let missedCount = 0;
  let udzurCount = 0;

  let wajibTotal = 0;
  let wajibCompleted = 0;
  let sunnahTotal = 0;
  let sunnahCompleted = 0;

  for (const item of activeItems) {
    const log = logMap.get(item.id);
    const status = log?.status || null;
    const isWajib = item.category === 'wajib';

    if (isWajib) wajibTotal += 1;
    else sunnahTotal += 1;

    if (status === WORSHIP_STATUS.UDZUR) {
      udzurCount += 1;
      if (isWajib) wajibCompleted += 1;
      continue;
    }

    effectiveTotal += 1;

    if (status === WORSHIP_STATUS.ON_TIME) {
      weightedPoints += 1;
      completedCount += 1;
      onTimeCount += 1;
      if (isWajib) wajibCompleted += 1;
      else sunnahCompleted += 1;
    } else if (status === WORSHIP_STATUS.LATE) {
      weightedPoints += 0.75;
      completedCount += 1;
      lateCount += 1;
      if (isWajib) wajibCompleted += 1;
      else sunnahCompleted += 1;
    } else if (status === WORSHIP_STATUS.MISSED) {
      missedCount += 1;
    }
  }

  let scorePercent = 0;
  if (effectiveTotal > 0) {
    scorePercent = Math.round((weightedPoints / effectiveTotal) * 100);
  } else if (udzurCount > 0 && activeItems.length > 0) {
    scorePercent = 100;
  }

  return {
    scorePercent,
    completedCount,
    totalCount: activeItems.length,
    effectiveTotal,
    onTimeCount,
    lateCount,
    missedCount,
    udzurCount,
    wajibCompleted,
    wajibTotal,
    sunnahCompleted,
    sunnahTotal,
  };
}

/**
 * Menghitung streak aktif dan streak terpanjang.
 * Satu hari dianggap "konsisten (streak)" apabila seluruh ibadah Wajib aktif
 * tercatat selesai (`on_time`, `late`, atau `udzur`).
 */
export function calculateStreaks(activeItems = [], allDailyLogs = [], referenceDate = toISODate()) {
  const wajibItems = activeItems.filter((item) => item.category === 'wajib');
  const targetItems = wajibItems.length > 0 ? wajibItems : activeItems;

  if (targetItems.length === 0 || allDailyLogs.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const targetIds = new Set(targetItems.map((i) => i.id));
  const validStatuses = new Set([
    WORSHIP_STATUS.ON_TIME,
    WORSHIP_STATUS.LATE,
    WORSHIP_STATUS.UDZUR,
  ]);

  // Kelompokkan log valid per tanggal
  const completedPerDate = new Map();
  for (const log of allDailyLogs) {
    if (!targetIds.has(log.itemId)) continue;
    if (!validStatuses.has(log.status)) continue;

    if (!completedPerDate.has(log.date)) {
      completedPerDate.set(log.date, new Set());
    }
    completedPerDate.get(log.date).add(log.itemId);
  }

  // Ambil daftar tanggal yang memenuhi syarat streak
  const qualifiedDates = [];
  for (const [date, doneSet] of completedPerDate.entries()) {
    if (doneSet.size >= targetIds.size) {
      qualifiedDates.push(date);
    }
  }

  if (qualifiedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  qualifiedDates.sort(); // ASC 'YYYY-MM-DD'
  const qualifiedSet = new Set(qualifiedDates);

  // Hitung longestStreak
  let longestStreak = 0;
  let running = 0;
  let prevDate = null;

  for (const date of qualifiedDates) {
    if (prevDate && addDays(prevDate, 1) === date) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevDate = date;
  }

  // Hitung currentStreak (jika hari ini belum penuh, cek mulai dari kemarin)
  let currentStreak = 0;
  let cursor = qualifiedSet.has(referenceDate)
    ? referenceDate
    : addDays(referenceDate, -1);

  while (qualifiedSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  return { currentStreak, longestStreak };
}

/**
 * Menghitung progres & estimasi tanggal Khatam Al-Qur'an (mushaf 604 halaman).
 */
export function calculateKhatamEstimate(
  readingLogs = [],
  dailyTarget = 4,
  totalMushafPages = 604
) {
  const totalPagesAllTime = readingLogs.reduce(
    (sum, log) => sum + (Number(log.pages) || 0),
    0
  );

  const khatamCount = Math.floor(totalPagesAllTime / totalMushafPages);
  const currentCyclePages = totalPagesAllTime % totalMushafPages;
  const remainingPages =
    currentCyclePages === 0 && totalPagesAllTime > 0
      ? totalMushafPages
      : totalMushafPages - currentCyclePages;
  const cycleProgressPercent = Math.min(
    100,
    Math.round((currentCyclePages / totalMushafPages) * 100)
  );

  // Hitung rata-rata halaman per hari berdasarkan rentang hari sejak catatan pertama (maks 30 hari terakhir)
  let avgPagesPerDay = Number(dailyTarget) || 4;
  let isBasedOnHistory = false;

  if (readingLogs.length > 0) {
    const today = toISODate();
    const thirtyDaysAgo = addDays(today, -29);
    const recentLogs = readingLogs.filter((l) => l.date >= thirtyDaysAgo && l.date <= today);

    if (recentLogs.length > 0) {
      const sortedDates = recentLogs.map((l) => l.date).sort();
      const firstDate = parseISODate(sortedDates[0]);
      const todayDate = parseISODate(today);
      const spanDays = Math.max(
        1,
        Math.min(30, Math.floor((todayDate - firstDate) / (1000 * 60 * 60 * 24)) + 1)
      );
      const recentPages = recentLogs.reduce((sum, l) => sum + (Number(l.pages) || 0), 0);
      if (recentPages > 0) {
        avgPagesPerDay = Number((recentPages / spanDays).toFixed(1));
        isBasedOnHistory = true;
      }
    }
  }

  const effectiveRate = avgPagesPerDay > 0 ? avgPagesPerDay : Math.max(1, Number(dailyTarget) || 4);
  const daysRemaining = Math.ceil(remainingPages / effectiveRate);
  const estimatedDate = addDays(toISODate(), daysRemaining);

  return {
    totalPagesAllTime,
    khatamCount,
    currentCyclePages,
    remainingPages,
    cycleProgressPercent,
    avgPagesPerDay: effectiveRate,
    isBasedOnHistory,
    daysRemaining,
    estimatedDate,
  };
}

/**
 * Membandingkan konsistensi 7 hari terakhir dengan 7 hari sebelumnya.
 * Skor konsistensi = rata-rata skor harian dari hari yang memiliki catatan ibadah.
 * Hari tanpa catatan tidak dihitung sebagai 0 agar perbandingan tetap adil
 * ketika pengguna baru mulai mencatat di tengah pekan.
 */
export function calculateWeeklyComparison(
  activeItems = [],
  allDailyLogs = [],
  allReadingLogs = [],
  referenceDate = toISODate()
) {
  const currentStart = addDays(referenceDate, -6);
  const currentEnd = referenceDate;
  const previousStart = addDays(referenceDate, -13);
  const previousEnd = addDays(referenceDate, -7);

  const logsByDate = new Map();
  for (const log of allDailyLogs) {
    if (!logsByDate.has(log.date)) logsByDate.set(log.date, []);
    logsByDate.get(log.date).push(log);
  }

  const summarizeWindow = (start, end) => {
    let scoreSum = 0;
    let activeDays = 0;
    let completedCount = 0;
    let missedCount = 0;

    let cursor = start;
    while (cursor <= end) {
      const dayLogs = logsByDate.get(cursor) || [];
      if (dayLogs.length > 0) {
        const calc = calculateDailyScore(activeItems, dayLogs);
        scoreSum += calc.scorePercent;
        activeDays += 1;
        completedCount += calc.completedCount;
        missedCount += calc.missedCount;
      }
      cursor = addDays(cursor, 1);
    }

    const pages = allReadingLogs
      .filter((log) => log.date >= start && log.date <= end)
      .reduce((sum, log) => sum + (Number(log.pages) || 0), 0);

    return {
      start,
      end,
      activeDays,
      avgScore: activeDays > 0 ? Math.round(scoreSum / activeDays) : 0,
      completedCount,
      missedCount,
      pages,
    };
  };

  const current = summarizeWindow(currentStart, currentEnd);
  const previous = summarizeWindow(previousStart, previousEnd);
  const hasComparison = previous.activeDays > 0;
  const delta = hasComparison ? current.avgScore - previous.avgScore : null;

  let trend = 'neutral';
  if (!hasComparison) {
    trend = current.activeDays > 0 ? 'new' : 'empty';
  } else if (delta > 0) {
    trend = 'up';
  } else if (delta < 0) {
    trend = 'down';
  }

  return {
    current,
    previous,
    delta,
    hasComparison,
    trend,
  };
}