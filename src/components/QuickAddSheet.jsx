import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ChevronRight,
  HandCoins,
  Heart,
  HeartHandshake,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { PRAYER_CATEGORIES } from '../db/database';
import { addGoodDeed, addPrayer, addReadingLog } from '../utils/records';
import { toISODate } from '../utils/format';

const QUICK_PAGES = [1, 2, 4, 10, 20];
const QUICK_CHARITY = [5000, 10000, 20000, 50000, 100000];
const KINDNESS_TEMPLATES = [
  'Membantu keluarga/rekan',
  'Berbagi makanan/minuman',
  'Menjaga lisan & emosi',
  'Menjenguk / mendoakan orang lain',
];

const OPTIONS = [
  {
    id: 'tilawah',
    label: 'Tilawah',
    desc: "Catat halaman Al-Qur'an",
    icon: BookOpen,
    iconClass: 'bg-[#ebf3dc] text-[#4b8326]',
    accent: 'sky',
  },
  {
    id: 'charity',
    label: 'Sedekah',
    desc: 'Infaq, sedekah, & donasi',
    icon: HandCoins,
    iconClass: 'bg-amber-50 text-amber-600',
    accent: 'amber',
  },
  {
    id: 'kindness',
    label: 'Kebaikan',
    desc: 'Amal baik harian',
    icon: HeartHandshake,
    iconClass: 'bg-rose-50 text-rose-500',
    accent: 'rose',
  },
  {
    id: 'prayer',
    label: 'Doa',
    desc: 'Titipkan doa & harapan',
    icon: Heart,
    iconClass: 'bg-sky-50 text-sky-600',
    accent: 'sky',
  },
];

function formatRupiahShort(value) {
  const num = Number(value) || 0;
  if (num >= 1000000) return `Rp${num / 1000000} jt`;
  if (num >= 1000) return `Rp${num / 1000} rb`;
  return `Rp${num}`;
}

function getTodayIso() {
  return toISODate();
}

/**
 * Quick-Add global: tombol "+" di BottomNav.
 * Mencatat Tilawah, Sedekah, Kebaikan, atau Doa dari halaman mana pun.
 */
