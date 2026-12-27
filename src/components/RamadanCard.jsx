import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Circle,
  Lock,
  MoonStar,
  Sparkles,
} from 'lucide-react';
import { db } from '../db/database';
import { formatDateShort, toMonthKey } from '../utils/format';
import {
  RAMADAN_1448,
  RAMADAN_ITEMS,
  getRamadanPhase,
  isLastTenNights,
  ramadanLogId,
  summarizeQadha,
} from '../utils/ramadan';
import QadhaTrackerModal from './QadhaTrackerModal';

const KHATAM_PAGES_PER_DAY = 20; // 1 juz ≈ 20 halaman
const KHATAM_TOTAL_PAGES = 604; // 30 juz

function getPhaseHeadline(phase) {
  if (phase.status === 'before') {
    return {
      title: 'Menuju Ramadhan 1448 H',
      badge: `${phase.daysUntil} hari lagi`,
      caption: `Bulan puasa diperkirakan ${RAMADAN_1448.label}. Siapkan niat, target tilawah, dan qadha puasamu.`,
      ratio: null,
    };
  }
  if (phase.status === 'during') {
    return {
      title: `Hari ke-${phase.day} Ramadhan`,
      badge: phase.daysLeft > 0 ? `Sisa ${phase.daysLeft} hari` : 'Malam terakhir',
      caption: `${phase.phaseLabel} · Idul Fitri diperkirakan 10 Mar 2027.`,
      ratio: phase.day / RAMADAN_1448.totalDays,
    };
  }
  return {
    title: 'Ramadhan 1448 H telah usai',
    badge: `Idul Fitri ${RAMADAN_1448.eidDate.slice(8, 10)} Mar 2027`,
    caption: `Taqabbalallahu minna wa minkum. ${phase.daysSinceEnd} hari setelah Idul Fitri — jangan lupa melunasi qadha puasa.`,
    ratio: 1,
  };
}

/**
 * Kartu khusus Beranda saat Mode Ramadhan aktif.
 * - Checklist 5 amalan (Qiyamul Lail hanya 10 malam terakhir)
 * - Target khatam 1 juz/hari (20 halaman)
 * - Ringkasan & pelacak hutang/qadha puasa sepanjang tahun
 */
