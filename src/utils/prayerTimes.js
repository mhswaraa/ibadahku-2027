// Perhitungan jadwal sholat 100% offline menggunakan library astronomi adhan.
// Parameter Kemenag RI: Fajr 20°, Isya 18°, Maghrib 1° di bawah ufuk,
// ihtiyat +2 menit (Dzuhur +3, terbit -4), pembulatan ke atas.
import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Rounding,
} from 'adhan';

export const PRAYER_ORDER = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_LABELS = {
  fajr: 'Subuh',
  dhuhr: 'Dzuhur',
  asr: 'Ashar',
  maghrib: 'Maghrib',
  isha: 'Isya',
};

/**
 * Parameter metode Kemenag RI (mengikuti spesifikasi adhan untuk Indonesia).
 */
export function getKemenagParams() {
  const params = CalculationMethod.Other();
  params.fajrAngle = 20;
  params.ishaAngle = 18;
  params.maghribAngle = 1;
  params.madhab = Madhab.Shafi;
  params.rounding = Rounding.Up;
  params.methodAdjustments = {
    ...params.methodAdjustments,
    fajr: 2,
    sunrise: -4,
    dhuhr: 3,
    asr: 2,
    maghrib: 2,
    isha: 2,
  };
  return params;
}

function getZonedParts(date, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || undefined,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

function toCalcDate(parts) {
  // adhan membaca komponen tanggal lokal dari objek Date.
  return new Date(parts.year, parts.month - 1, parts.day, 12, 0, 0, 0);
}

function addDaysToParts(parts, delta) {
  const d = new Date(parts.year, parts.month - 1, parts.day + delta, 12, 0, 0, 0);
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
  };
}

const timeFormatterCache = new Map();

function formatClock(date, timeZone) {
  const key = timeZone || 'local';
  if (!timeFormatterCache.has(key)) {
    timeFormatterCache.set(
      key,
      new Intl.DateTimeFormat('en-GB', {
        timeZone: timeZone || undefined,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
    );
  }
  return timeFormatterCache.get(key).format(date);
}

export function formatCountdown(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return 'kurang dari 1 menit';
  const totalMinutes = Math.floor(ms / 60000);
  if (totalMinutes < 1) return 'kurang dari 1 menit';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes} menit`;
  if (minutes === 0) return `${hours} jam`;
  return `${hours} jam ${minutes} menit`;
}

export function isValidLocation(location) {
  return (
    location &&
    Number.isFinite(Number(location.lat)) &&
    Number.isFinite(Number(location.lng)) &&
    Math.abs(Number(location.lat)) <= 90 &&
    Math.abs(Number(location.lng)) <= 180
  );
}

/**
 * Mengembalikan jadwal 5 waktu untuk "hari ini" di zona waktu lokasi,
 * lengkap dengan waktu sholat berikutnya dan hitung mundurnya.
 */
export function getPrayerSchedule(location, now = new Date()) {
  if (!isValidLocation(location)) return null;

  const tz = location.tz || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const coordinates = new Coordinates(Number(location.lat), Number(location.lng));
  const params = getKemenagParams();

  const todayParts = getZonedParts(now, tz);
  const tomorrowParts = addDaysToParts(todayParts, 1);

  const todayTimes = new PrayerTimes(coordinates, toCalcDate(todayParts), params);
  const tomorrowTimes = new PrayerTimes(coordinates, toCalcDate(tomorrowParts), params);

  const prayers = PRAYER_ORDER.map((key) => {
    const time = todayTimes[key];
    return {
      key,
      name: PRAYER_LABELS[key],
      time,
      timeText: formatClock(time, tz),
    };
  });

  let next = null;
  for (const prayer of prayers) {
    if (prayer.time.getTime() > now.getTime()) {
      next = { ...prayer, isTomorrow: false };
      break;
    }
  }

  if (!next) {
    const fajrTomorrow = tomorrowTimes.fajr;
    next = {
      key: 'fajr',
      name: PRAYER_LABELS.fajr,
      time: fajrTomorrow,
      timeText: formatClock(fajrTomorrow, tz),
      isTomorrow: true,
    };
  }

  const remainingMs = Math.max(0, next.time.getTime() - now.getTime());

  return {
    cityName: location.name || 'Lokasi Saya',
    timeZone: tz,
    prayers,
    next: {
      ...next,
      remainingMs,
      countdownText: formatCountdown(remainingMs),
    },
  };
}
