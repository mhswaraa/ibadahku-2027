import Dexie from 'dexie';

export const db = new Dexie('IbadahKuDB');

db.version(1).stores({
  worshipItems: '++id, name, category, isDefault, targetPerWeek, active, order',
  dailyLogs: '&id, date, month, itemId, status, reason, note',
  readingLogs: '++id, date, month, pages, lastPosition, note, createdAt',
  goodDeeds: '++id, date, month, type, amount, note, createdAt',
  prayers: '++id, title, category, status, createdAt, answeredAt, note',
  studyNotes: '++id, date, title, speaker, summary, actionItem, createdAt',
  reflections: '&date, month, mood, gratitude, improvement, updatedAt',
  settings: 'key',
});

// Versi 2: checklist Ramadhan 1448 H & riwayat hutang/qadha puasa
db.version(2).stores({
  worshipItems: '++id, name, category, isDefault, targetPerWeek, active, order',
  dailyLogs: '&id, date, month, itemId, status, reason, note',
  readingLogs: '++id, date, month, pages, lastPosition, note, createdAt',
  goodDeeds: '++id, date, month, type, amount, note, createdAt',
  prayers: '++id, title, category, status, createdAt, answeredAt, note',
  studyNotes: '++id, date, title, speaker, summary, actionItem, createdAt',
  reflections: '&date, month, mood, gratitude, improvement, updatedAt',
  settings: 'key',
  ramadanLogs: '&id, date, month, item',
  qadhaLogs: '++id, date, type, createdAt',
});

// Konstanta status & opsi standar yang dipakai lintas halaman
export const WORSHIP_STATUS = {
  ON_TIME: 'on_time', // Tepat Waktu / Berjamaah
  LATE: 'late',       // Terlambat / Sendiri
  MISSED: 'missed',   // Terlewat
  UDZUR: 'udzur',     // Halangan / Libur
};

export const MISSED_REASONS = [
  'ketiduran',
  'lembur',
  'sakit',
  'perjalanan',
  'lupa',
  'macet',
  'lainnya',
];

export const PRAYER_CATEGORIES = [
  'Keluarga',
  'Karier & Rezeki',
  'Kesehatan',
  'Ilmu & Akhirat',
  'Pribadi',
  'Lainnya',
];

export const DEFAULT_WORSHIP_ITEMS = [
  // Ibadah Wajib (5 Waktu)
  { name: 'Subuh', category: 'wajib', isDefault: 1, targetPerWeek: 7, active: 1, order: 1 },
  { name: 'Dzuhur', category: 'wajib', isDefault: 1, targetPerWeek: 7, active: 1, order: 2 },
  { name: 'Ashar', category: 'wajib', isDefault: 1, targetPerWeek: 7, active: 1, order: 3 },
  { name: 'Maghrib', category: 'wajib', isDefault: 1, targetPerWeek: 7, active: 1, order: 4 },
  { name: 'Isya', category: 'wajib', isDefault: 1, targetPerWeek: 7, active: 1, order: 5 },

  // Ibadah Sunnah / Rutin
  { name: 'Dhuha', category: 'sunnah', isDefault: 1, targetPerWeek: 7, active: 1, order: 6 },
  { name: 'Tahajud', category: 'sunnah', isDefault: 1, targetPerWeek: 3, active: 1, order: 7 },
  { name: 'Rawatib', category: 'sunnah', isDefault: 1, targetPerWeek: 7, active: 1, order: 8 },
  { name: 'Dzikir Pagi', category: 'sunnah', isDefault: 1, targetPerWeek: 7, active: 1, order: 9 },
  { name: 'Dzikir Petang', category: 'sunnah', isDefault: 1, targetPerWeek: 7, active: 1, order: 10 },
  { name: 'Puasa Senin-Kamis', category: 'sunnah', isDefault: 1, targetPerWeek: 2, active: 1, order: 11 },
];

