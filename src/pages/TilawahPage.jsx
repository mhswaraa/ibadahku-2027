import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  HeartHandshake,
  Bookmark,
  Pencil,
  Plus,
  Trash2,
  CalendarClock,
  Sparkles,
  HandCoins,
  Heart,
  ChevronLeft,
  ChevronRight,
  Share2,
  X,
} from 'lucide-react';
import { db, setSetting } from '../db/database';
import {
  toISODate,
  toMonthKey,
  shiftMonth,
  formatDateShort,
  formatMonthYear,
  formatRupiah,
  formatNumber,
  calculateKhatamEstimate,
} from '../utils/format';
import { addReadingLog } from '../utils/records';
import { generateKhatamSummaryCard } from '../utils/shareCard';
import ShareCardModal from '../components/ShareCardModal';

const QUICK_PAGES = [2, 4, 10, 20];
const QUICK_CHARITY_AMOUNTS = [5000, 10000, 20000, 50000, 100000];
const KINDNESS_TEMPLATES = [
  'Membantu keluarga/rekan',
  'Berbagi makanan/minuman',
  'Menjaga lisan & emosi',
  'Menjenguk / mendoakan orang lain',
];

export default function TilawahPage({ selectedDate, showToast }) {
  const [subTab, setSubTab] = useState('tilawah'); // 'tilawah' | 'deeds'
  const [deedMonth, setDeedMonth] = useState(() => toMonthKey(selectedDate));
  const [deedFilter, setDeedFilter] = useState('all'); // 'all' | 'charity' | 'kindness'

  const [showBookmarkSheet, setShowBookmarkSheet] = useState(false);
  const [showManualReadSheet, setShowManualReadSheet] = useState(false);
  const [showDeedSheet, setShowDeedSheet] = useState(false);
  const [shareCard, setShareCard] = useState(null);

  const [bmJuz, setBmJuz] = useState(1);
  const [bmSurah, setBmSurah] = useState('');
  const [bmAyat, setBmAyat] = useState(1);
  const [bmPage, setBmPage] = useState(1);

  const [readDate, setReadDate] = useState(selectedDate);
  const [readPages, setReadPages] = useState('4');
  const [readPosition, setReadPosition] = useState('');
  const [readNote, setReadNote] = useState('');

  const [deedType, setDeedType] = useState('charity');
  const [deedDate, setDeedDate] = useState(selectedDate);
  const [deedAmount, setDeedAmount] = useState('');
  const [deedNote, setDeedNote] = useState('');

  const readingLogs = useLiveQuery(
    () => db.readingLogs.orderBy('id').reverse().toArray(),
    []
  );
  const dailyTargetRow = useLiveQuery(
    () => db.settings.get('dailyReadingTarget'),
    []
  );
  const bookmarkRow = useLiveQuery(
    () => db.settings.get('lastReadingPosition'),
    []
  );
  const monthDeeds = useLiveQuery(
    () => db.goodDeeds.where('month').equals(deedMonth).reverse().sortBy('id'),
    [deedMonth]
  );

  const allReadingLogs = readingLogs || [];
  const dailyTarget = Number(dailyTargetRow?.value) || 4;
  const bookmark = bookmarkRow?.value || {
    juz: 1,
    surah: 'Al-Fatihah',
    ayat: 1,
    page: 1,
  };

  const todayISO = toISODate();
  const todayPages = useMemo(
    () =>
      allReadingLogs
        .filter((l) => l.date === todayISO)
        .reduce((sum, l) => sum + (Number(l.pages) || 0), 0),
    [allReadingLogs, todayISO]
  );
  const dailyProgress = Math.min(
    100,
    Math.round((todayPages / Math.max(1, dailyTarget)) * 100)
  );

  const khatamInfo = useMemo(
    () => calculateKhatamEstimate(allReadingLogs, dailyTarget, 604),
    [allReadingLogs, dailyTarget]
  );

  const deedsList = monthDeeds || [];
  const totalCharityMonth = useMemo(
    () =>
      deedsList
        .filter((d) => d.type === 'charity')
        .reduce((sum, d) => sum + (Number(d.amount) || 0), 0),
    [deedsList]
  );
  const charityCountMonth = useMemo(
    () => deedsList.filter((d) => d.type === 'charity').length,
    [deedsList]
  );
  const kindnessCountMonth = useMemo(
    () => deedsList.filter((d) => d.type === 'kindness').length,
    [deedsList]
  );

  const filteredDeeds = useMemo(() => {
    if (deedFilter === 'all') return deedsList;
    return deedsList.filter((d) => d.type === deedFilter);
  }, [deedsList, deedFilter]);

  // Parameter SVG Circular Ring untuk Target Bacaan Harian
  const ringRadius = 28;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (dailyProgress / 100) * ringCircumference;

  /* ---------------------------------------------------------
   * HANDLER TILAWAH
   * --------------------------------------------------------- */
  const handleQuickAddPages = async (pages) => {
    try {
      await addReadingLog({ date: todayISO, pages });
      showToast(`+${pages} halaman tilawah dicatat`);
    } catch (error) {
      showToast(error.message || 'Gagal mencatat tilawah', 'error');
    }
  };

  const handleOpenKhatamShare = () => {
    const isKhatam = khatamInfo.khatamCount > 0;
    const estimatedLabel = formatDateShort(khatamInfo.estimatedDate);
    const dataUrl = generateKhatamSummaryCard({
      totalPages: khatamInfo.totalPagesAllTime,
      khatamCount: khatamInfo.khatamCount,
      currentCyclePages: khatamInfo.currentCyclePages,
      cycleProgressPercent: khatamInfo.cycleProgressPercent,
      remainingPages: khatamInfo.remainingPages,
      estimatedDateLabel: estimatedLabel,
      targetPerDay: dailyTarget,
    });

    setShareCard({
      dataUrl,
      title: isKhatam ? 'Kartu Pencapaian Khatam' : 'Kartu Perjalanan Tilawah',
      subtitle: `${formatNumber(khatamInfo.totalPagesAllTime)} halaman · ${khatamInfo.cycleProgressPercent}% siklus berjalan`,
      filename: `ibadahku-khatam-${todayISO}.png`,
      shareTitle: isKhatam
        ? `Alhamdulillah, ${khatamInfo.khatamCount}x Khatam Al-Qur'an — IbadahKu 2027`
        : 'Perjalanan Menuju Khatam — IbadahKu 2027',
      shareText: `Sudah ${formatNumber(khatamInfo.totalPagesAllTime)} halaman dibaca, ${khatamInfo.cycleProgressPercent}% menuju khatam berikutnya. Estimasi khatam ${estimatedLabel}.`,
    });
  };

  const openBookmarkEditor = () => {
    setBmJuz(bookmark.juz || 1);
    setBmSurah(bookmark.surah || '');
    setBmAyat(bookmark.ayat || 1);
    setBmPage(bookmark.page || 1);
    setShowBookmarkSheet(true);
  };

  const handleSaveBookmark = async (e) => {
    e.preventDefault();
    const safeJuz = Math.min(30, Math.max(1, Number(bmJuz) || 1));
    const safePage = Math.min(604, Math.max(1, Number(bmPage) || 1));
    const safeAyat = Math.max(1, Number(bmAyat) || 1);

    await setSetting('lastReadingPosition', {
      juz: safeJuz,
      surah: bmSurah.trim() || 'Al-Fatihah',
      ayat: safeAyat,
      page: safePage,
    });

    setShowBookmarkSheet(false);
    showToast('Bookmark tilawah diperbarui');
  };

  const openManualRead = () => {
    setReadDate(todayISO);
    setReadPages(String(dailyTarget));
    setReadPosition(
      `Juz ${bookmark.juz}, ${bookmark.surah} ayat ${bookmark.ayat} (Hal ${bookmark.page})`
    );
    setReadNote('');
    setShowManualReadSheet(true);
  };

  const handleSaveManualRead = async (e) => {
    e.preventDefault();
    const numPages = Number(readPages);
    if (!numPages || numPages <= 0) {
      showToast('Masukkan jumlah halaman yang valid', 'error');
      return;
    }

    const rawNext = (Number(bookmark.page) || 0) + numPages;
    const wrappedPage = rawNext > 604 ? ((rawNext - 1) % 604) + 1 : rawNext;

    await db.readingLogs.add({
      date: readDate,
      month: toMonthKey(readDate),
      pages: numPages,
      lastPosition: readPosition.trim() || `Hal ${wrappedPage}`,
      note: readNote.trim(),
      createdAt: new Date().toISOString(),
    });

    await setSetting('lastReadingPosition', {
      ...bookmark,
      page: wrappedPage,
      juz: Math.min(30, Math.max(1, Math.ceil(wrappedPage / 20.14))),
    });

    setShowManualReadSheet(false);
    showToast(`Tilawah ${numPages} halaman tersimpan`);
  };

  const handleDeleteReading = async (id) => {
    await db.readingLogs.delete(id);
    showToast('Catatan tilawah dihapus');
  };

  /* ---------------------------------------------------------
   * HANDLER SEDEKAH & KEBAIKAN
   * --------------------------------------------------------- */
  const openDeedModal = (type) => {
    setDeedType(type);
    setDeedDate(todayISO);
    setDeedAmount('');
    setDeedNote('');
    setShowDeedSheet(true);
  };

  const handleSaveDeed = async (e) => {
    e.preventDefault();
    const numericAmount = deedType === 'charity' ? Number(deedAmount) || 0 : 0;
    if (deedType === 'kindness' && !deedNote.trim()) {
      showToast('Tuliskan catatan kebaikan hari ini', 'error');
      return;
    }
    if (deedType === 'charity' && numericAmount <= 0 && !deedNote.trim()) {
      showToast('Isi nominal atau catatan sedekah', 'error');
      return;
    }

    await db.goodDeeds.add({
      date: deedDate,
      month: toMonthKey(deedDate),
      type: deedType,
      amount: numericAmount,
      note: deedNote.trim() || (deedType === 'charity' ? 'Sedekah / Infaq' : ''),
      createdAt: new Date().toISOString(),
    });

    setDeedMonth(toMonthKey(deedDate));
    setShowDeedSheet(false);
    showToast(deedType === 'charity' ? 'Sedekah tercatat' : 'Kebaikan harian tercatat');
  };

  const handleDeleteDeed = async (id) => {
    await db.goodDeeds.delete(id);
    showToast('Catatan amal dihapus');
  };

  return (
    <div className="space-y-4">
      {/* Header & Switcher Pill */}
      <header className="space-y-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4b8326]">
            Tilawah &amp; Amal
          </p>
          <h1 className="text-xl font-extrabold text-[#1f2e17]">
            Al-Qur&apos;an &amp; Kebaikan
          </h1>
        </div>

        <div className="soft-pill p-1 rounded-full grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setSubTab('tilawah')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-bold transition-all ${
              subTab === 'tilawah'
                ? 'bg-[#4b8326] text-white shadow-xs'
                : 'text-[#5c6d52] hover:text-[#1f2e17]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Tilawah
          </button>
          <button
            type="button"
            onClick={() => setSubTab('deeds')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-bold transition-all ${
              subTab === 'deeds'
                ? 'bg-[#4b8326] text-white shadow-xs'
                : 'text-[#5c6d52] hover:text-[#1f2e17]'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            Sedekah &amp; Amal
          </button>
        </div>
      </header>

      {/* =======================================================
          SUB-TAB 1: TILAWAH AL-QUR'AN
         ======================================================= */}
      {subTab === 'tilawah' && (
        <div className="space-y-4">
          {/* Kartu Target Tilawah & Estimasi Khatam */}
          <section className="glass-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0 space-y-2">
                <p className="text-xs font-bold text-[#68775e]">Target Hari Ini</p>
                <p className="num-tabular text-3xl font-extrabold text-[#1f2e17] leading-none">
                  {todayPages}
                  <span className="text-sm font-semibold text-[#68775e]">
                    {' '}
                    / {dailyTarget} hal
                  </span>
                </p>
                <div className="w-full h-2 rounded-full bg-[#eaf1de] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#4b8326] transition-all duration-500"
                    style={{ width: `${dailyProgress}%` }}
                  />
                </div>
              </div>

              <div className="relative w-18 h-18 shrink-0 flex items-center justify-center">
                <svg className="w-18 h-18 -rotate-90" viewBox="0 0 68 68">
                  <circle
                    cx="34"
                    cy="34"
                    r={ringRadius}
                    fill="none"
                    stroke="#eaf1de"
                    strokeWidth="6"
                  />
                  <circle
                    cx="34"
                    cy="34"
                    r={ringRadius}
                    fill="none"
                    stroke="#4b8326"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="num-tabular absolute text-sm font-extrabold text-[#1f2e17]">
                  {dailyProgress}%
                </span>
              </div>
            </div>

            {/* Estimasi Khatam 604 Halaman */}
            <div className="p-3.5 rounded-2xl bg-[#f3f8ea] border border-[#dceac4] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-[#4c5d43]">
                  <CalendarClock className="w-3.5 h-3.5 text-[#4b8326]" />
                  Estimasi Khatam
                </span>
                <span className="font-extrabold text-[#38661a]">
                  {formatDateShort(khatamInfo.estimatedDate)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#68775e]">
                <span className="num-tabular">
                  Siklus: {khatamInfo.currentCyclePages}/604 hal ({khatamInfo.cycleProgressPercent}%)
                </span>
                <span className="num-tabular font-semibold">
                  Rata² {khatamInfo.avgPagesPerDay} hal/hr
                </span>
              </div>

              {khatamInfo.khatamCount > 0 && (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#4b8326] text-white text-[10px] font-bold">
                  <Sparkles className="w-3 h-3" />
                  <span className="num-tabular">
                    Khatam {khatamInfo.khatamCount}x sepanjang 2027
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={handleOpenKhatamShare}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-full bg-white border border-[#dceac4] text-[11px] font-extrabold text-[#38661a] hover:bg-[#ebf3dc] active:scale-[0.98] transition-all"
              >
                <Share2 className="w-3.5 h-3.5" />
                Bagikan Pencapaian
              </button>
            </div>
          </section>

          {/* Bookmark Posisi Terakhir Baca */}
          <section className="glass-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#68775e]">
                    Terakhir Baca
                  </p>
                  <h2 className="text-sm font-extrabold text-[#1f2e17] truncate mt-0.5">
                    {bookmark.surah} · Ayat {bookmark.ayat}
                  </h2>
                  <p className="num-tabular text-xs text-[#4b8326] font-bold mt-0.5">
                    Juz {bookmark.juz} · Halaman {bookmark.page} / 604
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openBookmarkEditor}
                className="p-2.5 rounded-full bg-[#eef3e4] text-[#38661a] hover:bg-[#dcecc3] active:scale-95 shrink-0"
                aria-label="Edit bookmark terakhir baca"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* Quick Add Halaman Bacaan */}
          <section className="glass-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#1f2e17]">Tambah Cepat</h2>
                <p className="text-[11px] text-[#68775e]">
                  1 ketuk catat halaman bacaan hari ini
                </p>
              </div>
              <button
                type="button"
                onClick={openManualRead}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#eef3e4] text-[#38661a] text-xs font-bold hover:bg-[#dcecc3] active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                Manual
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {QUICK_PAGES.map((pages) => (
                <button
                  key={pages}
                  type="button"
                  onClick={() => handleQuickAddPages(pages)}
                  className="num-tabular py-3 rounded-2xl bg-[#ebf3dc] border border-[#c4dfa0] text-[#2f5b15] text-sm font-extrabold hover:bg-[#4b8326] hover:text-white hover:border-[#4b8326] active:scale-95 transition-all"
                >
                  +{pages}
                  <span className="block text-[10px] font-semibold opacity-80">hal</span>
                </button>
              ))}
            </div>
          </section>

          {/* Riwayat Tilawah */}
          <section className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Riwayat Bacaan</h2>
              <span className="num-tabular text-[11px] font-bold text-[#4b8326]">
                Total {formatNumber(khatamInfo.totalPagesAllTime)} hal
              </span>
            </div>

            {allReadingLogs.length === 0 ? (
              <p className="text-xs text-[#68775e] text-center py-6">
                Belum ada catatan tilawah. Mulai dari tombol Tambah Cepat di atas.
              </p>
            ) : (
              <div className="space-y-2">
                {allReadingLogs.slice(0, 20).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#f8faf5] border border-[#e4ecd6]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="num-tabular px-2.5 py-0.5 rounded-full bg-[#ebf3dc] text-[#38661a] text-xs font-extrabold">
                          +{log.pages} hal
                        </span>
                        <span className="text-xs font-bold text-[#1f2e17] truncate">
                          {log.lastPosition || 'Tilawah Harian'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#68775e] mt-1 truncate">
                        {formatDateShort(log.date)}
                        {log.note ? ` · ${log.note}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteReading(log.id)}
                      aria-label="Hapus catatan tilawah"
                      className="p-1.5 rounded-full text-[#7b8b70] hover:bg-rose-50 hover:text-rose-600 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =======================================================
          SUB-TAB 2: SEDEKAH & KEBAIKAN HARIAN
         ======================================================= */}
      {subTab === 'deeds' && (
        <div className="space-y-4">
          {/* Navigasi Bulan & Ringkasan */}
          <section className="glass-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setDeedMonth(shiftMonth(deedMonth, -1))}
                className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-extrabold text-[#1f2e17] tracking-wide">
                {formatMonthYear(deedMonth)}
              </span>
              <button
                type="button"
                onClick={() => setDeedMonth(shiftMonth(deedMonth, 1))}
                className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-[#f3f8ea] border border-[#dceac4] rounded-2xl p-3.5">
                <p className="text-[11px] font-semibold text-[#5c6d52]">Total Sedekah</p>
                <p className="num-tabular text-lg font-extrabold text-[#1f2e17] mt-0.5 truncate">
                  {formatRupiah(totalCharityMonth)}
                </p>
                <p className="num-tabular text-[10px] font-bold text-[#4b8326] mt-0.5">
                  {charityCountMonth} kali infaq
                </p>
              </div>
              <div className="bg-[#f8faf5] border border-[#e4ecd6] rounded-2xl p-3.5">
                <p className="text-[11px] font-semibold text-[#5c6d52]">Kebaikan Harian</p>
                <p className="num-tabular text-lg font-extrabold text-[#1f2e17] mt-0.5">
                  {kindnessCountMonth}
                  <span className="text-xs font-semibold text-[#68775e]"> amal</span>
                </p>
                <p className="text-[10px] text-[#68775e] mt-0.5">Tercatat bulan ini</p>
              </div>
            </div>
          </section>

          {/* 2 Tombol Quick Add */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => openDeedModal('charity')}
              className="glass-card p-3.5 flex items-center gap-2.5 hover:border-[#4b8326]/60 active:scale-95 transition-all text-left"
            >
              <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
                <HandCoins className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#1f2e17]">Catat Sedekah</p>
                <p className="text-[10px] text-[#68775e]">Infaq / donasi</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openDeedModal('kindness')}
              className="glass-card p-3.5 flex items-center gap-2.5 hover:border-amber-300 active:scale-95 transition-all text-left"
            >
              <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#1f2e17]">Catat Kebaikan</p>
                <p className="text-[10px] text-[#68775e]">Amal harian</p>
              </div>
            </button>
          </div>

          {/* Filter & Daftar Riwayat Amal */}
          <section className="glass-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Riwayat Amal</h2>
              <div className="flex items-center gap-1">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'charity', label: 'Sedekah' },
                  { id: 'kindness', label: 'Kebaikan' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDeedFilter(f.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                      deedFilter === f.id
                        ? 'bg-[#4b8326] text-white'
                        : 'bg-[#eef3e4] text-[#5c6d52] hover:text-[#1f2e17]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredDeeds.length === 0 ? (
              <p className="text-xs text-[#68775e] text-center py-6">
                Belum ada catatan amal pada bulan ini.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredDeeds.map((deed) => {
                  const isCharity = deed.type === 'charity';
                  return (
                    <div
                      key={deed.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#f8faf5] border border-[#e4ecd6]"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isCharity
                              ? 'bg-[#ebf3dc] text-[#4b8326]'
                              : 'bg-amber-50 text-amber-600'
                          }`}
                        >
                          {isCharity ? (
                            <HandCoins className="w-4 h-4" />
                          ) : (
                            <Heart className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1f2e17] leading-snug">
                            {deed.note || (isCharity ? 'Sedekah / Infaq' : 'Kebaikan Harian')}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[11px] text-[#68775e]">
                              {formatDateShort(deed.date)}
                            </span>
                            {isCharity && Number(deed.amount) > 0 && (
                              <span className="num-tabular text-[11px] font-extrabold text-[#38661a] bg-[#ebf3dc] px-2 py-0.5 rounded-full">
                                {formatRupiah(deed.amount)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteDeed(deed.id)}
                        aria-label="Hapus catatan amal"
                        className="p-1.5 rounded-full text-[#7b8b70] hover:bg-rose-50 hover:text-rose-600 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =======================================================
          BOTTOM SHEET: EDIT BOOKMARK TILAWAH
         ======================================================= */}
      {showBookmarkSheet && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end justify-center animate-fade-in"
          onClick={() => setShowBookmarkSheet(false)}
        >
          <form
            onSubmit={handleSaveBookmark}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-7 shadow-2xl animate-slide-up space-y-4"
          >
            <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1f2e17]">
                Edit Bookmark Bacaan
              </h3>
              <button
                type="button"
                onClick={() => setShowBookmarkSheet(false)}
                className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                  Juz (1–30)
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={bmJuz}
                  onChange={(e) => setBmJuz(e.target.value)}
                  className="num-tabular w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                  Halaman (1–604)
                </label>
                <input
                  type="number"
                  min="1"
                  max="604"
                  value={bmPage}
                  onChange={(e) => setBmPage(e.target.value)}
                  className="num-tabular w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                  Nama Surah
                </label>
                <input
                  type="text"
                  value={bmSurah}
                  onChange={(e) => setBmSurah(e.target.value)}
                  placeholder="Contoh: Al-Baqarah"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                  Ayat
                </label>
                <input
                  type="number"
                  min="1"
                  value={bmAyat}
                  onChange={(e) => setBmAyat(e.target.value)}
                  className="num-tabular w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-[0.98]"
            >
              Simpan Bookmark
            </button>
          </form>
        </div>
      )}

      {/* =======================================================
          BOTTOM SHEET: CATAT TILAWAH MANUAL
         ======================================================= */}
      {showManualReadSheet && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end justify-center animate-fade-in"
          onClick={() => setShowManualReadSheet(false)}
        >
          <form
            onSubmit={handleSaveManualRead}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-7 shadow-2xl animate-slide-up space-y-3.5"
          >
            <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1f2e17]">
                Catat Tilawah Manual
              </h3>
              <button
                type="button"
                onClick={() => setShowManualReadSheet(false)}
                className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={readDate}
                  onChange={(e) => setReadDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                  Jumlah Halaman
                </label>
                <input
                  type="number"
                  min="1"
                  max="604"
                  value={readPages}
                  onChange={(e) => setReadPages(e.target.value)}
                  className="num-tabular w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Posisi Terakhir (Opsional)
              </label>
              <input
                type="text"
                value={readPosition}
                onChange={(e) => setReadPosition(e.target.value)}
                placeholder="Misal: Juz 2, Al-Baqarah ayat 142"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Catatan Tadabbur (Opsional)
              </label>
              <input
                type="text"
                value={readNote}
                onChange={(e) => setReadNote(e.target.value)}
                placeholder="Pesan ayat yang berkesan..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-[0.98]"
            >
              Simpan Tilawah
            </button>
          </form>
        </div>
      )}

      {/* =======================================================
          BOTTOM SHEET: CATAT SEDEKAH / KEBAIKAN
         ======================================================= */}
      {showDeedSheet && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end justify-center animate-fade-in"
          onClick={() => setShowDeedSheet(false)}
        >
          <form
            onSubmit={handleSaveDeed}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-7 shadow-2xl animate-slide-up space-y-3.5"
          >
            <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1f2e17]">
                {deedType === 'charity' ? 'Catat Sedekah / Infaq' : 'Catat Kebaikan Harian'}
              </h3>
              <button
                type="button"
                onClick={() => setShowDeedSheet(false)}
                className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={deedDate}
                onChange={(e) => setDeedDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326]"
              />
            </div>

            {deedType === 'charity' && (
              <div>
                <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                  Nominal Rp (Opsional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={deedAmount}
                  onChange={(e) => setDeedAmount(e.target.value)}
                  placeholder="Contoh: 20000"
                  className="num-tabular w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {QUICK_CHARITY_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setDeedAmount(String(amt))}
                      className="num-tabular px-2.5 py-1 rounded-full bg-[#ebf3dc] border border-[#c4dfa0] text-[11px] font-bold text-[#38661a] hover:bg-[#dcecc3]"
                    >
                      {formatRupiah(amt)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                {deedType === 'charity' ? 'Keterangan (Opsional)' : 'Kebaikan yang Dilakukan'}
              </label>
              <textarea
                rows="2"
                value={deedNote}
                onChange={(e) => setDeedNote(e.target.value)}
                placeholder={
                  deedType === 'charity'
                    ? 'Misal: Infaq Jumat, sedekah subuh...'
                    : 'Tuliskan kebaikan kecil hari ini...'
                }
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326] resize-none"
              />
              {deedType === 'kindness' && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {KINDNESS_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setDeedNote(tpl)}
                      className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-[0.98]"
            >
              Simpan Catatan
            </button>
          </form>
        </div>
      )}

      {/* Modal Pratinjau & Bagikan Kartu Pencapaian Tilawah / Khatam */}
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