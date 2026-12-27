import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Fingerprint,
  Link2,
  RotateCcw,
  Smartphone,
  X,
} from 'lucide-react';
import { formatDateShort } from '../utils/format';

const STORAGE_KEY = 'ibadahku_tasbih_v1';

const PRESETS = [
  { id: '33', label: '33x' },
  { id: '100', label: '100x' },
  { id: 'free', label: 'Bebas' },
];

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function savePersistedState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Penyimpanan lokal bisa diblokir pada mode privat; abaikan dengan aman.
  }
}

export default function TasbihModal({
  linkedItems = [],
  initialItemId = null,
  selectedDate,
  onClose,
  onComplete,
  showToast,
}) {
  const [session, setSession] = useState(() => {
    const saved = loadPersistedState();
    const linkedFromSaved = saved?.linkedItemId ? String(saved.linkedItemId) : '';
    const linkedFromOpen = initialItemId ? String(initialItemId) : '';
    const linkedItemId = linkedFromOpen || linkedFromSaved;

    let count = Math.max(0, Number(saved?.count) || 0);
    let dhikr = saved?.dhikr || 'Subhanallah';

    // Membuka tasbih dari item checklist yang berbeda memulai sesi baru.
    if (linkedFromOpen && linkedFromSaved && linkedFromOpen !== linkedFromSaved) {
      count = 0;
      const openedItem = linkedItems.find((item) => String(item.id) === linkedFromOpen);
      if (openedItem) dhikr = openedItem.name;
    }

    return {
      count,
      preset: ['33', '100', 'free'].includes(saved?.preset) ? saved.preset : '33',
      freeTarget: saved?.freeTarget ?? '',
      dhikr,
      linkedItemId,
      haptic: saved?.haptic !== false,
    };
  });
  const [confirmReset, setConfirmReset] = useState(false);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    savePersistedState(session);
  }, [session]);

  useEffect(() => {
    if (!confirmReset) return undefined;
    const timer = setTimeout(() => setConfirmReset(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmReset]);

  const target = useMemo(() => {
    if (session.preset === '33') return 33;
    if (session.preset === '100') return 100;
    const custom = Number(session.freeTarget);
    return session.freeTarget !== '' && Number.isFinite(custom) && custom > 0
      ? Math.min(9999, Math.round(custom))
      : 0;
  }, [session.preset, session.freeTarget]);

  const progress = target > 0 ? Math.min(100, (session.count / target) * 100) : 0;
  const isComplete = target > 0 && session.count >= target;
  const remaining = target > 0 ? Math.max(0, target - session.count) : 0;

  const linkedItem = useMemo(
    () => linkedItems.find((item) => String(item.id) === String(session.linkedItemId)) || null,
    [linkedItems, session.linkedItemId]
  );

  const updateSession = (patch) => setSession((prev) => ({ ...prev, ...patch }));

  const vibrate = (pattern) => {
    if (!session.haptic) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // navigator.vibrate tidak tersedia di semua browser.
    }
  };

  const handleTap = () => {
    if (isComplete) return;
    const nextCount = session.count + 1;
    updateSession({ count: nextCount });
    vibrate(12);

    setPulse(true);
    setTimeout(() => setPulse(false), 140);

    if (target > 0 && nextCount === target) {
      vibrate([30, 45, 90]);
      if (linkedItem) {
        onComplete?.(linkedItem, target);
      } else {
        showToast?.(`Target ${target}x selesai. Alhamdulillah!`);
      }
    }
  };

  const handlePresetChange = (presetId) => {
    setConfirmReset(false);
    updateSession({ preset: presetId });
  };

  const handleReset = () => {
    if (session.count === 0) return;
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    updateSession({ count: 0 });
    vibrate(20);
  };

  const ringRadius = 86;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (progress / 100) * ringCircumference;

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#1f2e17]/45 backdrop-blur-xs flex items-end sm:items-center justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-7 shadow-2xl animate-slide-up max-h-[94dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Tasbih digital"
      >
        <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
              <Fingerprint className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1f2e17]">Tasbih Digital</h2>
              <p className="text-[11px] text-[#68775e]">
                Ketuk lingkaran untuk berdzikir · {formatDateShort(selectedDate)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tasbih"
            className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Label dzikir */}
        <div className="mb-3">
          <label className="block text-[11px] font-bold text-[#4c5d43] mb-1.5">
            Lafaz dzikir
          </label>
          <input
            type="text"
            value={session.dhikr}
            maxLength={48}
            onChange={(e) => updateSession({ dhikr: e.target.value })}
            placeholder="Subhanallah, Alhamdulillah, Allahu Akbar..."
            className="w-full px-4 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm font-bold text-center text-[#1f2e17] focus:outline-none focus:bg-white focus:border-[#4b8326]"
          />
        </div>

        {/* Preset target */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          {PRESETS.map((preset) => {
            const active = session.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetChange(preset.id)}
                className={`py-2.5 rounded-2xl text-xs font-extrabold border transition-all active:scale-95 ${
                  active
                    ? 'bg-[#4b8326] text-white border-[#4b8326] shadow-xs'
                    : 'bg-[#f8faf5] text-[#4c5d43] border-[#dce7cb] hover:bg-[#ebf3dc]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {session.preset === 'free' && (
          <div className="mb-5 flex items-center gap-2 animate-fade-in">
            <label className="text-[11px] font-bold text-[#4c5d43] shrink-0">
              Target bebas
            </label>
            <input
              type="number"
              min="1"
              max="9999"
              inputMode="numeric"
              value={session.freeTarget}
              onChange={(e) => updateSession({ freeTarget: e.target.value })}
              placeholder="Kosongkan = tanpa batas"
              className="num-tabular flex-1 px-3.5 py-2 rounded-full bg-[#f8faf5] border border-[#dce7cb] text-xs font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
            />
          </div>
        )}

        {/* Tombol ketuk utama */}
        <div className="flex flex-col items-center mb-5">
          <button
            type="button"
            onClick={handleTap}
            disabled={isComplete}
            aria-label={`Hitung dzikir ${session.dhikr}. ${session.count} kali`}
            className={`relative w-52 h-52 rounded-full flex items-center justify-center select-none transition-transform ${
              isComplete ? 'cursor-default' : 'active:scale-[0.97]'
            } ${pulse ? 'tasbih-pulse' : ''}`}
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r={ringRadius}
                fill="none"
                stroke="#eaf1de"
                strokeWidth="10"
              />
              {target > 0 && (
                <circle
                  cx="100"
                  cy="100"
                  r={ringRadius}
                  fill="none"
                  stroke={isComplete ? '#d99a2b' : '#4b8326'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-200"
                />
              )}
            </svg>
            <span
              className={`w-[168px] h-[168px] rounded-full flex flex-col items-center justify-center shadow-inner transition-colors ${
                isComplete
                  ? 'bg-gradient-to-br from-[#fff7e3] to-[#f5e7bd]'
                  : 'bg-gradient-to-br from-[#f3f9ea] to-[#e7f1d7]'
              }`}
            >
              <span
                className={`num-tabular text-5xl font-extrabold leading-none ${
                  isComplete ? 'text-[#9a6a12]' : 'text-[#1f2e17]'
                }`}
              >
                {session.count}
              </span>
              <span className="text-[11px] font-bold text-[#68775e] mt-1.5">
                {target > 0
                  ? isComplete
                    ? `Target ${target}x selesai`
                    : `dari ${target}x · sisa ${remaining}`
                  : 'tanpa batas'}
              </span>
              {isComplete && (
                <CheckCircle2 className="w-5 h-5 text-[#b47b18] mt-1.5" />
              )}
            </span>
          </button>
          <p className="text-[11px] font-semibold text-[#4b8326] mt-3">
            {isComplete
              ? 'Masyaallah, target tercapai. Tekan Reset untuk sesi baru.'
              : `Ketuk untuk berdzikir${session.haptic ? ' · getar halus aktif' : ''}`}
          </p>
        </div>

        {/* Kaitkan ke checklist */}
        <div className="rounded-2xl bg-[#f8faf5] border border-[#e4ecd6] p-3.5 space-y-2 mb-4">
          <div className="flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#4b8326]" />
            <label className="text-[11px] font-extrabold text-[#4c5d43]">
              Kaitkan ke checklist harian
            </label>
          </div>
          <select
            value={session.linkedItemId}
            onChange={(e) => updateSession({ linkedItemId: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#dce7cb] text-xs font-semibold focus:outline-none focus:border-[#4b8326]"
          >
            <option value="">Tidak dikaitkan</option>
            {linkedItems.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.name}
              </option>
            ))}
          </select>
          <p className="text-[10px] text-[#68775e] leading-relaxed">
            {linkedItem
              ? `Saat target tercapai, ${linkedItem.name} pada ${formatDateShort(selectedDate)} otomatis tercentang selesai.`
              : 'Pilih Dzikir Pagi/Petang (atau ibadah sunnah lain) agar otomatis tercentang saat target selesai.'}
          </p>
        </div>

        {/* Aksi bawah */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={session.count === 0}
            className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-full border text-xs font-bold transition-all active:scale-[0.98] disabled:opacity-40 ${
              confirmReset
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white text-[#5c6d52] border-[#dce7cb] hover:bg-[#f4f7ee]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {session.count === 0
              ? 'Reset'
              : confirmReset
                ? 'Tekan lagi untuk reset'
                : 'Reset aman'}
          </button>
          <button
            type="button"
            onClick={() => updateSession({ haptic: !session.haptic })}
            className={`flex items-center justify-center gap-1.5 px-4 py-3 rounded-full border text-xs font-bold transition-all active:scale-[0.98] ${
              session.haptic
                ? 'bg-[#ebf3dc] text-[#38661a] border-[#c4dfa0]'
                : 'bg-white text-[#7b8b70] border-[#dce7cb]'
            }`}
            aria-pressed={session.haptic}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Getar {session.haptic ? 'ON' : 'OFF'}
          </button>
        </div>
        <p className="text-[10px] text-[#7b8b70] text-center mt-2.5">
          Reset hanya mengatur ulang hitungan, tidak membatalkan centang checklist.
        </p>
      </div>
    </div>
  );
}
