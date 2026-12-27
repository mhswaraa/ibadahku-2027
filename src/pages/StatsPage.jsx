import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronLeft,
  ChevronRight,
  Award,
  AlertCircle,
  BookOpen,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Minus,
  Share2,
} from 'lucide-react';
import { db, WORSHIP_STATUS } from '../db/database';
import {
  toISODate,
  toMonthKey,
  shiftMonth,
  getDaysInMonth,
  isWeekend,
  formatMonthYear,
  formatDateShort,
  getMonthShortLabel,
  formatNumber,
  calculateDailyScore,
  calculateWeeklyComparison,
} from '../utils/format';
import ShareCardModal from '../components/ShareCardModal';
import { generateMonthlySummaryCard } from '../utils/shareCard';

const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function getHeatmapTileClass(score, hasLog) {
  if (!hasLog) return 'bg-[#f4f7ee] border-[#e4ecd6] text-[#8a997f]';
  if (score >= 80) return 'bg-[#4b8326] border-[#4b8326] text-white shadow-2xs';
  if (score >= 50) return 'bg-amber-200/90 border-amber-300 text-amber-950';
  return 'bg-rose-200/90 border-rose-300 text-rose-900';
}

/**
 * Komponen SVG Donut Chart multi-segmen (terinspirasi layar Nutrition Ratio referensi)
 */
