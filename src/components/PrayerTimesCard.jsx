import { useEffect, useMemo, useState } from 'react';
import { Clock3, MapPin, Sunrise } from 'lucide-react';
import { getPrayerSchedule, isValidLocation } from '../utils/prayerTimes';

export default function PrayerTimesCard({ location, onOpenSettings }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(timer);
  }, []);

  const schedule = useMemo(() => {
    if (!isValidLocation(location)) return null;
    try {
      return getPrayerSchedule(location, now);
    } catch (error) {
      console.warn('Gagal menghitung jadwal sholat:', error);
      return null;
    }
  }, [location, now]);

  if (!schedule) {
    return (
      <section className="glass-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
              <Clock3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Jadwal Sholat Offline</h2>
              <p className="text-[11px] text-[#68775e]">
                Pilih kota sekali di Setelan untuk menampilkan waktu sholat &amp; hitung mundur.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#4b8326] text-white text-[11px] font-bold hover:bg-[#38661a] active:scale-95"
          >
            <MapPin className="w-3.5 h-3.5" />
            Atur
          </button>
        </div>
      </section>
    );
  }

  const { next, prayers } = schedule;

  return (
    <section className="glass-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
            <Clock3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#68775e] leading-none">
              Jadwal Sholat · Kemenag RI
            </p>
            <p className="text-xs font-extrabold text-[#1f2e17] truncate mt-1">
              {schedule.cityName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Ubah kota jadwal sholat"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#f4f7ee] border border-[#dce7cb] text-[10px] font-bold text-[#5c6d52] hover:text-[#38661a] hover:border-[#4b8326]/40 active:scale-95 shrink-0"
        >
          <MapPin className="w-3 h-3" />
          Ubah
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#f3f8ea] border border-[#dceac4] px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#4b8326] flex items-center gap-1">
            <Sunrise className="w-3 h-3" />
            {next.isTomorrow ? 'Berikutnya · Besok' : 'Berikutnya'}
          </p>
          <p className="text-sm font-extrabold text-[#1f2e17] mt-0.5 leading-snug">
            {next.name} dalam{' '}
            <span className="num-tabular text-[#38661a]">{next.countdownText}</span>
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="num-tabular text-lg font-extrabold text-[#1f2e17] leading-none">
            {next.timeText}
          </p>
          <p className="text-[10px] font-semibold text-[#68775e] mt-1">Waktu setempat</p>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1">
        {prayers.map((prayer) => {
          const isNext = prayer.key === next.key && !next.isTomorrow;
          return (
            <div
              key={prayer.key}
              className={`rounded-xl px-1 py-1.5 text-center border transition-colors ${
                isNext
                  ? 'bg-[#4b8326] border-[#4b8326] text-white shadow-2xs'
                  : 'bg-[#f8faf5] border-[#e4ecd6]'
              }`}
            >
              <p
                className={`text-[9px] font-bold leading-none ${
                  isNext ? 'text-white/85' : 'text-[#68775e]'
                }`}
              >
                {prayer.name}
              </p>
              <p
                className={`num-tabular text-[11px] font-extrabold mt-1 leading-none ${
                  isNext ? 'text-white' : 'text-[#1f2e17]'
                }`}
              >
                {prayer.timeText}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
