import { useState, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  MoonStar,
  Sparkles,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Plus,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  X,
  User,
  ListChecks,
  Heart,
} from 'lucide-react';
import { db, PRAYER_CATEGORIES } from '../db/database';
import {
  MOOD_META,
  toISODate,
  toMonthKey,
  addDays,
  formatDateLong,
  formatDateShort,
} from '../utils/format';
import SearchPill from '../components/SearchPill';

const SELECT_FILTER_CLASS =
  'shrink-0 max-w-[10.5rem] px-3 py-2.5 rounded-full bg-white border border-[#dce7cb] text-xs font-bold text-[#4c5d43] focus:outline-none focus:border-[#4b8326]';

export default function JournalPage({
  selectedDate,
  initialSubTab = 'muhasabah',
  onSubTabChange,
  showToast,
}) {
  const [subTab, setSubTab] = useState(initialSubTab);
  const [reflDate, setReflDate] = useState(selectedDate || toISODate());

  // State form Muhasabah Malam
  const [mood, setMood] = useState(4);
  const [gratitude, setGratitude] = useState('');
  const [improvement, setImprovement] = useState('');

  // State pencarian & filter cepat
  const [reflSearch, setReflSearch] = useState('');
  const [reflMoodFilter, setReflMoodFilter] = useState('all'); // 'all' | 1..5
  const [prayerSearch, setPrayerSearch] = useState('');
  const [prayerCategoryFilter, setPrayerCategoryFilter] = useState('all');
  const [studySearch, setStudySearch] = useState('');
  const [studySpeakerFilter, setStudySpeakerFilter] = useState('all');

  // State Daftar Doa
  const [prayerFilter, setPrayerFilter] = useState('all'); // 'all' | 'pending' | 'answered'
  const [showPrayerSheet, setShowPrayerSheet] = useState(false);
  const [editingPrayer, setEditingPrayer] = useState(null);
  const [prayerTitle, setPrayerTitle] = useState('');
  const [prayerCategory, setPrayerCategory] = useState(PRAYER_CATEGORIES[0]);
  const [prayerNote, setPrayerNote] = useState('');

  // Modal Tandai Doa Terkabul
  const [answeringPrayer, setAnsweringPrayer] = useState(null);
  const [answeredDate, setAnsweredDate] = useState(toISODate());
  const [answeredNote, setAnsweredNote] = useState('');

  // State Catatan Kajian
  const [showStudySheet, setShowStudySheet] = useState(false);
  const [editingStudy, setEditingStudy] = useState(null);
  const [studyDate, setStudyDate] = useState(toISODate());
  const [studyTitle, setStudyTitle] = useState('');
  const [studySpeaker, setStudySpeaker] = useState('');
  const [studySummary, setStudySummary] = useState('');
  const [studyAction, setStudyAction] = useState('');

  // Sinkronisasi sub-tab saat navigasi shortcut dari Beranda
  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (selectedDate) setReflDate(selectedDate);
  }, [selectedDate]);

  const handleSwitchSubTab = (tab) => {
    setSubTab(tab);
    onSubTabChange?.(tab);
  };

  // Query IndexedDB
  const activeReflection = useLiveQuery(() => db.reflections.get(reflDate), [reflDate]);
  const allReflections = useLiveQuery(
    () => db.reflections.orderBy('date').reverse().toArray(),
    []
  );
  const allPrayers = useLiveQuery(
    () => db.prayers.orderBy('id').reverse().toArray(),
    []
  );
  const allStudies = useLiveQuery(
    () => db.studyNotes.orderBy('date').reverse().toArray(),
    []
  );

  // Isi ulang form saat tanggal muhasabah berubah
  useEffect(() => {
    if (activeReflection) {
      setMood(Number(activeReflection.mood) || 4);
      setGratitude(activeReflection.gratitude || '');
      setImprovement(activeReflection.improvement || '');
    } else {
      setMood(4);
      setGratitude('');
      setImprovement('');
    }
  }, [activeReflection, reflDate]);

  /* ---------------------------------------------------------
   * HANDLER MUHASABAH MALAM
   * --------------------------------------------------------- */
  const handleSaveReflection = async (e) => {
    e.preventDefault();
    if (!gratitude.trim() && !improvement.trim()) {
      showToast('Isi minimal satu catatan refleksi', 'error');
      return;
    }

    await db.reflections.put({
      date: reflDate,
      month: toMonthKey(reflDate),
      mood: Number(mood) || 4,
      gratitude: gratitude.trim(),
      improvement: improvement.trim(),
      updatedAt: new Date().toISOString(),
    });

    showToast('Muhasabah malam tersimpan');
  };

  const handleDeleteReflection = async (dateKey) => {
    await db.reflections.delete(dateKey);
    showToast('Catatan muhasabah dihapus');
  };

  /* ---------------------------------------------------------
   * PENCARIAN & FILTER CEPAT (MUHASABAH, DOA, KAJIAN)
   * --------------------------------------------------------- */
  const reflectionsList = allReflections || [];
  const hasReflFilter = reflSearch.trim() !== '' || reflMoodFilter !== 'all';

  const filteredReflections = useMemo(() => {
    const q = reflSearch.trim().toLowerCase();
    return reflectionsList.filter((item) => {
      if (reflMoodFilter !== 'all' && Number(item.mood) !== Number(reflMoodFilter)) {
        return false;
      }
      if (!q) return true;
      return [item.gratitude, item.improvement, formatDateShort(item.date), item.date]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(q));
    });
  }, [reflectionsList, reflSearch, reflMoodFilter]);

  const resetReflFilters = () => {
    setReflSearch('');
    setReflMoodFilter('all');
  };

  /* ---------------------------------------------------------
   * HANDLER DAFTAR DOA 2027
   * --------------------------------------------------------- */
  const prayersList = allPrayers || [];
  const answeredCount = useMemo(
    () => prayersList.filter((p) => p.status === 'answered').length,
    [prayersList]
  );
  const pendingCount = prayersList.length - answeredCount;
  const answeredPercent =
    prayersList.length > 0 ? Math.round((answeredCount / prayersList.length) * 100) : 0;
  const hasPrayerFilter =
    prayerSearch.trim() !== '' ||
    prayerFilter !== 'all' ||
    prayerCategoryFilter !== 'all';

  const filteredPrayers = useMemo(() => {
    const q = prayerSearch.trim().toLowerCase();
    return prayersList.filter((p) => {
      if (prayerFilter !== 'all' && p.status !== prayerFilter) return false;
      if (prayerCategoryFilter !== 'all' && p.category !== prayerCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return [p.title, p.note, p.category]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(q));
    });
  }, [prayersList, prayerFilter, prayerCategoryFilter, prayerSearch]);

  const resetPrayerFilters = () => {
    setPrayerSearch('');
    setPrayerFilter('all');
    setPrayerCategoryFilter('all');
  };

  const openAddPrayer = () => {
    setEditingPrayer(null);
    setPrayerTitle('');
    setPrayerCategory(PRAYER_CATEGORIES[0]);
    setPrayerNote('');
    setShowPrayerSheet(true);
  };

  const openEditPrayer = (prayer) => {
    setEditingPrayer(prayer);
    setPrayerTitle(prayer.title || '');
    setPrayerCategory(prayer.category || PRAYER_CATEGORIES[0]);
    setPrayerNote(prayer.note || '');
    setShowPrayerSheet(true);
  };

  const handleSavePrayer = async (e) => {
    e.preventDefault();
    if (!prayerTitle.trim()) {
      showToast('Tuliskan isi doa terlebih dahulu', 'error');
      return;
    }

    if (editingPrayer) {
      await db.prayers.update(editingPrayer.id, {
        title: prayerTitle.trim(),
        category: prayerCategory,
        note: prayerNote.trim(),
      });
      showToast('Doa diperbarui');
    } else {
      await db.prayers.add({
        title: prayerTitle.trim(),
        category: prayerCategory,
        status: 'pending',
        createdAt: new Date().toISOString(),
        answeredAt: null,
        note: prayerNote.trim(),
      });
      showToast('Doa baru ditambahkan');
    }
    setShowPrayerSheet(false);
  };

  const openAnswerModal = (prayer) => {
    if (prayer.status === 'answered') {
      // Kembalikan ke status berjalan jika diketuk lagi
      db.prayers.update(prayer.id, { status: 'pending', answeredAt: null });
      showToast('Status doa dikembalikan ke Berjalan');
      return;
    }
    setAnsweringPrayer(prayer);
    setAnsweredDate(toISODate());
    setAnsweredNote(prayer.note || '');
  };

  const handleConfirmAnswered = async (e) => {
    e.preventDefault();
    if (!answeringPrayer) return;
    await db.prayers.update(answeringPrayer.id, {
      status: 'answered',
      answeredAt: answeredDate,
      note: answeredNote.trim(),
    });
    setAnsweringPrayer(null);
    showToast('Alhamdulillah, doa ditandai terkabul');
  };

  const handleDeletePrayer = async (id) => {
    await db.prayers.delete(id);
    showToast('Doa dihapus');
  };

  /* ---------------------------------------------------------
   * HANDLER CATATAN KAJIAN
   * --------------------------------------------------------- */
  const studiesList = allStudies || [];
  const hasStudyFilter = studySearch.trim() !== '' || studySpeakerFilter !== 'all';

  const speakerOptions = useMemo(() => {
    const set = new Set();
    for (const study of studiesList) {
      set.add(study.speaker || 'Umum');
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [studiesList]);

  const filteredStudies = useMemo(() => {
    const q = studySearch.trim().toLowerCase();
    return studiesList.filter((study) => {
      if (
        studySpeakerFilter !== 'all' &&
        (study.speaker || 'Umum') !== studySpeakerFilter
      ) {
        return false;
      }
      if (!q) return true;
      return [study.title, study.speaker, study.summary, study.actionItem]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(q));
    });
  }, [studiesList, studySearch, studySpeakerFilter]);

  const resetStudyFilters = () => {
    setStudySearch('');
    setStudySpeakerFilter('all');
  };

  const openAddStudy = () => {
    setEditingStudy(null);
    setStudyDate(toISODate());
    setStudyTitle('');
    setStudySpeaker('');
    setStudySummary('');
    setStudyAction('');
    setShowStudySheet(true);
  };

  const openEditStudy = (study) => {
    setEditingStudy(study);
    setStudyDate(study.date || toISODate());
    setStudyTitle(study.title || '');
    setStudySpeaker(study.speaker || '');
    setStudySummary(study.summary || '');
    setStudyAction(study.actionItem || '');
    setShowStudySheet(true);
  };

  const handleSaveStudy = async (e) => {
    e.preventDefault();
    if (!studyTitle.trim()) {
      showToast('Judul kajian wajib diisi', 'error');
      return;
    }

    if (editingStudy) {
      await db.studyNotes.update(editingStudy.id, {
        date: studyDate,
        title: studyTitle.trim(),
        speaker: studySpeaker.trim() || 'Umum',
        summary: studySummary.trim(),
        actionItem: studyAction.trim(),
      });
      showToast('Catatan kajian diperbarui');
    } else {
      await db.studyNotes.add({
        date: studyDate,
        title: studyTitle.trim(),
        speaker: studySpeaker.trim() || 'Umum',
        summary: studySummary.trim(),
        actionItem: studyAction.trim(),
        createdAt: new Date().toISOString(),
      });
      showToast('Catatan kajian tersimpan');
    }
    setShowStudySheet(false);
  };

  const handleDeleteStudy = async (id) => {
    await db.studyNotes.delete(id);
    showToast('Catatan kajian dihapus');
  };

  // Parameter SVG Circular Ring untuk kartu ringkasan Doa
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (answeredPercent / 100) * ringCircumference;

  return (
    <div className="space-y-4">
      {/* Header & Segmented Pill Switcher */}
      <header className="space-y-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4b8326]">
            Jurnal & Refleksi
          </p>
          <h1 className="text-xl font-extrabold text-[#1f2e17]">
            Muhasabah, Doa & Kajian
          </h1>
        </div>

        <div className="soft-pill p-1 rounded-full grid grid-cols-3 gap-1">
          {[
            { id: 'muhasabah', label: 'Muhasabah', icon: MoonStar },
            { id: 'prayers', label: 'Doa 2027', icon: Sparkles },
            { id: 'studies', label: 'Kajian', icon: BookMarked },
          ].map(({ id, label, icon: Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSwitchSubTab(id)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-bold transition-all ${
                  active
                    ? 'bg-[#4b8326] text-white shadow-xs'
                    : 'text-[#5c6d52] hover:text-[#1f2e17]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </header>

      {/* =======================================================
          SUB-TAB 1: MUHASABAH MALAM
         ======================================================= */}
      {subTab === 'muhasabah' && (
        <div className="space-y-4">
          {/* Date Stepper Bar bergaya referensi */}
          <div className="glass-card px-3 py-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setReflDate(addDays(reflDate, -1))}
              className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
              aria-label="Tanggal sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <label className="relative flex items-center gap-2 text-xs font-bold text-[#1f2e17] cursor-pointer px-3 py-1 rounded-full hover:bg-[#eef3e4]">
              <Calendar className="w-3.5 h-3.5 text-[#4b8326]" />
              <span>{formatDateLong(reflDate)}</span>
              <input
                type="date"
                value={reflDate}
                onChange={(e) => e.target.value && setReflDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>

            <button
              type="button"
              onClick={() => setReflDate(addDays(reflDate, 1))}
              className="p-1.5 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
              aria-label="Tanggal berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Form Refleksi 3 Pertanyaan Singkat */}
          <form onSubmit={handleSaveReflection} className="glass-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#1f2e17]">Evaluasi Malam</h2>
                <p className="text-[11px] text-[#68775e]">
                  Luangkan 2 menit untuk refleksi jujur hari ini
                </p>
              </div>
              {activeReflection && (
                <span className="px-2.5 py-1 rounded-full bg-[#ebf3dc] text-[#38661a] text-[10px] font-bold">
                  Tersimpan
                </span>
              )}
            </div>

            {/* Skala Mood / Energi 1-5 */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-[#1f2e17]">
                  1. Mood & Energi Hari Ini
                </label>
                <span className="text-[11px] font-bold text-[#4b8326]">
                  {MOOD_META[mood]?.label}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((level) => {
                  const selected = mood === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setMood(level)}
                      className={`num-tabular py-2.5 rounded-2xl border text-sm font-extrabold transition-all active:scale-95 ${
                        selected
                          ? 'bg-[#4b8326] text-white border-[#4b8326] shadow-xs'
                          : 'bg-[#f7faf2] text-[#4c5d43] border-[#dce7cb] hover:bg-[#ebf3dc]'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pertanyaan Syukur */}
            <div>
              <label className="block text-xs font-bold text-[#1f2e17] mb-1.5">
                2. Satu hal yang paling disyukuri hari ini
              </label>
              <textarea
                rows="3"
                value={gratitude}
                onChange={(e) => setGratitude(e.target.value)}
                placeholder="Alhamdulillah hari ini diberi kesehatan, pekerjaan lancar..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm text-[#1f2e17] focus:outline-none focus:bg-white focus:border-[#4b8326] resize-none"
              />
            </div>

            {/* Pertanyaan Perbaikan */}
            <div>
              <label className="block text-xs font-bold text-[#1f2e17] mb-1.5">
                3. Satu kekurangan yang ingin diperbaiki besok
              </label>
              <textarea
                rows="3"
                value={improvement}
                onChange={(e) => setImprovement(e.target.value)}
                placeholder="Besok ingin bangun lebih awal sebelum adzan Subuh..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm text-[#1f2e17] focus:outline-none focus:bg-white focus:border-[#4b8326] resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold shadow-sm hover:bg-[#38661a] active:scale-[0.98] transition-all"
            >
              Simpan Muhasabah
            </button>
          </form>

          {/* Riwayat Muhasabah */}
          <section className="glass-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Riwayat Muhasabah</h2>
              <span className="num-tabular text-[11px] font-semibold text-[#68775e]">
                {hasReflFilter
                  ? `${filteredReflections.length} dari ${reflectionsList.length} catatan`
                  : `${reflectionsList.length} catatan`}
              </span>
            </div>

            {reflectionsList.length > 0 && (
              <div className="space-y-2">
                <SearchPill
                  value={reflSearch}
                  onChange={setReflSearch}
                  placeholder="Cari catatan syukur atau perbaikan..."
                  ariaLabel="Cari riwayat muhasabah"
                />
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { id: 'all', label: 'Semua Mood' },
                    ...[1, 2, 3, 4, 5].map((lvl) => ({
                      id: lvl,
                      label: MOOD_META[lvl].label,
                    })),
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setReflMoodFilter(m.id)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                        String(reflMoodFilter) === String(m.id)
                          ? 'bg-[#4b8326] text-white shadow-xs'
                          : 'bg-[#f8faf5] text-[#5c6d52] border border-[#dce7cb]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {reflectionsList.length === 0 ? (
              <p className="text-xs text-[#68775e] text-center py-5">
                Belum ada riwayat muhasabah. Mulai tuliskan refleksi pertamamu di atas.
              </p>
            ) : filteredReflections.length === 0 ? (
              <div className="text-center py-5 space-y-2">
                <p className="text-xs text-[#68775e]">
                  Tidak ada catatan muhasabah yang cocok dengan pencarian atau filter.
                </p>
                <button
                  type="button"
                  onClick={resetReflFilters}
                  className="px-4 py-2 rounded-full bg-[#ebf3dc] text-[#38661a] text-xs font-bold hover:bg-[#dcecc3]"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredReflections.slice(0, 15).map((item) => {
                  const meta = MOOD_META[item.mood] || MOOD_META[3];
                  return (
                    <div
                      key={item.date}
                      onClick={() => setReflDate(item.date)}
                      className="p-3.5 rounded-2xl bg-[#f8faf5] border border-[#e3ecd5] hover:border-[#4b8326]/50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-[#1f2e17]">
                          {formatDateShort(item.date)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`num-tabular px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.color}`}
                          >
                            Mood {item.mood}/5
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteReflection(item.date);
                            }}
                            className="p-1 rounded-lg text-[#7c8c72] hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Hapus muhasabah"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {item.gratitude && (
                        <p className="text-xs text-[#36472c] leading-relaxed">
                          <span className="font-bold text-[#4b8326]">Syukur: </span>
                          {item.gratitude}
                        </p>
                      )}
                      {item.improvement && (
                        <p className="text-xs text-[#54654a] leading-relaxed mt-1">
                          <span className="font-bold text-amber-700">Perbaikan: </span>
                          {item.improvement}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =======================================================
          SUB-TAB 2: DAFTAR DOA 2027
         ======================================================= */}
      {subTab === 'prayers' && (
        <div className="space-y-4">
          {/* Kartu Ringkasan Progres Doa (dengan Circular Ring ala Referensi) */}
          <section className="glass-card p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#68775e]">Harapan & Doa 2027</p>
              <p className="num-tabular text-2xl font-extrabold text-[#1f2e17]">
                {answeredCount}
                <span className="text-sm font-semibold text-[#68775e]">
                  {' '}
                  / {prayersList.length} terkabul
                </span>
              </p>
              <p className="num-tabular text-[11px] font-semibold text-[#4b8326]">
                {pendingCount} doa sedang diperjuangkan
              </p>
            </div>

            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="#e7f0d8"
                  strokeWidth="6"
                />
                <circle
                  cx="32"
                  cy="32"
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
              <span className="num-tabular absolute text-xs font-extrabold text-[#1f2e17]">
                {answeredPercent}%
              </span>
            </div>
          </section>

          {/* Filter & Tombol Tambah Doa */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'pending', label: 'Berjalan' },
                { id: 'answered', label: 'Terkabul' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPrayerFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                    prayerFilter === f.id
                      ? 'bg-[#4b8326] text-white shadow-xs'
                      : 'bg-white text-[#5c6d52] border border-[#dce7cb]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openAddPrayer}
              className="w-9 h-9 rounded-full bg-[#4b8326] text-white flex items-center justify-center shadow-sm hover:bg-[#38661a] active:scale-95 shrink-0"
              aria-label="Tambah doa baru"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Pencarian & Filter Kategori Doa */}
          <div className="flex items-center gap-2">
            <SearchPill
              value={prayerSearch}
              onChange={setPrayerSearch}
              placeholder="Cari doa, catatan, kategori..."
              ariaLabel="Cari daftar doa"
              className="flex-1 min-w-0"
            />
            <select
              value={prayerCategoryFilter}
              onChange={(e) => setPrayerCategoryFilter(e.target.value)}
              aria-label="Filter kategori doa"
              className={SELECT_FILTER_CLASS}
            >
              <option value="all">Semua Kategori</option>
              {PRAYER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Daftar Doa */}
          {filteredPrayers.length === 0 ? (
            <div className="glass-card p-6 text-center space-y-2">
              <Heart className="w-7 h-7 text-[#93b76f] mx-auto" />
              <p className="text-xs font-semibold text-[#5c6d52]">
                {prayersList.length === 0
                  ? 'Belum ada daftar doa. Mulai titipkan harapanmu kepada Allah.'
                  : 'Tidak ada doa yang cocok dengan pencarian atau filter.'}
              </p>
              {prayersList.length === 0 ? (
                <button
                  type="button"
                  onClick={openAddPrayer}
                  className="px-4 py-2 rounded-full bg-[#ebf3dc] text-[#38661a] text-xs font-bold hover:bg-[#dcecc3]"
                >
                  Tulis Doa Pertama
                </button>
              ) : (
                hasPrayerFilter && (
                  <button
                    type="button"
                    onClick={resetPrayerFilters}
                    className="px-4 py-2 rounded-full bg-[#ebf3dc] text-[#38661a] text-xs font-bold hover:bg-[#dcecc3]"
                  >
                    Reset Filter
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredPrayers.map((prayer) => {
                const isAnswered = prayer.status === 'answered';
                return (
                  <div
                    key={prayer.id}
                    className={`glass-card p-4 transition-all ${
                      isAnswered ? 'bg-[#f4faeb]/95 border-[#b7d98b]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openAnswerModal(prayer)}
                        className="mt-0.5 shrink-0 active:scale-90 transition-transform"
                        aria-label={isAnswered ? 'Tandai berjalan' : 'Tandai terkabul'}
                      >
                        {isAnswered ? (
                          <CheckCircle2 className="w-5 h-5 text-[#4b8326]" />
                        ) : (
                          <Clock className="w-5 h-5 text-amber-500" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="px-2 py-0.5 rounded-full bg-[#eef3e4] text-[#4b8326] text-[10px] font-bold">
                            {prayer.category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isAnswered
                                ? 'bg-[#4b8326] text-white'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {isAnswered ? 'Terkabul' : 'Dalam Perjuangan'}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-[#1f2e17] leading-snug">
                          {prayer.title}
                        </h3>

                        {prayer.note && (
                          <p className="text-xs text-[#5c6d52] mt-1 leading-relaxed">
                            {prayer.note}
                          </p>
                        )}

                        <p className="text-[10px] text-[#7c8c72] mt-2">
                          Dicatat {formatDateShort(prayer.createdAt?.slice(0, 10))}
                          {isAnswered && prayer.answeredAt
                            ? ` · Terkabul ${formatDateShort(prayer.answeredAt.slice(0, 10))}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPrayer(prayer)}
                          className="p-1.5 rounded-xl text-[#68775e] hover:bg-[#eef3e4] hover:text-[#1f2e17]"
                          aria-label="Edit doa"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePrayer(prayer.id)}
                          className="p-1.5 rounded-xl text-[#68775e] hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Hapus doa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =======================================================
          SUB-TAB 3: CATATAN KAJIAN
         ======================================================= */}
      {subTab === 'studies' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Catatan Kajian</h2>
              <p className="num-tabular text-[11px] text-[#68775e]">
                {hasStudyFilter
                  ? `${filteredStudies.length} dari ${studiesList.length} ringkasan ilmu`
                  : `${studiesList.length} ringkasan ilmu tersimpan`}
              </p>
            </div>
            <button
              type="button"
              onClick={openAddStudy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4b8326] text-white text-xs font-bold shadow-xs hover:bg-[#38661a] active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </button>
          </div>

          {studiesList.length > 0 && (
            <div className="flex items-center gap-2">
              <SearchPill
                value={studySearch}
                onChange={setStudySearch}
                placeholder="Cari judul, pemateri, ringkasan..."
                ariaLabel="Cari catatan kajian"
                className="flex-1 min-w-0"
              />
              <select
                value={studySpeakerFilter}
                onChange={(e) => setStudySpeakerFilter(e.target.value)}
                aria-label="Filter pemateri kajian"
                className={SELECT_FILTER_CLASS}
              >
                <option value="all">Semua Pemateri</option>
                {speakerOptions.map((speaker) => (
                  <option key={speaker} value={speaker}>
                    {speaker}
                  </option>
                ))}
              </select>
            </div>
          )}

          {studiesList.length === 0 ? (
            <div className="glass-card p-6 text-center space-y-2">
              <BookMarked className="w-7 h-7 text-[#93b76f] mx-auto" />
              <p className="text-xs font-semibold text-[#5c6d52]">
                Belum ada catatan kajian. Ikat ilmu dengan mencatat poin praktiknya.
              </p>
            </div>
          ) : filteredStudies.length === 0 ? (
            <div className="glass-card p-6 text-center space-y-2">
              <BookMarked className="w-7 h-7 text-[#93b76f] mx-auto" />
              <p className="text-xs font-semibold text-[#5c6d52]">
                Tidak ada catatan kajian yang cocok dengan pencarian atau filter.
              </p>
              <button
                type="button"
                onClick={resetStudyFilters}
                className="px-4 py-2 rounded-full bg-[#ebf3dc] text-[#38661a] text-xs font-bold hover:bg-[#dcecc3]"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStudies.map((study) => (
                <article key={study.id} className="glass-card p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-[#4b8326] bg-[#ebf3dc] px-2.5 py-0.5 rounded-full">
                        {formatDateShort(study.date)}
                      </span>
                      <h3 className="text-sm font-extrabold text-[#1f2e17] mt-1.5 leading-snug">
                        {study.title}
                      </h3>
                      <p className="text-xs text-[#68775e] flex items-center gap-1 mt-0.5">
                        <User className="w-3.5 h-3.5 text-[#7da756]" />
                        {study.speaker || 'Umum'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditStudy(study)}
                        className="p-1.5 rounded-xl text-[#68775e] hover:bg-[#eef3e4]"
                        aria-label="Edit kajian"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStudy(study.id)}
                        className="p-1.5 rounded-xl text-[#68775e] hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Hapus kajian"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {study.summary && (
                    <p className="text-xs text-[#3b4d31] leading-relaxed whitespace-pre-line">
                      {study.summary}
                    </p>
                  )}

                  {study.actionItem && (
                    <div className="p-3 rounded-2xl bg-[#f3f8ea] border border-[#dceac4]">
                      <p className="text-[11px] font-extrabold text-[#38661a] flex items-center gap-1.5 mb-1">
                        <ListChecks className="w-3.5 h-3.5" />
                        Poin Praktik (Action Item)
                      </p>
                      <p className="text-xs text-[#2d4022] leading-relaxed whitespace-pre-line">
                        {study.actionItem}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =======================================================
          BOTTOM SHEET: TAMBAH / EDIT DOA
         ======================================================= */}
      {showPrayerSheet && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end justify-center animate-fade-in"
          onClick={() => setShowPrayerSheet(false)}
        >
          <form
            onSubmit={handleSavePrayer}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-7 shadow-2xl animate-slide-up space-y-3.5"
          >
            <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1f2e17]">
                {editingPrayer ? 'Edit Doa' : 'Tambah Doa 2027'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPrayerSheet(false)}
                className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Isi Doa / Harapan Spesifik
              </label>
              <textarea
                rows="3"
                value={prayerTitle}
                onChange={(e) => setPrayerTitle(e.target.value)}
                placeholder="Tuliskan doa spesifik Anda di tahun 2027..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326] resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1.5">
                Kategori
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PRAYER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPrayerCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      prayerCategory === cat
                        ? 'bg-[#4b8326] text-white'
                        : 'bg-[#eef3e4] text-[#4c5d43]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Catatan / Ikhtiar (Opsional)
              </label>
              <input
                type="text"
                value={prayerNote}
                onChange={(e) => setPrayerNote(e.target.value)}
                placeholder="Langkah ikhtiar atau catatan syukur..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a]"
            >
              {editingPrayer ? 'Simpan Perubahan' : 'Simpan Doa'}
            </button>
          </form>
        </div>
      )}

      {/* =======================================================
          BOTTOM SHEET: TANDAI DOA TERKABUL
         ======================================================= */}
      {answeringPrayer && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end justify-center animate-fade-in"
          onClick={() => setAnsweringPrayer(null)}
        >
          <form
            onSubmit={handleConfirmAnswered}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-7 shadow-2xl animate-slide-up space-y-3.5"
          >
            <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1f2e17]">
                Alhamdulillah, Doa Terkabul!
              </h3>
              <button
                type="button"
                onClick={() => setAnsweringPrayer(null)}
                className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-semibold text-[#38661a] bg-[#ebf3dc] p-3 rounded-2xl">
              &ldquo;{answeringPrayer.title}&rdquo;
            </p>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Tanggal Terkabul
              </label>
              <input
                type="date"
                value={answeredDate}
                onChange={(e) => setAnsweredDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Catatan Syukur
              </label>
              <textarea
                rows="3"
                value={answeredNote}
                onChange={(e) => setAnsweredNote(e.target.value)}
                placeholder="Ceritakan momen indah saat doa ini terwujud..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326] resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a]"
            >
              Tandai Terkabul
            </button>
          </form>
        </div>
      )}

      {/* =======================================================
          BOTTOM SHEET: TAMBAH / EDIT CATATAN KAJIAN
         ======================================================= */}
      {showStudySheet && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end justify-center animate-fade-in"
          onClick={() => setShowStudySheet(false)}
        >
          <form
            onSubmit={handleSaveStudy}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-7 shadow-2xl animate-slide-up space-y-3.5 max-h-[90dvh] overflow-y-auto"
          >
            <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1f2e17]">
                {editingStudy ? 'Edit Catatan Kajian' : 'Catatan Kajian Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowStudySheet(false)}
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
                  value={studyDate}
                  onChange={(e) => setStudyDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                  Pemateri / Ustadz
                </label>
                <input
                  type="text"
                  value={studySpeaker}
                  onChange={(e) => setStudySpeaker(e.target.value)}
                  placeholder="Nama pemateri"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Judul / Tema Kajian
              </label>
              <input
                type="text"
                value={studyTitle}
                onChange={(e) => setStudyTitle(e.target.value)}
                placeholder="Contoh: Menjaga Istiqomah di Tengah Kesibukan"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Ringkasan Inti
              </label>
              <textarea
                rows="3"
                value={studySummary}
                onChange={(e) => setStudySummary(e.target.value)}
                placeholder="Poin-poin utama yang didapat dari kajian..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326] resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                3 Poin Praktik (Action Item)
              </label>
              <textarea
                rows="3"
                value={studyAction}
                onChange={(e) => setStudyAction(e.target.value)}
                placeholder={"1. ...\n2. ...\n3. ..."}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:border-[#4b8326] resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a]"
            >
              {editingStudy ? 'Simpan Perubahan' : 'Simpan Catatan Kajian'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}