function StatusDonutChart({ segments, centerValue, centerLabel }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
      <svg className="w-32 h-32 -rotate-90" viewBox="0 0 112 112">
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="#eef3e4"
          strokeWidth="14"
        />
        {total > 0 &&
          segments.map((seg) => {
            if (seg.value <= 0) return null;
            const ratio = seg.value / total;
            const dashLength = ratio * circumference;
            const offset = -accumulated * circumference;
            accumulated += ratio;
            return (
              <circle
                key={seg.key}
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={offset}
              />
            );
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="num-tabular text-xl font-extrabold text-[#1f2e17] leading-none">
          {centerValue}
        </span>
        <span className="text-[10px] font-semibold text-[#68775e] mt-1">
          {centerLabel}
        </span>
      </div>
    </div>
  );
}

/**
 * Grafik Batang Vertikal 12 Bulan bergaya referensi Statistics
 */
function TwelveMonthBarChart({
  title,
  subtitle,
  headlineValue,
  headlineUnit,
  data, // [{ label, value }]
  selectedIdx,
  onSelectIdx,
  valueSuffix = '',
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <section className="glass-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-[#1f2e17]">{title}</h2>
          <p className="text-[11px] text-[#68775e]">{subtitle}</p>
        </div>
        <div className="text-right">
          <p className="num-tabular text-xl font-extrabold text-[#1f2e17] leading-none">
            {headlineValue}
            <span className="text-xs font-semibold text-[#68775e] ml-1">
              {headlineUnit}
            </span>
          </p>
        </div>
      </div>

      {/* Area Grafik 12 Batang */}
      <div className="pt-6">
        <div className="grid grid-cols-12 gap-1.5 items-end h-36">
          {data.map((d, idx) => {
            const isSelected = idx === selectedIdx;
            const heightPct = d.value > 0 ? Math.max(10, Math.round((d.value / maxVal) * 100)) : 6;
            return (
              <button
                key={d.label}
                type="button"
                onClick={() => onSelectIdx(idx)}
                className="relative flex flex-col items-center justify-end h-full group focus:outline-none"
                title={`${d.label}: ${d.value}${valueSuffix}`}
              >
                {/* Floating Green Badge pada batang aktif */}
                {isSelected && (
                  <span className="num-tabular absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#3f721e] text-white text-[10px] font-bold whitespace-nowrap shadow-xs z-10">
                    {formatNumber(d.value)}
                    {valueSuffix}
                  </span>
                )}
                <div
                  className={`w-full rounded-t-lg rounded-b-sm transition-all duration-300 ${
                    isSelected
                      ? 'bg-[#3f721e]'
                      : d.value > 0
                        ? 'bg-[#b7db8c] group-hover:bg-[#8ec15b]'
                        : 'bg-[#edf2e3]'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </button>
            );
          })}
        </div>

        {/* Label Bulan Jan - Des */}
        <div className="grid grid-cols-12 gap-1.5 mt-2">
          {data.map((d, idx) => (
            <span
              key={d.label}
              className={`text-[9px] text-center truncate ${
                idx === selectedIdx
                  ? 'font-extrabold text-[#38661a]'
                  : 'font-medium text-[#7b8b70]'
              }`}
            >
              {d.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function StatsPage({ showToast }) {
  const [mode, setMode] = useState('monthly'); // 'monthly' | 'yearly'
  const [selectedMonth, setSelectedMonth] = useState(() => toMonthKey());
  const [selectedYear, setSelectedYear] = useState(2027);
  const [focusedDate, setFocusedDate] = useState(null);
  const [activeScoreBarIdx, setActiveScoreBarIdx] = useState(new Date().getMonth());
  const [activeReadBarIdx, setActiveReadBarIdx] = useState(new Date().getMonth());
  const [shareCard, setShareCard] = useState(null);

  // Query IndexedDB
  const worshipItems = useLiveQuery(() => db.worshipItems.toArray(), []);
  const allDailyLogs = useLiveQuery(() => db.dailyLogs.toArray(), []);
  const allReadingLogs = useLiveQuery(() => db.readingLogs.toArray(), []);

  const itemsList = worshipItems || [];
  const activeItems = useMemo(
    () => itemsList.filter((item) => item.active === 1),
    [itemsList]
  );
  const itemById = useMemo(
    () => new Map(itemsList.map((item) => [item.id, item])),
    [itemsList]
  );

  /* ---------------------------------------------------------
   * PERBANDINGAN PEKANAN (7 HARI TERAKHIR vs 7 HARI SEBELUMNYA)
   * --------------------------------------------------------- */
  const weeklyData = useMemo(
    () =>
      calculateWeeklyComparison(
        activeItems,
        allDailyLogs || [],
        allReadingLogs || [],
        toISODate()
      ),
    [activeItems, allDailyLogs, allReadingLogs]
  );

  const weeklyTrend = useMemo(() => {
    const { trend, delta } = weeklyData;

    if (trend === 'up') {
      const value = Math.abs(delta);
      return {
        Icon: TrendingUp,
        iconClass: 'bg-[#ebf3dc] text-[#4b8326]',
        badge: `+${value}%`,
        badgeClass: 'bg-[#ebf3dc] text-[#38661a]',
        headline: `+${value}% lebih konsisten dari pekan lalu`,
        accent: 'text-[#38661a]',
        caption: 'Pertahankan ritme ibadahmu — langkah kecil yang konsisten itu berharga.',
      };
    }
    if (trend === 'down') {
      const value = Math.abs(delta);
      return {
        Icon: TrendingDown,
        iconClass: 'bg-rose-50 text-rose-500',
        badge: `-${value}%`,
        badgeClass: 'bg-rose-50 text-rose-600',
        headline: `${value}% lebih rendah dari pekan lalu`,
        accent: 'text-rose-600',
        caption: 'Tidak apa-apa, ini pekan baru. Mulai lagi dari satu ibadah wajib.',
      };
    }
    if (trend === 'neutral') {
      return {
        Icon: Minus,
        iconClass: 'bg-amber-50 text-amber-600',
        badge: 'Stabil',
        badgeClass: 'bg-amber-50 text-amber-700',
        headline: 'Sama konsistennya dengan pekan lalu',
        accent: 'text-amber-700',
        caption: 'Konsistensi terjaga. Tambah satu amalan sunnah agar makin tumbuh.',
      };
    }
    if (trend === 'new') {
      return {
        Icon: TrendingUp,
        iconClass: 'bg-[#ebf3dc] text-[#4b8326]',
        badge: 'Pekan Pertama',
        badgeClass: 'bg-[#ebf3dc] text-[#38661a]',
        headline: 'Pekan ini mulai terisi',
        accent: 'text-[#38661a]',
        caption:
          'Belum ada catatan pekan sebelumnya untuk dibandingkan. Terus catat setiap hari agar trennya terlihat.',
      };
    }
    return {
      Icon: Minus,
      iconClass: 'bg-[#eef3e4] text-[#68775e]',
      badge: 'Belum Ada Data',
      badgeClass: 'bg-[#eef3e4] text-[#5c6d52]',
      headline: 'Belum ada catatan ibadah pekan ini',
      accent: 'text-[#4c5d43]',
      caption: 'Catat ibadah pertamamu di Beranda untuk melihat perbandingan pekanan.',
    };
  }, [weeklyData]);

  const handleOpenMonthlyShare = () => {
    const monthLabel = formatMonthYear(selectedMonth);
    const totalDays = getDaysInMonth(selectedMonth);
    const completedWorship = monthlyData.days.reduce(
      (sum, d) => sum + d.completedCount,
      0
    );

    const dataUrl = generateMonthlySummaryCard({
      monthLabel,
      avgScore: monthlyData.avgScore,
      activeDays: monthlyData.activeDayCount,
      totalDays,
      completedWorship,
      tilawahPages: monthlyData.totalPagesMonth,
      onTimeCount: monthlyData.statusCounts.onTime,
    });

    setShareCard({
      dataUrl,
      title: 'Kartu Ringkasan Bulanan',
      subtitle: `${monthLabel} · ${monthlyData.avgScore}% rata-rata`,
      filename: `ibadahku-rekap-${selectedMonth}.png`,
      shareTitle: `Rekap Ibadah ${monthLabel} — IbadahKu 2027`,
      shareText: `Ringkasan konsistensi ibadah ${monthLabel}: skor rata-rata ${monthlyData.avgScore}%, ${monthlyData.activeDayCount} hari aktif, ${monthlyData.totalPagesMonth} halaman tilawah.`,
    });
  };

  /* ---------------------------------------------------------
   * DATA MODE BULANAN (HEATMAP, DONUT, & INSIGHT)
   * --------------------------------------------------------- */
  const monthlyData = useMemo(() => {
    const logs = (allDailyLogs || []).filter((l) => l.month === selectedMonth);
    const reads = (allReadingLogs || []).filter((r) => r.month === selectedMonth);

    // Kelompokkan log per tanggal
    const logsByDate = new Map();
    for (const log of logs) {
      if (!logsByDate.has(log.date)) logsByDate.set(log.date, []);
      logsByDate.get(log.date).push(log);
    }

    const totalDays = getDaysInMonth(selectedMonth);
    const [yearNum, monthNum] = selectedMonth.split('-').map(Number);
    // Offset kolom kalender (Senin = 0 ... Minggu = 6)
    const firstDayJs = new Date(yearNum, monthNum - 1, 1).getDay();
    const startOffset = (firstDayJs + 6) % 7;

    const days = [];
    let scoreSum = 0;
    let activeDayCount = 0;

    for (let day = 1; day <= totalDays; day += 1) {
      const iso = `${selectedMonth}-${String(day).padStart(2, '0')}`;
      const dateLogs = logsByDate.get(iso) || [];
      const hasLog = dateLogs.length > 0;
      const calc = calculateDailyScore(activeItems, dateLogs);
      if (hasLog) {
        scoreSum += calc.scorePercent;
        activeDayCount += 1;
      }
      days.push({
        day,
        iso,
        weekend: isWeekend(iso),
        hasLog,
        score: calc.scorePercent,
        completedCount: calc.completedCount,
        totalCount: calc.totalCount,
        missedCount: calc.missedCount,
      });
    }

    const avgScore = activeDayCount > 0 ? Math.round(scoreSum / activeDayCount) : 0;

    // Hitung rasio status
    let onTime = 0;
    let late = 0;
    let missed = 0;
    let udzur = 0;
    const reasonCounts = new Map();
    const itemStats = new Map();

    for (const log of logs) {
      if (log.status === WORSHIP_STATUS.ON_TIME) onTime += 1;
      else if (log.status === WORSHIP_STATUS.LATE) late += 1;
      else if (log.status === WORSHIP_STATUS.MISSED) {
        missed += 1;
        if (log.reason) {
          reasonCounts.set(log.reason, (reasonCounts.get(log.reason) || 0) + 1);
        }
      } else if (log.status === WORSHIP_STATUS.UDZUR) udzur += 1;

      if (!itemStats.has(log.itemId)) {
        itemStats.set(log.itemId, { done: 0, missed: 0, total: 0 });
      }
      const stat = itemStats.get(log.itemId);
      stat.total += 1;
      if (log.status === WORSHIP_STATUS.ON_TIME || log.status === WORSHIP_STATUS.LATE) {
        stat.done += 1;
      } else if (log.status === WORSHIP_STATUS.MISSED) {
        stat.missed += 1;
      }
    }

    // Ibadah paling konsisten & paling sering terlewat
    let mostConsistent = null;
    let mostMissed = null;

    for (const [itemId, stat] of itemStats.entries()) {
      const name = itemById.get(itemId)?.name || `Ibadah #${itemId}`;
      if (stat.done > 0 && (!mostConsistent || stat.done > mostConsistent.count)) {
        mostConsistent = { name, count: stat.done };
      }
      if (stat.missed > 0 && (!mostMissed || stat.missed > mostMissed.count)) {
        mostMissed = { name, count: stat.missed };
      }
    }

    const topReasons = Array.from(reasonCounts.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    const totalPagesMonth = reads.reduce((sum, r) => sum + (Number(r.pages) || 0), 0);

    return {
      startOffset,
      days,
      avgScore,
      activeDayCount,
      totalPagesMonth,
      statusCounts: { onTime, late, missed, udzur, total: onTime + late + missed + udzur },
      mostConsistent,
      mostMissed,
      topReasons,
    };
  }, [allDailyLogs, allReadingLogs, selectedMonth, activeItems, itemById]);

  /* ---------------------------------------------------------
   * DATA MODE TAHUNAN (12 BULAN)
   * --------------------------------------------------------- */
  const yearlyData = useMemo(() => {
    const yearPrefix = `${selectedYear}-`;
    const logsYear = (allDailyLogs || []).filter((l) => l.month?.startsWith(yearPrefix));
    const readsYear = (allReadingLogs || []).filter((r) => r.month?.startsWith(yearPrefix));

    const scoreBars = [];
    const readBars = [];
    let yearScoreSum = 0;
    let monthsWithLogs = 0;
    let totalYearPages = 0;

    for (let m = 0; m < 12; m += 1) {
      const monthKey = `${selectedYear}-${String(m + 1).padStart(2, '0')}`;
      const label = getMonthShortLabel(m);

      const mLogs = logsYear.filter((l) => l.month === monthKey);
      const logsByDate = new Map();
      for (const l of mLogs) {
        if (!logsByDate.has(l.date)) logsByDate.set(l.date, []);
        logsByDate.get(l.date).push(l);
      }

      let monthScoreTotal = 0;
      for (const [, dateLogs] of logsByDate.entries()) {
        monthScoreTotal += calculateDailyScore(activeItems, dateLogs).scorePercent;
      }

      const monthAvg =
        logsByDate.size > 0 ? Math.round(monthScoreTotal / logsByDate.size) : 0;
      if (logsByDate.size > 0) {
        yearScoreSum += monthAvg;
        monthsWithLogs += 1;
      }

      const monthPages = readsYear
        .filter((r) => r.month === monthKey)
        .reduce((sum, r) => sum + (Number(r.pages) || 0), 0);
      totalYearPages += monthPages;

      scoreBars.push({ label, value: monthAvg });
      readBars.push({ label, value: monthPages });
    }

    const yearlyAvgScore =
      monthsWithLogs > 0 ? Math.round(yearScoreSum / monthsWithLogs) : 0;

    return {
      scoreBars,
      readBars,
      yearlyAvgScore,
      totalYearPages,
      khatamEstimateYear: (totalYearPages / 604).toFixed(1),
    };
  }, [allDailyLogs, allReadingLogs, selectedYear, activeItems]);

  const donutSegments = [
    {
      key: 'on_time',
      label: 'Tepat Waktu',
      value: monthlyData.statusCounts.onTime,
      color: '#4b8326',
    },
    {
      key: 'late',
      label: 'Terlambat',
      value: monthlyData.statusCounts.late,
      color: '#f59e0b',
    },
    {
      key: 'missed',
      label: 'Terlewat',
      value: monthlyData.statusCounts.missed,
      color: '#f87171',
    },
    {
      key: 'udzur',
      label: 'Udzur',
      value: monthlyData.statusCounts.udzur,
      color: '#a855f7',
    },
  ];

  const focusedDayObj = monthlyData.days.find((d) => d.iso === focusedDate) || null;

  return (
    <div className="space-y-4">
      {/* Header & Switcher Pill Bulanan / Tahunan */}
      <header className="space-y-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4b8326]">
            Evaluasi & Statistik
          </p>
          <h1 className="text-xl font-extrabold text-[#1f2e17]">Laporan & Tren</h1>
        </div>

        <div className="soft-pill p-1 rounded-full grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setMode('monthly')}
            className={`py-2 rounded-full text-xs font-bold transition-all ${
              mode === 'monthly'
                ? 'bg-[#4b8326] text-white shadow-xs'
                : 'text-[#5c6d52] hover:text-[#1f2e17]'
            }`}
          >
            Bulanan
          </button>
          <button
            type="button"
            onClick={() => setMode('yearly')}
            className={`py-2 rounded-full text-xs font-bold transition-all ${
              mode === 'yearly'
                ? 'bg-[#4b8326] text-white shadow-xs'
                : 'text-[#5c6d52] hover:text-[#1f2e17]'
            }`}
          >
            Tahunan ({selectedYear})
          </button>
        </div>
      </header>

      {/* Perbandingan 7 Hari Terakhir vs 7 Hari Sebelumnya */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${weeklyTrend.iconClass}`}
            >
              <weeklyTrend.Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#1f2e17]">
                Perbandingan Pekanan
              </h2>
              <p className="num-tabular text-[11px] text-[#68775e]">
                {formatDateShort(weeklyData.current.start)} –{' '}
                {formatDateShort(weeklyData.current.end)}
              </p>
            </div>
          </div>
          <span
            className={`num-tabular px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${weeklyTrend.badgeClass}`}
          >
            {weeklyTrend.badge}
          </span>
        </div>

        <div>
          <p className={`text-sm font-extrabold leading-snug ${weeklyTrend.accent}`}>
            {weeklyTrend.headline}
          </p>
          <p className="text-[11px] text-[#68775e] leading-relaxed mt-1">
            {weeklyTrend.caption}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-2xl bg-[#f3f8ea] border border-[#dceac4]">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#68775e]">
              7 Hari Terakhir
            </p>
            <p className="num-tabular text-xl font-extrabold text-[#1f2e17] leading-none mt-1.5">
              {weeklyData.current.avgScore}%
            </p>
            <p className="num-tabular text-[10px] font-semibold text-[#5c6d52] mt-1">
              {weeklyData.current.activeDays} hari aktif · {weeklyData.current.pages} hal
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-[#f8faf5] border border-[#e4ecd6]">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#68775e]">
              Pekan Sebelumnya
            </p>
            <p className="num-tabular text-xl font-extrabold text-[#1f2e17] leading-none mt-1.5">
              {weeklyData.previous.activeDays > 0
                ? `${weeklyData.previous.avgScore}%`
                : '—'}
            </p>
            <p className="num-tabular text-[10px] font-semibold text-[#5c6d52] mt-1">
              {weeklyData.previous.activeDays > 0
                ? `${weeklyData.previous.activeDays} hari aktif · ${weeklyData.previous.pages} hal`
                : 'Belum ada catatan'}
            </p>
          </div>
        </div>
      </section>

      {/* =======================================================
          MODE BULANAN
         ======================================================= */}
      {mode === 'monthly' && (
        <div className="space-y-4">
          {/* Pemilih Bulan */}
          <div className="glass-card px-3 py-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setSelectedMonth(shiftMonth(selectedMonth, -1));
                setFocusedDate(null);
              }}
              className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#1f2e17]">
              <CalendarDays className="w-4 h-4 text-[#4b8326]" />
              <span>{formatMonthYear(selectedMonth)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedMonth(shiftMonth(selectedMonth, 1));
                setFocusedDate(null);
              }}
              className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Tombol Bagikan Kartu Ringkasan Bulanan */}
          <button
            type="button"
            onClick={handleOpenMonthlyShare}
            className="glass-card w-full p-4 flex items-center justify-between gap-3 text-left hover:border-[#4b8326]/50 active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#1f2e17]">
                  Bagikan Kartu Ringkasan Bulanan
                </p>
                <p className="text-[11px] text-[#68775e]">
                  PNG 1080×1350 · statistik agregat, tanpa isi muhasabah
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#7b8b70] shrink-0" />
          </button>

          {/* Kalender Heatmap Bulanan (1 - 31) */}
          <section className="glass-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#1f2e17]">
                  Kalender Konsistensi
                </h2>
                <p className="num-tabular text-[11px] text-[#68775e]">
                  Rata-rata {monthlyData.avgScore}% · {monthlyData.activeDayCount} hari aktif
                </p>
              </div>
              <span className="num-tabular px-2.5 py-1 rounded-full bg-[#ebf3dc] text-[#38661a] text-xs font-extrabold">
                {monthlyData.totalPagesMonth} hal
              </span>
            </div>

            {/* Header Nama Hari (Sabtu & Minggu berwarna berbeda) */}
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {WEEKDAY_HEADERS.map((dayName, idx) => (
                <span
                  key={dayName}
                  className={`text-[10px] font-bold ${
                    idx >= 5 ? 'text-rose-500' : 'text-[#738468]'
                  }`}
                >
                  {dayName}
                </span>
              ))}
            </div>

            {/* Grid Tanggal 1-31 */}
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: monthlyData.startOffset }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}

              {monthlyData.days.map((d) => {
                const isSelected = focusedDate === d.iso;
                const tileClass = getHeatmapTileClass(d.score, d.hasLog);
                // Teks akhir pekan tetap terlihat menonjol saat tidak berwarna hijau tua
                const weekendTextClass =
                  d.weekend && !(d.hasLog && d.score >= 80) ? '!text-rose-600' : '';

                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setFocusedDate(isSelected ? null : d.iso)}
                    className={`num-tabular aspect-square rounded-xl border text-xs font-bold flex flex-col items-center justify-center transition-all active:scale-95 ${tileClass} ${weekendTextClass} ${
                      isSelected ? 'ring-2 ring-[#1f2e17] ring-offset-1' : ''
                    }`}
                  >
                    <span>{d.day}</span>
                  </button>
                );
              })}
            </div>

            {/* Detail Tanggal yang Diketuk */}
            {focusedDayObj && (
              <div className="p-3 rounded-2xl bg-[#f4f7ee] border border-[#dce7cb] flex items-center justify-between text-xs animate-fade-in">
                <div>
                  <p className="font-bold text-[#1f2e17]">
                    {formatDateShort(focusedDayObj.iso)}
                  </p>
                  <p className="num-tabular text-[11px] text-[#5c6d52]">
                    {focusedDayObj.hasLog
                      ? `${focusedDayObj.completedCount}/${focusedDayObj.totalCount} ibadah selesai · ${focusedDayObj.missedCount} terlewat`
                      : 'Belum ada catatan ibadah'}
                  </p>
                </div>
                <span className="num-tabular px-2.5 py-1 rounded-full bg-[#4b8326] text-white font-extrabold">
                  {focusedDayObj.score}%
                </span>
              </div>
            )}

            {/* Legenda Heatmap */}
            <div className="flex items-center justify-between pt-2 border-t border-[#e8efdc] text-[10px] text-[#68775e]">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#4b8326]" />
                Lengkap (≥80%)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-300" />
                Cukup
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-300" />
                Kurang
              </span>
              <span className="text-rose-600 font-bold">Akhir Pekan</span>
            </div>
          </section>

          {/* Donut Chart Rasio Status Ibadah (Gaya Referensi Nutrition Ratio) */}
          <section className="glass-card p-5 space-y-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Rasio Ibadah</h2>
              <p className="text-[11px] text-[#68775e]">
                Proporsi status catatan bulan ini
              </p>
            </div>

            <div className="flex items-center justify-between gap-4">
              <StatusDonutChart
                segments={donutSegments}
                centerValue={`${monthlyData.avgScore}%`}
                centerLabel="Skor Rata²"
              />

              <div className="flex-1 space-y-2.5">
                {donutSegments.map((seg) => {
                  const pct =
                    monthlyData.statusCounts.total > 0
                      ? Math.round((seg.value / monthlyData.statusCounts.total) * 100)
                      : 0;
                  return (
                    <div
                      key={seg.key}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="flex items-center gap-2 text-[#4c5d43] font-semibold">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.label}
                      </span>
                      <span className="num-tabular font-extrabold text-[#1f2e17]">
                        {pct}%
                        <span className="text-[10px] font-medium text-[#7b8b70] ml-1">
                          ({seg.value})
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Sorotan: Paling Konsisten & Paling Sering Terlewat */}
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-card p-4 space-y-1.5">
              <div className="w-8 h-8 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-semibold text-[#68775e]">Paling Konsisten</p>
              <p className="text-sm font-extrabold text-[#1f2e17] truncate">
                {monthlyData.mostConsistent?.name || '-'}
              </p>
              <p className="num-tabular text-[11px] font-bold text-[#4b8326]">
                {monthlyData.mostConsistent
                  ? `${monthlyData.mostConsistent.count}x terlaksana`
                  : 'Belum ada data'}
              </p>
            </div>

            <div className="glass-card p-4 space-y-1.5">
              <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
                <AlertCircle className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-semibold text-[#68775e]">Sering Terlewat</p>
              <p className="text-sm font-extrabold text-[#1f2e17] truncate">
                {monthlyData.mostMissed?.name || 'Tidak ada'}
              </p>
              <p className="num-tabular text-[11px] font-bold text-rose-600">
                {monthlyData.mostMissed
                  ? `${monthlyData.mostMissed.count}x terlewat`
                  : 'Pertahankan!'}
              </p>
            </div>
          </div>

          {/* Alasan Terbanyak Saat Terlewat */}
          <section className="glass-card p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[#1f2e17]">
              Alasan Terbanyak Saat Terlewat
            </h2>

            {monthlyData.topReasons.length === 0 ? (
              <p className="text-xs text-[#68775e] py-2">
                Belum ada catatan alasan terlewat pada bulan ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {monthlyData.topReasons.map((r) => {
                  const maxCount = monthlyData.topReasons[0].count || 1;
                  const pct = Math.round((r.count / maxCount) * 100);
                  return (
                    <div key={r.reason} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1f2e17] capitalize">
                          {r.reason}
                        </span>
                        <span className="num-tabular font-bold text-rose-600">
                          {r.count} kali
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#eef3e4] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-rose-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =======================================================
          MODE TAHUNAN (2027)
         ======================================================= */}
      {mode === 'yearly' && (
        <div className="space-y-4">
          {/* Pemilih Tahun */}
          <div className="glass-card px-3 py-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y - 1)}
              className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
              aria-label="Tahun sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#1f2e17]">
              <TrendingUp className="w-4 h-4 text-[#4b8326]" />
              <span className="num-tabular">Ringkasan Tahun {selectedYear}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y + 1)}
              className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
              aria-label="Tahun berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Grafik Batang 12 Bulan: Konsistensi Ibadah (%) */}
          <TwelveMonthBarChart
            title="Konsistensi Ibadah"
            subtitle={`Rata-rata skor bulanan ${selectedYear}`}
            headlineValue={`${yearlyData.yearlyAvgScore}%`}
            headlineUnit="rata²"
            data={yearlyData.scoreBars}
            selectedIdx={activeScoreBarIdx}
            onSelectIdx={setActiveScoreBarIdx}
            valueSuffix="%"
          />

          {/* Grafik Batang 12 Bulan: Total Halaman Tilawah */}
          <TwelveMonthBarChart
            title="Tilawah Al-Qur'an"
            subtitle={`Total halaman dibaca sepanjang ${selectedYear}`}
            headlineValue={formatNumber(yearlyData.totalYearPages)}
            headlineUnit="hal"
            data={yearlyData.readBars}
            selectedIdx={activeReadBarIdx}
            onSelectIdx={setActiveReadBarIdx}
            valueSuffix=" hal"
          />

          {/* Ringkasan Khatam Tahunan */}
          <section className="glass-card p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#1f2e17]">
                  Akumulasi Khatam {selectedYear}
                </p>
                <p className="num-tabular text-[11px] text-[#68775e]">
                  {formatNumber(yearlyData.totalYearPages)} halaman dari 604 hal/mushaf
                </p>
              </div>
            </div>
            <span className="num-tabular px-3 py-1.5 rounded-full bg-[#4b8326] text-white text-xs font-extrabold shrink-0">
              {yearlyData.khatamEstimateYear}x
            </span>
          </section>
        </div>
      )}

      {/* Modal Pratinjau & Bagikan Kartu Ringkasan Bulanan */}
      {shareCard && (
        <ShareCardModal
          {...shareCard}
          onClose={() => setShareCard(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}