export default function RamadanCard({ selectedDate, showToast }) {
  const [showQadha, setShowQadha] = useState(false);

  const dateLogs = useLiveQuery(
    () => db.ramadanLogs.where('date').equals(selectedDate).toArray(),
    [selectedDate]
  );
  const allRamadanLogs = useLiveQuery(() => db.ramadanLogs.toArray(), []);
  const qadhaLogs = useLiveQuery(() => db.qadhaLogs.toArray(), []);
  const dateReadings = useLiveQuery(
    () => db.readingLogs.where('date').equals(selectedDate).toArray(),
    [selectedDate]
  );
  const ramadanReadings = useLiveQuery(
    () =>
      db.readingLogs
        .where('date')
        .between(RAMADAN_1448.startDate, RAMADAN_1448.endDate, true, true)
        .toArray(),
    []
  );

  const phase = useMemo(() => getRamadanPhase(selectedDate), [selectedDate]);
  const headline = useMemo(() => getPhaseHeadline(phase), [phase]);

  const doneSet = useMemo(
    () => new Set((dateLogs || []).map((log) => log.item)),
    [dateLogs]
  );

  const day = phase.day;
  const lastTen = isLastTenNights(day);
  const canCheck = phase.status === 'during';

  const availableItems = useMemo(
    () => RAMADAN_ITEMS.filter((item) => !item.onlyLastTen || lastTen),
    [lastTen]
  );
  const doneAvailable = availableItems.filter((item) => doneSet.has(item.key)).length;

  const todayPages = useMemo(
    () => (dateReadings || []).reduce((sum, r) => sum + (Number(r.pages) || 0), 0),
    [dateReadings]
  );
  const todayPercent = Math.min(
    100,
    Math.round((todayPages / KHATAM_PAGES_PER_DAY) * 100)
  );

  const ramadanPages = useMemo(
    () => (ramadanReadings || []).reduce((sum, r) => sum + (Number(r.pages) || 0), 0),
    [ramadanReadings]
  );
  const ramadanPercent = Math.min(
    100,
    Math.round((ramadanPages / KHATAM_TOTAL_PAGES) * 100)
  );
  const ramadanJuz = (ramadanPages / KHATAM_PAGES_PER_DAY).toFixed(1);

  const qadhaSummary = useMemo(() => summarizeQadha(qadhaLogs || []), [qadhaLogs]);

  const monthSummary = useMemo(() => {
    const counts = {};
    for (const log of allRamadanLogs || []) {
      if (log.date >= RAMADAN_1448.startDate && log.date <= RAMADAN_1448.endDate) {
        counts[log.item] = (counts[log.item] || 0) + 1;
      }
    }
    return counts;
  }, [allRamadanLogs]);

  const handleToggleItem = async (item) => {
    if (!canCheck) {
      showToast(
        phase.status === 'before'
          ? `Checklist Ramadhan aktif mulai ${formatDateShort(RAMADAN_1448.startDate)}`
          : 'Pilih tanggal di bulan Ramadhan untuk mengisi checklist',
        'error'
      );
      return;
    }
    if (item.onlyLastTen && !lastTen) {
      showToast('Qiyamul Lail dimulai pada 10 malam terakhir (malam ke-21)', 'error');
      return;
    }

    const id = ramadanLogId(selectedDate, item.key);
    if (doneSet.has(item.key)) {
      await db.ramadanLogs.delete(id);
    } else {
      await db.ramadanLogs.put({
        id,
        date: selectedDate,
        month: toMonthKey(selectedDate),
        item: item.key,
        done: 1,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const checklistHint =
    phase.status === 'before'
      ? `Checklist bisa dicentang mulai ${formatDateShort(RAMADAN_1448.startDate)}.`
      : phase.status === 'during'
        ? `Hari ke-${phase.day} · ${phase.phaseLabel}`
        : 'Pilih tanggal 8 Feb – 9 Mar 2027 di Beranda untuk melihat & mengisi checklist.';

  return (
    <div className="space-y-3">
      {/* Hero Ramadhan */}
      <section
        className="rounded-3xl p-4 text-white overflow-hidden relative border border-[#2c4a2c]"
        style={{
          background:
            'linear-gradient(140deg, #17332a 0%, #2b5733 52%, #6c8b2b 100%)',
          boxShadow: '0 16px 30px -16px rgba(23, 51, 42, 0.7)',
        }}
      >
        <div className="absolute -right-10 -top-12 w-36 h-36 rounded-full bg-white/8 pointer-events-none" />
        <div className="absolute right-10 -bottom-12 w-24 h-24 rounded-full bg-white/6 pointer-events-none" />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <MoonStar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/70">
                Ramadhan 1448 H
              </p>
              <h2 className="text-base font-extrabold leading-tight mt-0.5">
                {headline.title}
              </h2>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-bold text-white/95 shrink-0 whitespace-nowrap">
            {headline.badge}
          </span>
        </div>

        <p className="relative text-[11px] leading-relaxed text-white/80 mt-3">
          {headline.caption}
        </p>

        {headline.ratio !== null && (
          <div className="relative mt-3">
            <div className="w-full h-1.5 rounded-full bg-white/18 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#f4dea3] transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round(headline.ratio * 100))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-semibold text-white/70 mt-1.5">
              <span>{formatDateShort(RAMADAN_1448.startDate)}</span>
              <span className="num-tabular">
                {phase.status === 'during'
                  ? `Hari ${phase.day}/${RAMADAN_1448.totalDays}`
                  : '30 hari'}
              </span>
              <span>{formatDateShort(RAMADAN_1448.endDate)}</span>
            </div>
          </div>
        )}

        {phase.status === 'after' && (
          <div className="relative grid grid-cols-5 gap-1.5 mt-3">
            {[
              { key: 'puasa', label: 'Puasa', value: `${monthSummary.puasa || 0}/30` },
              { key: 'tarawih', label: 'Tarawih', value: `${monthSummary.tarawih || 0} hr` },
              { key: 'witir', label: 'Witir', value: `${monthSummary.witir || 0} hr` },
              { key: 'qiyamul_lail', label: 'Qiyam', value: `${monthSummary.qiyamul_lail || 0} mlm` },
              { key: 'zakat_fitrah', label: 'Zakat', value: `${monthSummary.zakat_fitrah || 0}x` },
            ].map((tile) => (
              <div
                key={tile.key}
                className="rounded-xl bg-white/12 px-1 py-1.5 text-center"
              >
                <p className="text-[9px] font-semibold text-white/70 leading-none">
                  {tile.label}
                </p>
                <p className="num-tabular text-[11px] font-extrabold mt-1 leading-none">
                  {tile.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Checklist 5 Amalan Ramadhan */}
      <section className="glass-card p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div>
            <h3 className="text-sm font-extrabold text-[#1f2e17]">
              Checklist Ramadhan
            </h3>
            <p className="text-[11px] text-[#68775e]">{checklistHint}</p>
          </div>
          <span className="num-tabular text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#ebf3dc] text-[#38661a] shrink-0">
            {doneAvailable}/{availableItems.length}
          </span>
        </div>

        {RAMADAN_ITEMS.map((item) => {
          const isDone = doneSet.has(item.key);
          const locked = item.onlyLastTen && !lastTen;
          const disabled = !canCheck || locked;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleToggleItem(item)}
              aria-pressed={isDone}
              className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                !canCheck
                  ? 'bg-[#fafcf7] border-[#e4ecd6] opacity-70 cursor-not-allowed'
                  : isDone
                    ? 'bg-[#f3f9ea] border-[#c4dfa0] active:scale-[0.99]'
                    : 'bg-[#fafcf7] border-[#e4ecd6] hover:border-[#c5d7aa] active:scale-[0.99]'
              }`}
            >
              {!canCheck || locked ? (
                <Lock className="w-4 h-4 text-[#93a487] shrink-0" />
              ) : isDone ? (
                <CheckCircle2 className="w-4 h-4 text-[#4b8326] shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-[#c5d7aa] shrink-0" />
              )}
              <span className="flex-1 min-w-0">
                <span
                  className={`block text-xs font-bold leading-tight ${
                    disabled ? 'text-[#7b8b70]' : 'text-[#1f2e17]'
                  }`}
                >
                  {item.label}
                </span>
                <span className="block text-[10px] text-[#68775e] mt-0.5">
                  {locked
                    ? 'Aktif pada 10 malam terakhir (malam ke-21)'
                    : isDone
                      ? `Sudah dicatat · ${item.hint}`
                      : item.hint}
                </span>
              </span>
              {isDone && !disabled && (
                <span className="text-[10px] font-bold text-[#38661a] bg-[#ebf3dc] px-2 py-0.5 rounded-full shrink-0">
                  Selesai
                </span>
              )}
            </button>
          );
        })}
      </section>

      {/* Target Khatam 1 Juz per Hari */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#1f2e17]">
                Target Khatam Ramadhan
              </h3>
              <p className="text-[11px] text-[#68775e]">
                1 juz/hari · 20 halaman · 30 juz
              </p>
            </div>
          </div>
          <span className="num-tabular text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#ebf3dc] text-[#38661a] shrink-0">
            {todayPages}/{KHATAM_PAGES_PER_DAY} hal
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="font-semibold text-[#4c5d43]">
              Tilawah {formatDateShort(selectedDate)}
            </span>
            <span className="font-bold text-[#4b8326]">
              {todayPercent >= 100
                ? 'Target harian tercapai'
                : `Kurang ${Math.max(0, KHATAM_PAGES_PER_DAY - todayPages)} hal lagi`}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#eaf1de] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#4b8326] transition-all duration-500"
              style={{ width: `${todayPercent}%` }}
            />
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[#f3f8ea] border border-[#dceac4] space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#4c5d43] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#4b8326]" />
              Akumulasi Ramadhan
            </span>
            <span className="num-tabular font-extrabold text-[#38661a]">
              {ramadanPercent}% · ±{ramadanJuz} juz
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#eaf1de] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4b8326] to-[#8ec15b] transition-all duration-500"
              style={{ width: `${ramadanPercent}%` }}
            />
          </div>
          <p className="num-tabular text-[10px] text-[#68775e]">
            {ramadanPages} dari {KHATAM_TOTAL_PAGES} halaman (30 juz) selama 8 Feb – 9 Mar 2027
          </p>
        </div>
      </section>

      {/* Ringkasan & Pelacak Qadha Puasa */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#1f2e17]">
                Hutang &amp; Qadha Puasa
              </h3>
              <p className="num-tabular text-[11px] text-[#68775e] truncate">
                {qadhaSummary.remaining > 0
                  ? `Sisa ${qadhaSummary.remaining} hari · ${qadhaSummary.paid} hari sudah diqadha`
                  : qadhaSummary.debt > 0
                    ? 'Alhamdulillah, semua hutang sudah diqadha'
                    : 'Belum ada hutang puasa tercatat'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowQadha(true)}
            className="inline-flex items-center gap-0.5 px-3 py-2 rounded-full bg-[#4b8326] text-white text-[11px] font-bold hover:bg-[#38661a] active:scale-95 shrink-0"
          >
            Kelola
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      <p className="text-center text-[10px] text-[#7b8b70] px-2 leading-relaxed">
        {RAMADAN_1448.note}. Tanggal resmi menunggu sidang isbat.
      </p>

      {showQadha && (
        <QadhaTrackerModal
          onClose={() => setShowQadha(false)}
          showToast={showToast}
        />
      )}
    </div>
  );
}
