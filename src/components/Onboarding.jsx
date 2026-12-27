import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Leaf,
  MapPin,
  MoonStar,
  Sparkles,
} from 'lucide-react';
import { setSetting } from '../db/database';
import {
  CITY_LIST,
  DEFAULT_CITY_ID,
  createCustomLocation,
  findCityById,
  getTimezoneLabel,
} from '../data/cities';

const TARGET_PRESETS = [2, 4, 10, 20];

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [cityId, setCityId] = useState(DEFAULT_CITY_ID);
  const [gpsLocation, setGpsLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [target, setTarget] = useState(4);
  const [customTarget, setCustomTarget] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const selectedCity = useMemo(
    () => gpsLocation || findCityById(cityId) || findCityById(DEFAULT_CITY_ID),
    [cityId, gpsLocation]
  );

  const effectiveTarget = useMemo(() => {
    const custom = Number(customTarget);
    if (customTarget.trim() && custom >= 1) return Math.min(200, Math.round(custom));
    return target;
  }, [customTarget, target]);

  const khatamDays = Math.max(1, Math.ceil(604 / Math.max(1, effectiveTarget)));

  const goNext = () => {
    if (step === 1) {
      if (!name.trim()) {
        setNameError('Isi nama panggilan dulu ya, agar sapaan terasa personal.');
        return;
      }
      setNameError('');
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setLocationError('Browser ini belum mendukung akses lokasi. Silakan pilih kota.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLocation(
          createCustomLocation(position.coords.latitude, position.coords.longitude)
        );
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationError('Izin lokasi tidak tersedia. Tidak masalah, pilih kota saja.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  };

  const handleFinish = async () => {
    if (!selectedCity || isSaving) return;
    setIsSaving(true);
    try {
      const cleanName = name.trim().slice(0, 30);
      await setSetting('profileName', cleanName);
      await setSetting('prayerLocation', selectedCity);
      await setSetting('dailyReadingTarget', effectiveTarget);
      await setSetting('onboardingDone', true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-dvh w-full max-w-md mx-auto px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-8 flex flex-col">
      {/* Hero sapaan */}
      <div className="hero-gradient rounded-[2rem] p-5 text-white relative overflow-hidden shrink-0">
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
        <div className="absolute right-8 top-14 w-14 h-14 rounded-full bg-white/8" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-white/15 flex items-center justify-center">
              <Leaf className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/75">
                IbadahKu 2027
              </p>
              <p className="text-xs font-bold">Teman perjalanan ibadahmu</p>
            </div>
          </div>
          <MoonStar className="w-6 h-6 text-white/75" />
        </div>

        <div className="relative mt-6">
          <p className="text-[11px] font-semibold text-white/75">Selamat datang</p>
          <h1 className="text-2xl font-extrabold leading-tight mt-1">
            Assalamu&apos;alaikum,
            <br />
            {name.trim() || 'Sahabat'}
          </h1>
          <p className="text-[11px] text-white/78 leading-relaxed mt-2 max-w-[280px]">
            Catat ibadah harian, jadwal sholat, tilawah, dan muhasabah — semuanya
            tersimpan lokal di perangkatmu.
          </p>
        </div>

        <div className="relative flex items-center gap-1.5 mt-5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                s === step ? 'w-7 bg-white' : s < step ? 'w-4 bg-white/70' : 'w-4 bg-white/25'
              }`}
            />
          ))}
          <span className="ml-auto text-[10px] font-bold text-white/70">
            Langkah {step} dari 3
          </span>
        </div>
      </div>

      {/* Konten langkah */}
      <div className="flex-1 mt-4">
        {step === 1 && (
          <section className="glass-card p-5 space-y-4 animate-fade-in">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#1f2e17]">Siapa nama panggilanmu?</h2>
                <p className="text-[11px] text-[#68775e]">
                  Nama ini muncul di sapaan Beranda dan kartu profil.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1.5">
                Nama panggilan
              </label>
              <input
                type="text"
                value={name}
                maxLength={30}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && goNext()}
                placeholder="Contoh: Ahmad, Aisyah, atau Akhi"
                autoFocus
                className="w-full px-4 py-3 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
              />
              {nameError && (
                <p className="text-[11px] font-semibold text-rose-600 mt-1.5">{nameError}</p>
              )}
            </div>

            <div className="rounded-2xl bg-[#f3f8ea] border border-[#dceac4] p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#4b8326]">
                Pratinjau sapaan
              </p>
              <p className="text-sm font-extrabold text-[#1f2e17] mt-1">
                Assalamu&apos;alaikum, {name.trim() || 'Sahabat'}
              </p>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="glass-card p-5 space-y-4 animate-fade-in">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#1f2e17]">Pilih kota jadwal sholat</h2>
                <p className="text-[11px] text-[#68775e]">
                  Cukup sekali. Jadwal dihitung offline tanpa internet.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1.5">Kota</label>
              <select
                value={gpsLocation ? 'custom' : cityId}
                onChange={(e) => {
                  if (e.target.value === 'custom') return;
                  setGpsLocation(null);
                  setCityId(e.target.value);
                }}
                className="w-full px-4 py-3 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
              >
                {gpsLocation && <option value="custom">Lokasi Saat Ini (GPS)</option>}
                {CITY_LIST.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name} — {city.province}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#eef3e4] text-[#38661a] border border-[#dce7cb] text-xs font-bold hover:bg-[#dcecc3] active:scale-[0.98] disabled:opacity-60"
            >
              <MapPin className="w-3.5 h-3.5" />
              {locating ? 'Mencari lokasi...' : 'Gunakan Lokasi Saat Ini (GPS)'}
            </button>
            {locationError && (
              <p className="text-[11px] font-semibold text-amber-700 -mt-1">{locationError}</p>
            )}

            {selectedCity && (
              <div className="rounded-2xl bg-[#f3f8ea] border border-[#dceac4] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#1f2e17] truncate">
                    {selectedCity.name}
                  </p>
                  <p className="num-tabular text-[11px] text-[#68775e] mt-0.5">
                    {Number(selectedCity.lat).toFixed(2)}°, {Number(selectedCity.lng).toFixed(2)}° ·{' '}
                    {getTimezoneLabel(selectedCity.tz)}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#4b8326] text-white text-[10px] font-bold shrink-0">
                  Kemenag RI
                </span>
              </div>
            )}
          </section>
        )}

        {step === 3 && (
          <section className="glass-card p-5 space-y-4 animate-fade-in">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#1f2e17]">Target tilawah harian</h2>
                <p className="text-[11px] text-[#68775e]">
                  Pilih target awal yang realistis. Bisa diubah kapan saja di Setelan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {TARGET_PRESETS.map((pages) => {
                const active = !customTarget.trim() && target === pages;
                return (
                  <button
                    key={pages}
                    type="button"
                    onClick={() => {
                      setTarget(pages);
                      setCustomTarget('');
                    }}
                    className={`num-tabular py-3 rounded-2xl border text-xs font-extrabold transition-all active:scale-95 ${
                      active
                        ? 'bg-[#4b8326] text-white border-[#4b8326] shadow-xs'
                        : 'bg-[#f8faf5] text-[#4c5d43] border-[#dce7cb] hover:bg-[#ebf3dc]'
                    }`}
                  >
                    {pages} hal
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1.5">
                Atau target kustom (1–200 halaman)
              </label>
              <input
                type="number"
                min="1"
                max="200"
                value={customTarget}
                onChange={(e) => setCustomTarget(e.target.value)}
                placeholder="Misal: 8"
                className="num-tabular w-full px-4 py-3 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
              />
            </div>

            <div className="rounded-2xl bg-[#f3f8ea] border border-[#dceac4] p-3.5 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#4b8326] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-extrabold text-[#1f2e17]">
                  {effectiveTarget} halaman/hari
                </p>
                <p className="text-[11px] text-[#68775e] leading-relaxed mt-0.5">
                  Estimasi khatam 30 juz (±604 halaman) dalam <strong>{khatamDays} hari</strong>{' '}
                  jika konsisten. 1 juz setara ±20 halaman.
                </p>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Navigasi langkah */}
      <div className="mt-5 flex items-center gap-2.5 shrink-0">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-white border border-[#dce7cb] text-xs font-bold text-[#5c6d52] hover:bg-[#eef3e4] active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali
          </button>
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={goNext}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#4b8326] text-white text-sm font-extrabold shadow-md shadow-[#4b8326]/25 hover:bg-[#38661a] active:scale-[0.98]"
          >
            Lanjut
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            disabled={isSaving}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#4b8326] text-white text-sm font-extrabold shadow-md shadow-[#4b8326]/25 hover:bg-[#38661a] active:scale-[0.98] disabled:opacity-60"
          >
            {isSaving ? (
              'Menyiapkan...'
            ) : (
              <>
                <Check className="w-4 h-4" />
                Mulai IbadahKu 2027
              </>
            )}
          </button>
        )}
      </div>

      <p className="text-center text-[10px] text-[#7b8b70] mt-4">
        100% offline-first · Data tersimpan di perangkatmu sendiri
      </p>
    </div>
  );
}
