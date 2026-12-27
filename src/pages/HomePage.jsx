import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Flame,
  Trophy,
  CheckCircle2,
  Clock,
  XCircle,
  PauseCircle,
  Circle,
  SlidersHorizontal,
  BookOpen,
  MoonStar,
  Plus,
  X,
  ArrowRight,
  Sparkles,
  CheckCheck,
  Leaf,
  Sun,
  Moon,
  Settings,
  Fingerprint,
  Download,
} from 'lucide-react';
import { db, WORSHIP_STATUS, MISSED_REASONS } from '../db/database';
import PrayerTimesCard from '../components/PrayerTimesCard';
import RamadanCard from '../components/RamadanCard';
import TasbihModal from '../components/TasbihModal';
import { downloadDatabaseBackup, getBackupAgeDays, isBackupDue } from '../utils/backup';
import {
  STATUS_META,
  MOOD_META,
  toISODate,
  toMonthKey,
  addDays,
  formatDateLong,
  getRelativeDateLabel,
  calculateDailyScore,
  calculateStreaks,
} from '../utils/format';

const WAJIB_STATUS_CYCLE = [
  null,
  WORSHIP_STATUS.ON_TIME,
  WORSHIP_STATUS.LATE,
  WORSHIP_STATUS.MISSED,
  WORSHIP_STATUS.UDZUR,
];

function StatusIcon({ status, className = 'w-5 h-5' }) {
  switch (status) {
    case WORSHIP_STATUS.ON_TIME:
      return <CheckCircle2 className={`${className} text-[#4b8326]`} />;
    case WORSHIP_STATUS.LATE:
      return <Clock className={`${className} text-amber-500`} />;
    case WORSHIP_STATUS.MISSED:
      return <XCircle className={`${className} text-rose-500`} />;
    case WORSHIP_STATUS.UDZUR:
      return <PauseCircle className={`${className} text-slate-400`} />;
    default:
      return <Circle className={`${className} text-[#c5d7aa]`} />;
  }
}