export const DEFAULT_SETTINGS = [
  { key: 'pin', value: '' },
  { key: 'dailyReadingTarget', value: 4 }, // Default 4 halaman/hari (~1 juz per 5 hari)
  { key: 'lastBackupAt', value: null },
  { key: 'theme', value: 'light' },
  { key: 'profileName', value: '' },
  { key: 'prayerLocation', value: null },
  { key: 'ramadanMode', value: false },
  { key: 'onboardingDone', value: false },
  {
    key: 'lastReadingPosition',
    value: {
      juz: 1,
      surah: 'Al-Fatihah',
      ayat: 1,
      page: 1,
    },
  },
];

// Seed otomatis saat database pertama kali dibuat di browser
db.on('populate', (tx) => {
  tx.table('worshipItems').bulkAdd(DEFAULT_WORSHIP_ITEMS);
  tx.table('settings').bulkPut(DEFAULT_SETTINGS);
});

// Helper baca/tulis settings
export async function getSetting(key, fallback = null) {
  const row = await db.settings.get(key);
  return row !== undefined ? row.value : fallback;
}

export async function setSetting(key, value) {
  await db.settings.put({ key, value });
  return value;
}

/**
 * Export SELURUH tabel Dexie menjadi objek JSON untuk backup penuh.
 */
export async function exportDatabaseToJson() {
  const payload = {
    app: 'IbadahKu 2027',
    schemaVersion: db.verno,
    exportedAt: new Date().toISOString(),
    tables: {},
  };

  await db.transaction('r', db.tables, async () => {
    for (const table of db.tables) {
      payload.tables[table.name] = await table.toArray();
    }
  });

  await setSetting('lastBackupAt', payload.exportedAt);
  return payload;
}

/**
 * Validasi & pulihkan SELURUH tabel dari file backup JSON dalam 1 transaksi atomik.
 */
export async function importDatabaseFromJson(parsedData) {
  if (!parsedData || typeof parsedData !== 'object' || !parsedData.tables) {
    throw new Error('Format file backup tidak valid. Pastikan file berasal dari IbadahKu 2027.');
  }

  const validTableNames = new Set(db.tables.map((t) => t.name));
  const incomingTables = Object.keys(parsedData.tables).filter((name) =>
    validTableNames.has(name)
  );

  if (incomingTables.length === 0) {
    throw new Error('Tidak ada tabel yang dikenali di dalam file backup.');
  }

  // Validasi struktur array sebelum menghapus data lama
  for (const tableName of incomingTables) {
    if (!Array.isArray(parsedData.tables[tableName])) {
      throw new Error(`Data tabel "${tableName}" rusak (bukan format array).`);
    }
  }

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
      const rows = parsedData.tables[table.name];
      if (Array.isArray(rows) && rows.length > 0) {
        await table.bulkPut(rows);
      }
    }
  });

  // Pastikan settings minimum tetap tersedia
  const target = await db.settings.get('dailyReadingTarget');
  if (!target) {
    await db.settings.put({ key: 'dailyReadingTarget', value: 4 });
  }

  // Backup lama (sebelum fitur onboarding) tidak memiliki flag onboardingDone.
  // Jika backup sudah berisi data, jangan tampilkan onboarding lagi.
  const onboardingRow = await db.settings.get('onboardingDone');
  if (!onboardingRow) {
    const dataCounts = await Promise.all([
      db.dailyLogs.count(),
      db.readingLogs.count(),
      db.goodDeeds.count(),
      db.prayers.count(),
      db.studyNotes.count(),
      db.reflections.count(),
    ]);
    await db.settings.put({
      key: 'onboardingDone',
      value: dataCounts.some((count) => count > 0),
    });
  }

  return {
    restoredTables: incomingTables.length,
    exportedAt: parsedData.exportedAt || null,
  };
}

/**
 * Reset seluruh data ke kondisi awal (mempertahankan master ibadah default).
 */
export async function resetDatabaseToDefault() {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
    await db.worshipItems.bulkAdd(DEFAULT_WORSHIP_ITEMS);
    await db.settings.bulkPut(DEFAULT_SETTINGS);
  });
}