export default function QuickAddSheet({ onClose, showToast, selectedDate }) {
  const [type, setType] = useState(null);
  const [date, setDate] = useState(() => selectedDate || getTodayIso());
  const [isSaving, setIsSaving] = useState(false);

  // Form Tilawah
  const [pages, setPages] = useState('2');
  const [readPosition, setReadPosition] = useState('');

  // Form Sedekah & Kebaikan
  const [amount, setAmount] = useState('');
  const [deedNote, setDeedNote] = useState('');

  // Form Doa
  const [prayerTitle, setPrayerTitle] = useState('');
  const [prayerCategory, setPrayerCategory] = useState(PRAYER_CATEGORIES[0]);
  const [prayerNote, setPrayerNote] = useState('');

  const activeOption = OPTIONS.find((opt) => opt.id === type) || null;

  const chooseType = (nextType) => {
    setType(nextType);
    setDate(selectedDate || getTodayIso());
    setDeedNote('');
    setAmount('');
    setPages('2');
    setReadPosition('');
    setPrayerTitle('');
    setPrayerCategory(PRAYER_CATEGORIES[0]);
    setPrayerNote('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!type || isSaving) return;
    if (!date) {
      showToast('Tanggal wajib diisi', 'error');
      return;
    }

    setIsSaving(true);
    try {
      if (type === 'tilawah') {
        const numPages = Math.round(Number(pages));
        if (!Number.isFinite(numPages) || numPages < 1 || numPages > 604) {
          showToast('Jumlah halaman harus 1–604', 'error');
          return;
        }
        const result = await addReadingLog({
          date,
          pages: numPages,
          lastPosition: readPosition,
        });
        showToast(`+${numPages} halaman tilawah dicatat · Hal ${result.page}`);
      } else if (type === 'charity') {
        const numericAmount = Math.max(0, Number(amount) || 0);
        if (numericAmount <= 0 && !deedNote.trim()) {
          showToast('Isi nominal atau catatan sedekah', 'error');
          return;
        }
        await addGoodDeed({
          date,
          type: 'charity',
          amount: numericAmount,
          note: deedNote,
        });
        showToast('Sedekah tercatat, jazakallahu khairan');
      } else if (type === 'kindness') {
        if (!deedNote.trim()) {
          showToast('Tuliskan kebaikan yang kamu lakukan', 'error');
          return;
        }
        await addGoodDeed({ date, type: 'kindness', note: deedNote });
        showToast('Kebaikan harian tercatat');
      } else if (type === 'prayer') {
        if (!prayerTitle.trim()) {
          showToast('Tuliskan isi doa terlebih dahulu', 'error');
          return;
        }
        await addPrayer({
          title: prayerTitle,
          category: prayerCategory,
          note: prayerNote,
        });
        showToast('Doa baru ditambahkan ke Jurnal Doa');
      }
      onClose();
    } catch (error) {
      showToast(error.message || 'Gagal menyimpan catatan', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const submitLabel =
    type === 'tilawah'
      ? 'Simpan Tilawah'
      : type === 'charity'
        ? 'Simpan Sedekah'
        : type === 'kindness'
          ? 'Simpan Kebaikan'
          : 'Simpan Doa';

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#1f2e17]/45 backdrop-blur-xs flex items-end sm:items-center justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Catat cepat"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-7 shadow-2xl animate-slide-up max-h-[92dvh] overflow-y-auto"
      >
        <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeOption ? (
              <button
                type="button"
                onClick={() => setType(null)}
                aria-label="Kembali pilih jenis catatan"
                className="p-2 -ml-1 rounded-full text-[#5c6d52] hover:bg-[#eef3e4] shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : null}
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                activeOption ? activeOption.iconClass : 'bg-[#4b8326] text-white'
              }`}
            >
              {activeOption ? (
                <activeOption.icon className="w-5 h-5" />
              ) : (
                <Plus className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1f2e17] leading-tight">
                {activeOption ? `Catat ${activeOption.label}` : 'Catat Cepat'}
              </h2>
              <p className="text-[11px] text-[#68775e]">
                {activeOption
                  ? activeOption.desc
                  : 'Pilih jenis catatan — tersimpan otomatis di perangkat'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup catat cepat"
            className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pemilih jenis catatan */}
        {!type && (
          <div className="space-y-3 animate-fade-in">
            <div className="grid grid-cols-2 gap-2.5">
              {OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => chooseType(opt.id)}
                    className="rounded-2xl p-4 bg-[#f8faf5] border border-[#e4ecd6] text-left hover:border-[#4b8326]/60 hover:bg-[#f3f8ea] active:scale-[0.97] transition-all"
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center ${opt.iconClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <p className="mt-3 text-sm font-extrabold text-[#1f2e17] flex items-center justify-between">
                      {opt.label}
                      <ChevronRight className="w-4 h-4 text-[#93a487]" />
                    </p>
                    <p className="text-[11px] text-[#68775e] mt-0.5 leading-snug">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <p className="text-center text-[10px] text-[#7b8b70] leading-relaxed pt-1">
              Tanggal catatan bisa disesuaikan setelah memilih jenis catatan.
            </p>
          </div>
        )}

        {/* Form catatan */}
        {type && (
          <form onSubmit={handleSubmit} className="space-y-3.5 animate-fade-in">
            {/* Tanggal */}
            <div className="flex items-center gap-2 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] px-3.5 py-2.5">
              <CalendarDays className="w-4 h-4 text-[#4b8326] shrink-0" />
              <label
                htmlFor="quick-add-date"
                className="text-[11px] font-bold text-[#4c5d43]"
              >
                Tanggal
              </label>
              <input
                id="quick-add-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="ml-auto bg-transparent text-xs font-bold text-[#1f2e17] focus:outline-none"
              />
            </div>

            {type === 'tilawah' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1.5">
                    Jumlah halaman
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {QUICK_PAGES.map((p) => {
                      const active = Number(pages) === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPages(String(p))}
                          className={`num-tabular py-2.5 rounded-2xl text-xs font-extrabold border transition-all active:scale-95 ${
                            active
                              ? 'bg-[#4b8326] text-white border-[#4b8326] shadow-xs'
                              : 'bg-[#f8faf5] text-[#4c5d43] border-[#dce7cb] hover:bg-[#ebf3dc]'
                          }`}
                        >
                          +{p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1">
                    Atau jumlah lain (1–604 halaman)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="604"
                    inputMode="numeric"
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    className="num-tabular w-full px-4 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm font-extrabold focus:outline-none focus:bg-white focus:border-[#4b8326]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1">
                    Posisi terakhir (opsional)
                  </label>
                  <input
                    type="text"
                    value={readPosition}
                    onChange={(e) => setReadPosition(e.target.value)}
                    placeholder="Misal: Juz 5 · Hal 102"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-xs font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
                  />
                  <p className="text-[10px] text-[#7b8b70] mt-1.5">
                    Kosongkan untuk otomatis melanjutkan dari bookmark halaman terakhir.
                  </p>
                </div>
              </>
            )}

            {type === 'charity' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1.5">
                    Nominal sedekah (Rp)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5 mb-2">
                    {QUICK_CHARITY.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setAmount(String(value))}
                        className={`num-tabular py-2 rounded-xl text-[10px] font-extrabold border transition-all active:scale-95 ${
                          Number(amount) === value
                            ? 'bg-[#4b8326] text-white border-[#4b8326] shadow-xs'
                            : 'bg-[#f8faf5] text-[#4c5d43] border-[#dce7cb] hover:bg-[#ebf3dc]'
                        }`}
                      >
                        {formatRupiahShort(value)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Nominal lain, misal 15000"
                    className="num-tabular w-full px-4 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm font-extrabold focus:outline-none focus:bg-white focus:border-[#4b8326]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    value={deedNote}
                    onChange={(e) => setDeedNote(e.target.value)}
                    placeholder="Misal: infaq masjid, bantu tetangga"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-xs font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
                  />
                </div>
              </>
            )}

            {type === 'kindness' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1.5">
                    Kebaikan hari ini
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {KINDNESS_TEMPLATES.map((template) => (
                      <button
                        key={template}
                        type="button"
                        onClick={() => setDeedNote(template)}
                        className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold border transition-all active:scale-95 ${
                          deedNote === template
                            ? 'bg-[#4b8326] text-white border-[#4b8326]'
                            : 'bg-[#f8faf5] text-[#4c5d43] border-[#dce7cb] hover:bg-[#ebf3dc]'
                        }`}
                      >
                        {template}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows="2"
                    value={deedNote}
                    onChange={(e) => setDeedNote(e.target.value)}
                    maxLength={160}
                    placeholder="Tulis kebaikan kecil yang kamu lakukan..."
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-xs font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326] resize-none"
                  />
                </div>
              </>
            )}

            {type === 'prayer' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1">
                    Isi doa / harapan
                  </label>
                  <textarea
                    rows="3"
                    value={prayerTitle}
                    onChange={(e) => setPrayerTitle(e.target.value)}
                    placeholder="Tuliskan doa spesifik yang sedang diperjuangkan..."
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1.5">
                    Kategori
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRAYER_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPrayerCategory(cat)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all active:scale-95 ${
                          prayerCategory === cat
                            ? 'bg-[#4b8326] text-white'
                            : 'bg-[#eef3e4] text-[#4c5d43] hover:bg-[#ebf3dc]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4c5d43] mb-1">
                    Catatan / ikhtiar (opsional)
                  </label>
                  <input
                    type="text"
                    value={prayerNote}
                    onChange={(e) => setPrayerNote(e.target.value)}
                    placeholder="Langkah ikhtiar yang sedang diusahakan..."
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-xs font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#4b8326] text-white text-xs font-extrabold shadow-md shadow-[#4b8326]/25 hover:bg-[#38661a] active:scale-[0.98] disabled:opacity-60"
            >
              {isSaving ? (
                'Menyimpan...'
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {submitLabel}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