export default function HomePage({
  selectedDate,
  onChangeDate,
  onNavigate,
  showToast,
  theme = 'light',
  onToggleTheme,
  profileName = '',
  prayerLocation = null,
  ramadanMode = false,
}) {
  const [editingItem, setEditingItem] = useState(null);
  const [sheetStatus, setSheetStatus] = useState(WORSHIP_STATUS.ON_TIME);
  const [sheetReason, setSheetReason] = useState('');
  const [sheetNote, setSheetNote] = useState('');
  // null = tertutup; { initialItemId } = tasbih terbuka
  const [tasbih, setTasbih] = useState(null);
  const [isBackingUp, setIsBackingUp] = useState(false);

  const isDark = theme === 'dark';
  const displayName = profileName?.trim() || 'Sahabat';

  const todayISO = toISODate();
  const yesterdayISO = addDays(todayISO, -1);
  const tomorrowISO = addDays(todayISO, 1);

  const worshipItems = useLiveQuery(
    () => db.worshipItems.where('active').equals(1).sortBy('order'),
    []
  );
  const logsForDate = useLiveQuery(
    () => db.dailyLogs.where('date').equals(selectedDate).toArray(),
    [selectedDate]
  );
  const allDailyLogs = useLiveQuery(() => db.dailyLogs.toArray(), []);
  const readingForDate = useLiveQuery(
    () => db.readingLogs.where('date').equals(selectedDate).toArray(),
    [selectedDate]
  );
  const reflectionForDate = useLiveQuery(
    () => db.reflections.get(selectedDate),
    [selectedDate]
  );
  const dailyTargetRow = useLiveQuery(
    () => db.settings.get('dailyReadingTarget'),
    []
  );
  const backupInfo = useLiveQuery(async () => {
    const [row, counts] = await Promise.all([
      db.settings.get('lastBackupAt'),
      Promise.all([
        db.dailyLogs.count(),
        db.readingLogs.count(),
        db.goodDeeds.count(),
        db.prayers.count(),
        db.studyNotes.count(),
        db.reflections.count(),
        db.ramadanLogs.count(),
        db.qadhaLogs.count(),
      ]),
    ]);
    return {
      lastBackupAt: row?.value || null,
      totalNotes: counts.reduce((sum, n) => sum + n, 0),
    };
  }, []);
  const showBackupReminder = useMemo(
    () => (backupInfo ? isBackupDue(backupInfo.lastBackupAt, backupInfo.totalNotes) : false),
    [backupInfo]
  );

  const activeItems = worshipItems || [];
  const wajibItems = useMemo(
    () => activeItems.filter((i) => i.category === 'wajib'),
    [activeItems]
  );
  const sunnahItems = useMemo(
    () => activeItems.filter((i) => i.category !== 'wajib'),
    [activeItems]
  );

  const logByItemId = useMemo(() => {
    const map = new Map();
    (logsForDate || []).forEach((log) => map.set(log.itemId, log));
    return map;
  }, [logsForDate]);

  const dailyScore = useMemo(
    () => calculateDailyScore(activeItems, logsForDate || []),
    [activeItems, logsForDate]
  );

  const streaks = useMemo(
    () => calculateStreaks(activeItems, allDailyLogs || [], todayISO),
    [activeItems, allDailyLogs, todayISO]
  );

  const dailyTarget = Number(dailyTargetRow?.value) || 4;
  const todayPages = useMemo(
    () => (readingForDate || []).reduce((sum, r) => sum + (Number(r.pages) || 0), 0),
    [readingForDate]
  );
  const readingPercent = Math.min(100, Math.round((todayPages / Math.max(1, dailyTarget)) * 100));

  // Parameter SVG Circular Ring (gaya kartu Daily Goal referensi)
  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (dailyScore.scorePercent / 100) * ringCircumference;

  /* ---------------------------------------------------------
   * HANDLER INTERAKSI CEPAT (1 KETUK)
   * --------------------------------------------------------- */
  const upsertLog = async (itemId, status, reason = '', note = '') => {
    const id = `${selectedDate}_${itemId}`;
    if (!status) {
      await db.dailyLogs.delete(id);
      return;
    }
    await db.dailyLogs.put({
      id,
      date: selectedDate,
      month: toMonthKey(selectedDate),
      itemId,
      status,
      reason: status === WORSHIP_STATUS.MISSED ? reason : '',
      note: note.trim(),
    });
  };

  const handleCycleWajib = async (item) => {
    const existing = logByItemId.get(item.id);
    const currentStatus = existing?.status || null;
    const idx = WAJIB_STATUS_CYCLE.indexOf(currentStatus);
    const nextStatus = WAJIB_STATUS_CYCLE[(idx + 1) % WAJIB_STATUS_CYCLE.length];
    await upsertLog(
      item.id,
      nextStatus,
      nextStatus === WORSHIP_STATUS.MISSED ? existing?.reason || '' : '',
      existing?.note || ''
    );
  };

  const handleQuickReason = async (item, reasonTag) => {
    const existing = logByItemId.get(item.id);
    const nextReason = existing?.reason === reasonTag ? '' : reasonTag;
    await upsertLog(item.id, WORSHIP_STATUS.MISSED, nextReason, existing?.note || '');
  };

  const handleToggleSunnah = async (item) => {
    const existing = logByItemId.get(item.id);
    if (existing?.status === WORSHIP_STATUS.ON_TIME) {
      await upsertLog(item.id, null);
    } else {
      await upsertLog(item.id, WORSHIP_STATUS.ON_TIME);
    }
  };

  const openDetailSheet = (item) => {
    const existing = logByItemId.get(item.id);
    setEditingItem(item);
    setSheetStatus(existing?.status || WORSHIP_STATUS.ON_TIME);
    setSheetReason(existing?.reason || '');
    setSheetNote(existing?.note || '');
  };

  const handleSaveSheet = async () => {
    if (!editingItem) return;
    await upsertLog(editingItem.id, sheetStatus, sheetReason, sheetNote);
    setEditingItem(null);
    showToast(`${editingItem.name} diperbarui`);
  };

  const handleClearSheet = async () => {
    if (!editingItem) return;
    await upsertLog(editingItem.id, null);
    setEditingItem(null);
    showToast(`Status ${editingItem.name} direset`);
  };

  const handleBackupNow = async () => {
    if (isBackingUp) return;
    setIsBackingUp(true);
    try {
      await downloadDatabaseBackup();
      showToast('Backup JSON berhasil diunduh');
    } catch (err) {
      showToast(err.message || 'Gagal membuat backup', 'error');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleTasbihComplete = async (item, target) => {
    if (!item) return;
    const existing = logByItemId.get(item.id);
    await upsertLog(item.id, WORSHIP_STATUS.ON_TIME, '', existing?.note || '');
    showToast(`Tasbih ${target}x selesai — ${item.name} otomatis tercentang`);
  };

  const handleQuickAddReading = async (e) => {
    e.stopPropagation();
    const posRow = await db.settings.get('lastReadingPosition');
    const pos = posRow?.value || { juz: 1, surah: 'Al-Fatihah', ayat: 1, page: 1 };
    const nextPage = Math.min(604, (Number(pos.page) || 0) + 2);
    const positionLabel = `Hal ${nextPage} (${pos.surah || "Al-Qur'an"})`;

    await db.readingLogs.add({
      date: selectedDate,
      month: toMonthKey(selectedDate),
      pages: 2,
      lastPosition: positionLabel,
      note: 'Tambah cepat dari Beranda',
      createdAt: new Date().toISOString(),
    });

    await db.settings.put({
      key: 'lastReadingPosition',
      value: { ...pos, page: nextPage },
    });

    showToast('+2 halaman tilawah dicatat');
  };

  return (
    <div className="space-y-4">
      {/* Header & Date Stepper */}
      <header className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4b8326] flex items-center gap-1">
              <Leaf className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Assalamu&apos;alaikum, {displayName}</span>
            </p>
            <h1 className="text-xl font-extrabold text-[#1f2e17] leading-tight mt-0.5">
              {getRelativeDateLabel(selectedDate)}
            </h1>
            <p className="text-xs text-[#68775e]">{formatDateLong(selectedDate)}</p>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {/* Aksi cepat: mode malam lembut & Setelan */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode malam lembut'}
                title={isDark ? 'Mode terang' : 'Mode malam lembut'}
                className="p-1.5 rounded-full bg-white/95 border border-[#dce7cb] text-[#5c6d52] hover:bg-[#eef3e4] hover:text-[#1f2e17] active:scale-95 shadow-2xs"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                aria-label="Buka Setelan"
                title="Setelan"
                className="p-1.5 rounded-full bg-white/95 border border-[#dce7cb] text-[#5c6d52] hover:bg-[#eef3e4] hover:text-[#1f2e17] active:scale-95 shadow-2xs"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>

            {/* Kontrol Geser Hari & Date Picker */}
            <div className="flex items-center gap-1 bg-white/95 border border-[#dce7cb] rounded-full p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => onChangeDate(addDays(selectedDate, -1))}
                aria-label="Hari sebelumnya"
                className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] hover:text-[#1f2e17] active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <label
                className="relative p-1.5 rounded-full text-[#4b8326] hover:bg-[#eef3e4] cursor-pointer"
                title="Pilih tanggal"
              >
                <Calendar className="w-4 h-4" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && onChangeDate(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
              </label>

              <button
                type="button"
                onClick={() => onChangeDate(addDays(selectedDate, 1))}
                aria-label="Hari berikutnya"
                className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] hover:text-[#1f2e17] active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Segmented Pill Pemilih Tanggal Cepat */}
        <div className="soft-pill p-1 rounded-full grid grid-cols-3 gap-1">
          {[
            { label: 'Kemarin', value: yesterdayISO },
            { label: 'Hari Ini', value: todayISO },
            { label: 'Besok', value: tomorrowISO },
          ].map((preset) => {
            const active = selectedDate === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChangeDate(preset.value)}
                className={`py-2 rounded-full text-xs font-bold transition-all active:scale-95 ${
                  active
                    ? 'bg-[#4b8326] text-white shadow-xs'
                    : 'text-[#5c6d52] hover:text-[#1f2e17]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Pengingat Backup Otomatis (bila >14 hari atau belum pernah & catatan >10) */}
      {showBackupReminder && (
        <section className="rounded-3xl border border-amber-300 bg-amber-50 p-3.5 flex items-center gap-3 animate-fade-in">
          <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Download className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-amber-800">Waktunya backup data</p>
            <p className="text-[11px] text-amber-700 leading-snug mt-0.5">
              {backupInfo?.lastBackupAt
                ? `Backup terakhir ${getBackupAgeDays(backupInfo.lastBackupAt)} hari lalu`
                : 'Belum pernah backup'}{' '}
              · {backupInfo?.totalNotes || 0} catatan hanya tersimpan di perangkat ini.
            </p>
          </div>
          <button
            type="button"
            onClick={handleBackupNow}
            disabled={isBackingUp}
            className="shrink-0 px-3.5 py-2 rounded-full bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 active:scale-95 disabled:opacity-60"
          >
            {isBackingUp ? 'Menyiapkan...' : 'Backup'}
          </button>
        </section>
      )}

      {/* Kartu Target Konsistensi Harian (Gaya Daily Goal Referensi) */}
      <section className="glass-card p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
              <span className="text-xs font-bold text-[#5c6d52]">Target Harian</span>
              <span className="num-tabular ml-auto px-2 py-0.5 rounded-full bg-[#ebf3dc] text-[#38661a] text-[10px] font-extrabold">
                Streak {streaks.currentStreak} hr
              </span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="num-tabular text-3xl font-extrabold text-[#1f2e17] tracking-tight">
                {dailyScore.completedCount}
              </span>
              <span className="num-tabular text-xs font-semibold text-[#68775e]">
                / {dailyScore.totalCount} ibadah selesai
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-[#eaf1de] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4b8326] transition-all duration-500"
                style={{ width: `${dailyScore.scorePercent}%` }}
              />
            </div>
          </div>

          {/* Circular Progress Ring */}
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
              <circle
                cx="38"
                cy="38"
                r={ringRadius}
                fill="none"
                stroke="#eaf1de"
                strokeWidth="7"
              />
              <circle
                cx="38"
                cy="38"
                r={ringRadius}
                fill="none"
                stroke="#4b8326"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="num-tabular absolute text-base font-extrabold text-[#1f2e17]">
              {dailyScore.scorePercent}%
            </span>
          </div>
        </div>
      </section>

      {/* Baris 4 Kartu Mini Ringkasan (Gaya Nutrition Today Referensi) */}
      <section className="grid grid-cols-4 gap-2">
        <div className="glass-card p-2.5 text-center space-y-1">
          <div className="w-7 h-7 mx-auto rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center">
            <CheckCheck className="w-3.5 h-3.5" />
          </div>
          <p className="text-[10px] font-semibold text-[#68775e]">Wajib</p>
          <p className="num-tabular text-xs font-extrabold text-[#1f2e17]">
            {dailyScore.wajibCompleted}/{dailyScore.wajibTotal}
          </p>
        </div>

        <div className="glass-card p-2.5 text-center space-y-1">
          <div className="w-7 h-7 mx-auto rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <p className="text-[10px] font-semibold text-[#68775e]">Sunnah</p>
          <p className="num-tabular text-xs font-extrabold text-[#1f2e17]">
            {dailyScore.sunnahCompleted}/{dailyScore.sunnahTotal}
          </p>
        </div>

        <div className="glass-card p-2.5 text-center space-y-1">
          <div className="w-7 h-7 mx-auto rounded-full bg-sky-50 text-sky-600 flex items-center justify-center">
            <BookOpen className="w-3.5 h-3.5" />
          </div>
          <p className="text-[10px] font-semibold text-[#68775e]">Tilawah</p>
          <p className="num-tabular text-xs font-extrabold text-[#1f2e17]">
            {todayPages} hal
          </p>
        </div>

        <div className="glass-card p-2.5 text-center space-y-1">
          <div className="w-7 h-7 mx-auto rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
            <Trophy className="w-3.5 h-3.5" />
          </div>
          <p className="text-[10px] font-semibold text-[#68775e]">Rekor</p>
          <p className="num-tabular text-xs font-extrabold text-[#1f2e17]">
            {streaks.longestStreak} hr
          </p>
        </div>
      </section>

      {/* Jadwal Sholat Offline (metode Kemenag RI) */}
      <PrayerTimesCard
        location={prayerLocation}
        onOpenSettings={() => onNavigate('settings')}
      />

      {/* Kartu Khusus Mode Ramadhan 1448 H */}
      {ramadanMode && (
        <RamadanCard selectedDate={selectedDate} showToast={showToast} />
      )}

      {/* Checklist Ibadah Wajib (5 Waktu) */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#1f2e17]">Ibadah Wajib</h2>
            <p className="text-[11px] text-[#68775e]">Ketuk item untuk ganti status</p>
          </div>
          <span className="num-tabular text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#ebf3dc] text-[#38661a]">
            {dailyScore.wajibCompleted}/{dailyScore.wajibTotal}
          </span>
        </div>

        <div className="space-y-2">
          {wajibItems.map((item) => {
            const log = logByItemId.get(item.id);
            const status = log?.status || null;
            const meta = status ? STATUS_META[status] : null;
            const isMissed = status === WORSHIP_STATUS.MISSED;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border transition-all ${
                  status === WORSHIP_STATUS.ON_TIME
                    ? 'bg-[#f3f9ea] border-[#c4dfa0]'
                    : status === WORSHIP_STATUS.LATE
                      ? 'bg-amber-50/70 border-amber-200/90'
                      : isMissed
                        ? 'bg-rose-50/70 border-rose-200/90'
                        : status === WORSHIP_STATUS.UDZUR
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-[#fafcf7] border-[#e4ecd6]'
                }`}
              >
                <div className="flex items-center gap-3 p-3">
                  <button
                    type="button"
                    onClick={() => handleCycleWajib(item)}
                    className="flex-1 flex items-center gap-3 text-left active:scale-[0.99] transition-transform"
                  >
                    <StatusIcon status={status} className="w-5 h-5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#1f2e17] leading-tight">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#68775e] truncate mt-0.5">
                        {meta ? meta.label : 'Belum dicatat'}
                        {log?.note ? ` · ${log.note}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {meta && (
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openDetailSheet(item)}
                      aria-label={`Atur detail ${item.name}`}
                      className="p-1.5 rounded-full text-[#7b8b70] hover:bg-white hover:text-[#38661a] transition-colors"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Alasan Cepat saat Status Terlewat */}
                {isMissed && (
                  <div className="px-3 pb-3 pt-1.5 border-t border-rose-200/60">
                    <p className="text-[10px] font-bold text-rose-700 mb-1.5">
                      Alasan terlewat:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {MISSED_REASONS.map((reason) => {
                        const selected = log?.reason === reason;
                        return (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => handleQuickReason(item, reason)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize transition-all active:scale-95 border ${
                              selected
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-100/60'
                            }`}
                          >
                            {reason}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Checklist Ibadah Sunnah / Rutin */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#1f2e17]">Ibadah Sunnah</h2>
            <p className="text-[11px] text-[#68775e]">Toggle cepat selesai harian</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setTasbih({ initialItemId: null })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#eef3e4] border border-[#dce7cb] text-[11px] font-bold text-[#38661a] hover:bg-[#dcecc3] active:scale-95"
            >
              <Fingerprint className="w-3.5 h-3.5" />
              Tasbih
            </button>
            <span className="num-tabular text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#ebf3dc] text-[#38661a]">
              {dailyScore.sunnahCompleted}/{dailyScore.sunnahTotal}
            </span>
          </div>
        </div>

        {sunnahItems.length === 0 ? (
          <p className="text-xs text-[#68775e] text-center py-4">
            Belum ada ibadah sunnah aktif. Tambah melalui menu Setelan.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {sunnahItems.map((item) => {
              const isDone = logByItemId.get(item.id)?.status === WORSHIP_STATUS.ON_TIME;
              const isDzikir = item.name.toLowerCase().startsWith('dzikir');
              return (
                <div
                  key={item.id}
                  className={`flex items-center rounded-2xl border transition-all ${
                    isDone
                      ? 'bg-[#ebf3dc] border-[#b7d98b] text-[#1f2e17] shadow-2xs'
                      : 'bg-[#fafcf7] border-[#e4ecd6] text-[#4c5d43] hover:border-[#c5d7aa]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleSunnah(item)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 p-3 text-left transition-transform active:scale-95"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-[#4b8326] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#c5d7aa] shrink-0" />
                    )}
                    <span className="text-xs font-bold leading-snug line-clamp-2">
                      {item.name}
                    </span>
                  </button>
                  {isDzikir && (
                    <button
                      type="button"
                      onClick={() => setTasbih({ initialItemId: item.id })}
                      aria-label={`Buka tasbih digital untuk ${item.name}`}
                      title="Tasbih digital"
                      className="p-2 mr-1.5 rounded-full text-[#4b8326] hover:bg-white active:scale-95 shrink-0"
                    >
                      <Fingerprint className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Ringkasan Cepat: Tilawah Hari Ini & Shortcut Muhasabah Malam */}
      <section className="grid grid-cols-2 gap-3">
        {/* Kartu Tilawah */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('tilawah')}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('tilawah')}
          className="glass-card p-3.5 flex flex-col justify-between cursor-pointer hover:border-[#4b8326]/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <button
              type="button"
              onClick={handleQuickAddReading}
              className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full bg-[#4b8326] text-white text-[10px] font-bold hover:bg-[#38661a] active:scale-95"
            >
              <Plus className="w-3 h-3" />
              2 Hal
            </button>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-semibold text-[#68775e]">Tilawah</p>
            <p className="num-tabular text-base font-extrabold text-[#1f2e17]">
              {todayPages}
              <span className="text-xs font-semibold text-[#68775e]"> / {dailyTarget} hal</span>
            </p>
            <div className="w-full h-1.5 rounded-full bg-[#eaf1de] mt-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4b8326] transition-all duration-300"
                style={{ width: `${readingPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Kartu Shortcut Muhasabah Malam */}
        <button
          type="button"
          onClick={() =>
            onNavigate('journal', { journalSubTab: 'muhasabah', date: selectedDate })
          }
          className="glass-card p-3.5 flex flex-col justify-between text-left hover:border-[#4b8326]/50 transition-colors active:scale-[0.98]"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <MoonStar className="w-4 h-4" />
            </div>
            <ArrowRight className="w-4 h-4 text-[#7b8b70]" />
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-semibold text-[#68775e]">Muhasabah</p>
            {reflectionForDate ? (
              <>
                <p className="text-sm font-extrabold text-[#4b8326] flex items-center gap-1 mt-0.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Tercatat
                </p>
                <p className="text-[11px] text-[#68775e] mt-1 truncate">
                  Mood: {MOOD_META[reflectionForDate.mood]?.label || '-'}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-extrabold text-[#1f2e17] mt-0.5">
                  Evaluasi Malam
                </p>
                <p className="text-[11px] text-[#4b8326] font-bold mt-1">
                  Isi refleksi hari ini
                </p>
              </>
            )}
          </div>
        </button>
      </section>

      {/* Bottom Sheet Detail Status & Catatan Ibadah */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end justify-center animate-fade-in"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-7 shadow-2xl animate-slide-up max-h-[88dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto mb-4" />

            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#1f2e17]">
                  {editingItem.name}
                </h3>
                <p className="text-xs text-[#68775e]">{formatDateLong(selectedDate)}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 mb-4">
              <p className="text-xs font-bold text-[#4c5d43]">Pilih Status</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(WORSHIP_STATUS).map((st) => {
                  const meta = STATUS_META[st];
                  const active = sheetStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSheetStatus(st)}
                      className={`flex items-center gap-2 p-3 rounded-2xl border text-left transition-all ${
                        active
                          ? 'bg-[#4b8326] text-white border-[#4b8326] shadow-xs'
                          : 'bg-[#f8faf5] text-[#36472c] border-[#dce7cb] hover:bg-[#ebf3dc]'
                      }`}
                    >
                      <StatusIcon
                        status={st}
                        className={`w-4 h-4 shrink-0 ${active ? '!text-white' : ''}`}
                      />
                      <span className="text-xs font-bold leading-tight">
                        {meta.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {sheetStatus === WORSHIP_STATUS.MISSED && (
              <div className="mb-4">
                <p className="text-xs font-bold text-[#4c5d43] mb-2">
                  Alasan Terlewat
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MISSED_REASONS.map((reason) => {
                    const active = sheetReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setSheetReason(active ? '' : reason)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize border transition-all ${
                          active
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-[#f8faf5] text-[#4c5d43] border-[#dce7cb] hover:border-rose-300'
                        }`}
                      >
                        {reason}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mb-5">
              <label className="block text-xs font-bold text-[#4c5d43] mb-1.5">
                Catatan Singkat (Opsional)
              </label>
              <input
                type="text"
                value={sheetNote}
                onChange={(e) => setSheetNote(e.target.value)}
                placeholder="Misal: berjamaah di masjid, qadha..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleClearSheet}
                className="py-3 rounded-full border border-[#dce7cb] text-xs font-bold text-[#5c6d52] hover:bg-[#f4f7ee]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={handleSaveSheet}
                className="col-span-2 py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-[0.98]"
              >
                Simpan Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tasbih Digital (terintegrasi checklist Dzikir/ Sunnah) */}
      {tasbih && (
        <TasbihModal
          linkedItems={sunnahItems}
          initialItemId={tasbih.initialItemId}
          selectedDate={selectedDate}
          onClose={() => setTasbih(null)}
          onComplete={handleTasbihComplete}
          showToast={showToast}
        />
      )}
    </div>
  );
}