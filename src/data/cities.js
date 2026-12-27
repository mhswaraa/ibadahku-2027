// Daftar kota Indonesia untuk perhitungan jadwal sholat 100% offline.
// Koordinat cukup akurat untuk perhitungan astronomi adhan (derajat desimal).
export const CITY_LIST = [
  { id: 'banda-aceh', name: 'Banda Aceh', lat: 5.5483, lng: 95.3238, tz: 'Asia/Jakarta', province: 'Aceh' },
  { id: 'medan', name: 'Medan', lat: 3.5952, lng: 98.6722, tz: 'Asia/Jakarta', province: 'Sumatera Utara' },
  { id: 'padang', name: 'Padang', lat: -0.9471, lng: 100.4172, tz: 'Asia/Jakarta', province: 'Sumatera Barat' },
  { id: 'pekanbaru', name: 'Pekanbaru', lat: 0.5071, lng: 101.4478, tz: 'Asia/Jakarta', province: 'Riau' },
  { id: 'batam', name: 'Batam', lat: 1.0456, lng: 104.0305, tz: 'Asia/Jakarta', province: 'Kepulauan Riau' },
  { id: 'tanjung-pinang', name: 'Tanjung Pinang', lat: 0.9186, lng: 104.4667, tz: 'Asia/Jakarta', province: 'Kepulauan Riau' },
  { id: 'jambi', name: 'Jambi', lat: -1.6101, lng: 103.6131, tz: 'Asia/Jakarta', province: 'Jambi' },
  { id: 'bengkulu', name: 'Bengkulu', lat: -3.7928, lng: 102.2608, tz: 'Asia/Jakarta', province: 'Bengkulu' },
  { id: 'palembang', name: 'Palembang', lat: -2.9761, lng: 104.7754, tz: 'Asia/Jakarta', province: 'Sumatera Selatan' },
  { id: 'pangkal-pinang', name: 'Pangkal Pinang', lat: -2.1316, lng: 106.1169, tz: 'Asia/Jakarta', province: 'Bangka Belitung' },
  { id: 'bandar-lampung', name: 'Bandar Lampung', lat: -5.3971, lng: 105.2663, tz: 'Asia/Jakarta', province: 'Lampung' },
  { id: 'serang', name: 'Serang', lat: -6.1104, lng: 106.1503, tz: 'Asia/Jakarta', province: 'Banten' },
  { id: 'tangerang', name: 'Tangerang', lat: -6.1781, lng: 106.6319, tz: 'Asia/Jakarta', province: 'Banten' },
  { id: 'jakarta', name: 'Jakarta', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta', province: 'DKI Jakarta' },
  { id: 'depok', name: 'Depok', lat: -6.4025, lng: 106.7942, tz: 'Asia/Jakarta', province: 'Jawa Barat' },
  { id: 'bekasi', name: 'Bekasi', lat: -6.2383, lng: 106.9756, tz: 'Asia/Jakarta', province: 'Jawa Barat' },
  { id: 'bogor', name: 'Bogor', lat: -6.5971, lng: 106.806, tz: 'Asia/Jakarta', province: 'Jawa Barat' },
  { id: 'bandung', name: 'Bandung', lat: -6.9175, lng: 107.6191, tz: 'Asia/Jakarta', province: 'Jawa Barat' },
  { id: 'tasikmalaya', name: 'Tasikmalaya', lat: -7.3274, lng: 108.2207, tz: 'Asia/Jakarta', province: 'Jawa Barat' },
  { id: 'cirebon', name: 'Cirebon', lat: -6.732, lng: 108.5523, tz: 'Asia/Jakarta', province: 'Jawa Barat' },
  { id: 'semarang', name: 'Semarang', lat: -6.9932, lng: 110.4203, tz: 'Asia/Jakarta', province: 'Jawa Tengah' },
  { id: 'solo', name: 'Surakarta / Solo', lat: -7.5755, lng: 110.8242, tz: 'Asia/Jakarta', province: 'Jawa Tengah' },
  { id: 'yogyakarta', name: 'Yogyakarta', lat: -7.7956, lng: 110.3695, tz: 'Asia/Jakarta', province: 'DI Yogyakarta' },
  { id: 'surabaya', name: 'Surabaya', lat: -7.2575, lng: 112.7521, tz: 'Asia/Jakarta', province: 'Jawa Timur' },
  { id: 'malang', name: 'Malang', lat: -7.9666, lng: 112.6326, tz: 'Asia/Jakarta', province: 'Jawa Timur' },
  { id: 'kediri', name: 'Kediri', lat: -7.848, lng: 112.0178, tz: 'Asia/Jakarta', province: 'Jawa Timur' },
  { id: 'pontianak', name: 'Pontianak', lat: -0.0263, lng: 109.3425, tz: 'Asia/Jakarta', province: 'Kalimantan Barat' },
  { id: 'palangkaraya', name: 'Palangka Raya', lat: -2.2081, lng: 113.9167, tz: 'Asia/Jakarta', province: 'Kalimantan Tengah' },
  { id: 'banjarmasin', name: 'Banjarmasin', lat: -3.3186, lng: 114.5944, tz: 'Asia/Makassar', province: 'Kalimantan Selatan' },
  { id: 'balikpapan', name: 'Balikpapan', lat: -1.2379, lng: 116.8529, tz: 'Asia/Makassar', province: 'Kalimantan Timur' },
  { id: 'samarinda', name: 'Samarinda', lat: -0.5022, lng: 117.1536, tz: 'Asia/Makassar', province: 'Kalimantan Timur' },
  { id: 'tanjung-selor', name: 'Tanjung Selor', lat: 2.8375, lng: 117.3667, tz: 'Asia/Makassar', province: 'Kalimantan Utara' },
  { id: 'denpasar', name: 'Denpasar', lat: -8.6705, lng: 115.2126, tz: 'Asia/Makassar', province: 'Bali' },
  { id: 'mataram', name: 'Mataram', lat: -8.5833, lng: 116.1167, tz: 'Asia/Makassar', province: 'Nusa Tenggara Barat' },
  { id: 'kupang', name: 'Kupang', lat: -10.1772, lng: 123.607, tz: 'Asia/Makassar', province: 'Nusa Tenggara Timur' },
  { id: 'makassar', name: 'Makassar', lat: -5.1477, lng: 119.4327, tz: 'Asia/Makassar', province: 'Sulawesi Selatan' },
  { id: 'mamuju', name: 'Mamuju', lat: -2.6743, lng: 118.8885, tz: 'Asia/Makassar', province: 'Sulawesi Barat' },
  { id: 'palu', name: 'Palu', lat: -0.9003, lng: 119.8772, tz: 'Asia/Makassar', province: 'Sulawesi Tengah' },
  { id: 'kendari', name: 'Kendari', lat: -3.9985, lng: 122.5127, tz: 'Asia/Makassar', province: 'Sulawesi Tenggara' },
  { id: 'gorontalo', name: 'Gorontalo', lat: 0.5435, lng: 123.0568, tz: 'Asia/Makassar', province: 'Gorontalo' },
  { id: 'manado', name: 'Manado', lat: 1.4748, lng: 124.8421, tz: 'Asia/Makassar', province: 'Sulawesi Utara' },
  { id: 'ternate', name: 'Ternate', lat: 0.7906, lng: 127.3841, tz: 'Asia/Jayapura', province: 'Maluku Utara' },
  { id: 'sofifi', name: 'Sofifi', lat: 0.737, lng: 127.5588, tz: 'Asia/Jayapura', province: 'Maluku Utara' },
  { id: 'ambon', name: 'Ambon', lat: -3.6954, lng: 128.1814, tz: 'Asia/Jayapura', province: 'Maluku' },
  { id: 'sorong', name: 'Sorong', lat: -0.8762, lng: 131.261, tz: 'Asia/Jayapura', province: 'Papua Barat Daya' },
  { id: 'manokwari', name: 'Manokwari', lat: -0.8615, lng: 134.062, tz: 'Asia/Jayapura', province: 'Papua Barat' },
  { id: 'jayapura', name: 'Jayapura', lat: -2.5916, lng: 140.669, tz: 'Asia/Jayapura', province: 'Papua' },
  { id: 'nabire', name: 'Nabire', lat: -3.3682, lng: 135.4964, tz: 'Asia/Jayapura', province: 'Papua Tengah' },
  { id: 'timika', name: 'Timika', lat: -4.5461, lng: 136.8886, tz: 'Asia/Jayapura', province: 'Papua Tengah' },
  { id: 'wamena', name: 'Wamena', lat: -4.0952, lng: 138.9442, tz: 'Asia/Jayapura', province: 'Papua Pegunungan' },
  { id: 'merauke', name: 'Merauke', lat: -8.4932, lng: 140.4018, tz: 'Asia/Jayapura', province: 'Papua Selatan' },
];

export const DEFAULT_CITY_ID = 'jakarta';

export function findCityById(id) {
  return CITY_LIST.find((city) => city.id === id) || null;
}

export function getTimezoneLabel(tz) {
  if (tz === 'Asia/Jakarta') return 'WIB';
  if (tz === 'Asia/Makassar') return 'WITA';
  if (tz === 'Asia/Jayapura') return 'WIT';
  return tz || 'Waktu lokal';
}

export function createCustomLocation(lat, lng) {
  return {
    id: 'custom',
    name: 'Lokasi Saya',
    lat: Number(lat),
    lng: Number(lng),
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta',
  };
}
