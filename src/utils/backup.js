import { exportDatabaseToJson } from '../db/database';
import { toISODate } from './format';

/**
 * Membuat file backup JSON lengkap dan mengunduhnya sebagai file lokal.
 * lastBackupAt otomatis diperbarui oleh exportDatabaseToJson().
 */
export async function downloadDatabaseBackup() {
  const payload = await exportDatabaseToJson();
  const jsonStr = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `ibadahku-backup-${toISODate()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return payload;
}

export function getBackupAgeDays(lastBackupAt) {
  if (!lastBackupAt) return null;
  const time = new Date(lastBackupAt).getTime();
  if (Number.isNaN(time)) return null;
  return Math.floor((Date.now() - time) / (24 * 60 * 60 * 1000));
}

export function isBackupDue(lastBackupAt, totalNotes = 0) {
  if (totalNotes <= 10) return false;
  const age = getBackupAgeDays(lastBackupAt);
  return age === null || age > 14;
}
