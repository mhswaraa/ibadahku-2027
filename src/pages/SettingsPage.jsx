import { useState, useRef, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  Pencil,
  Trash2,
  BookOpen,
  Lock,
  ShieldCheck,
  Download,
  Upload,
  FileSpreadsheet,
  RotateCcw,
  AlertTriangle,
  X,
  Check,
  Clock,
  User,
  MapPin,
  LocateFixed,
  MoonStar,
  Moon,
  CalendarDays,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import {
  db,
  setSetting,
  importDatabaseFromJson,
  resetDatabaseToDefault,
} from '../db/database';
import { formatRelativeBackup } from '../utils/format';
import { exportAllDataToExcel } from '../utils/exportExcel';
import {
  downloadDatabaseBackup,
  getBackupAgeDays,
  isBackupDue,
} from '../utils/backup';
import {
  CITY_LIST,
  DEFAULT_CITY_ID,
  createCustomLocation,
  findCityById,
  getTimezoneLabel,
} from '../data/cities';
import {
  RAMADAN_1448,
  summarizeQadha,
} from '../utils/ramadan';
import { applyPwaUpdate, promptInstall, usePwa } from '../utils/pwa';
import PinLock from '../components/PinLock';
import QadhaTrackerModal from '../components/QadhaTrackerModal';

const READING_TARGET_PRESETS = [2, 4, 10, 20];

export default function SettingsPage({ onLockNow, showToast, theme, onToggleTheme }) {
  const fileInputRef = useRef(null);

  // State CRUD Ibadah Kustom
  const [showItemSheet, setShowItemSheet] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemName, setItemName] = useState('');
  const [itemTargetWeek, setItemTargetWeek] = useState('7');

  // State Target Tilawah
  const [customTargetInput, setCustomTargetInput] = useState('');

  // State Profil
  const [nameInput, setNameInput] = useState('');

  // State Lokasi Sholat (GPS)
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  // State Alur PIN: null | 'setup' | 'verify_disable' | 'verify_change'
  const [pinFlow, setPinFlow] = useState(null);

  // State Modal Import, Reset, & Qadha
  const [pendingImport, setPendingImport] = useState(null); // { filename, data }
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [showQadha, setShowQadha] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);

  // Query IndexedDB
  const worshipItems = useLiveQuery(() => db.worshipItems.orderBy('order').toArray(), []);
  const pinRow = useLiveQuery(() => db.settings.get('pin'), []);
  const targetRow = useLiveQuery(() => db.settings.get('dailyReadingTarget'), []);
  const backupRow = useLiveQuery(() => db.settings.get('lastBackupAt'), []);
  const profileRow = useLiveQuery(() => db.settings.get('profileName'), []);
  const locationRow = useLiveQuery(() => db.settings.get('prayerLocation'), []);
  const ramadanRow = useLiveQuery(() => db.settings.get('ramadanMode'), []);
  const qadhaLogs = useLiveQuery(() => db.qadhaLogs.toArray(), []);
  const totalNotes = useLiveQuery(async () => {
    const counts = await Promise.all([
      db.dailyLogs.count(),
      db.readingLogs.count(),
      db.goodDeeds.count(),
      db.prayers.count(),
      db.studyNotes.count(),
      db.reflections.count(),
      db.ramadanLogs.count(),
      db.qadhaLogs.count(),
    ]);
    return counts.reduce((sum, n) => sum + n, 0);
  }, [], 0);

  const allItems = worshipItems || [];
  const sunnahItems = allItems.filter((i) => i.category !== 'wajib');
  const storedPin = pinRow?.value ? String(pinRow.value) : '';
  const hasPin = storedPin.length === 4;
  const dailyTarget = Number(targetRow?.value) || 4;
  const lastBackupAt = backupRow?.value || null;

  const profileName = typeof profileRow?.value === 'string' ? profileRow.value : '';
  const prayerLocation = locationRow?.value || null;
  const ramadanMode = ramadanRow?.value === true;
  const isDark = theme === 'dark';
  const pwa = usePwa();

  const qadhaSummary = useMemo(() => summarizeQadha(qadhaLogs || []), [qadhaLogs]);
  const backupDue = isBackupDue(lastBackupAt, Number(totalNotes) || 0);
  const isIOS = useMemo(
    () => typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent),
    []
  );

  // Sinkronkan input nama saat data dari IndexedDB selesai dimuat / berubah
  useEffect(() => {
    setNameInput(profileName);
  }, [profileName]);

  /* ---------------------------------------------------------
   * HANDLER PROFIL
   * --------------------------------------------------------- */
  const handleSaveName = async (e) => {
    e.preventDefault();
    const cleanName = nameInput.trim().slice(0, 30);
    if (!cleanName) {
      showToast('Nama panggilan tidak boleh kosong', 'error');
      return;
    }
    await setSetting('profileName', cleanName);
    setNameInput(cleanName);
    showToast('Nama panggilan diperbarui');
  };

  /* ---------------------------------------------------------
   * HANDLER JADWAL SHOLAT OFFLINE
   * --------------------------------------------------------- */
  const handleSelectCity = async (e) => {
    const cityId = e.target.value;
    if (cityId === 'custom') return;
    const city = findCityById(cityId);
    if (!city) return;
    await setSetting('prayerLocation', city);
    setLocationError('');
    showToast(`Jadwal sholat: ${city.name} (${getTimezoneLabel(city.tz)})`);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setLocationError('Browser ini belum mendukung akses lokasi. Silakan pilih kota.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const loc = createCustomLocation(
            position.coords.latitude,
            position.coords.longitude
          );
          await setSetting('prayerLocation', loc);
          showToast('Lokasi sholat (GPS) disimpan');
        } catch (err) {
          setLocationError(err.message || 'Gagal menyimpan lokasi');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setLocationError('Izin lokasi tidak tersedia. Pilih kota secara manual.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  };

  /* ---------------------------------------------------------
   * HANDLER MODE RAMADHAN
   * --------------------------------------------------------- */
  const handleToggleRamadan = async () => {
    const next = !ramadanMode;
    await setSetting('ramadanMode', next);
    showToast(next ? 'Mode Ramadhan 1448 H aktif' : 'Mode Ramadhan disembunyikan');
  };

  /* ---------------------------------------------------------
   * HANDLER PWA (PASANG & PEMBARUAN)
   * --------------------------------------------------------- */
  const handleInstallApp = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      showToast('IbadahKu sedang dipasang ke perangkat');
    } else if (outcome === 'dismissed') {
      showToast('Pemasangan aplikasi dibatalkan');
    } else {
      showToast('Gunakan menu browser untuk memasang aplikasi');
    }
  };

  const handleUpdateApp = async () => {
    try {
      await applyPwaUpdate();
    } catch {
      window.location.reload();
    }
  };

  /* ---------------------------------------------------------
   * HANDLER IBADAH KUSTOM
   * --------------------------------------------------------- */
  const openAddItem = () => {
    setEditingItem(null);
    setItemName('');
    setItemTargetWeek('7');
    setShowItemSheet(true);
  };

  const openEditItem = (item) => {
    setEditingItem(item);
    setItemName(item.name || '');
    setItemTargetWeek(String(item.targetPerWeek || 7));
    setShowItemSheet(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!itemName.trim()) {
      showToast('Nama ibadah wajib diisi', 'error');
      return;
    }
    const target = Math.min(7, Math.max(1, Number(itemTargetWeek) || 7));

    if (editingItem) {
      await db.worshipItems.update(editingItem.id, {
        name: itemName.trim(),
        targetPerWeek: target,
      });
      showToast('Ibadah diperbarui');
    } else {
      const maxOrder = allItems.reduce((m, i) => Math.max(m, i.order || 0), 0);
      await db.worshipItems.add({
        name: itemName.trim(),
        category: 'sunnah',
        isDefault: 0,
        targetPerWeek: target,
        active: 1,
        order: maxOrder + 1,
      });
      showToast('Ibadah sunnah baru ditambahkan');
    }
    setShowItemSheet(false);
  };

  const handleToggleItemActive = async (item) => {
    const nextActive = item.active === 1 ? 0 : 1;
    await db.worshipItems.update(item.id, { active: nextActive });
    showToast(nextActive === 1 ? `${item.name} diaktifkan` : `${item.name} dinonaktifkan`);
  };

  const handleDeleteCustomItem = async (item) => {
    if (item.isDefault === 1) return;
    await db.worshipItems.delete(item.id);
    showToast(`${item.name} dihapus`);
  };

  /* ---------------------------------------------------------
   * HANDLER TARGET TILAWAH HARIAN
   * --------------------------------------------------------- */
  const handleSelectReadingTarget = async (pages) => {
    const safePages = Math.min(200, Math.max(1, Number(pages) || 4));
    await setSetting('dailyReadingTarget', safePages);
    setCustomTargetInput('');
    showToast(`Target tilawah: ${safePages} halaman/hari`);
  };

  /* ---------------------------------------------------------
   * HANDLER KEAMANAN PIN
   * --------------------------------------------------------- */
  const handlePinSuccess = async (code) => {
    if (pinFlow === 'setup') {
      await setSetting('pin', code);
      setPinFlow(null);
      showToast('PIN 4 digit berhasil diaktifkan');
    } else if (pinFlow === 'verify_disable') {
      await setSetting('pin', '');
      setPinFlow(null);
      showToast('Kunci PIN dinonaktifkan');
    } else if (pinFlow === 'verify_change') {
      setPinFlow('setup');
    }
  };

  /* ---------------------------------------------------------
   * HANDLER BACKUP JSON, IMPORT JSON, & EXPORT EXCEL
   * --------------------------------------------------------- */
  const handleExportJson = async () => {
    if (isBackingUp) return;
    setIsBackingUp(true);
    try {
      await downloadDatabaseBackup();
      showToast('Backup JSON berhasil diunduh');
    } catch (err) {
      showToast(err.message || 'Gagal mengekspor backup JSON', 'error');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !parsed.tables) {
          throw new Error('File bukan format backup IbadahKu 2027 yang valid.');
        }
        setPendingImport({ filename: file.name, data: parsed });
      } catch (err) {
        showToast(err.message || 'Gagal membaca file JSON', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    try {
      const res = await importDatabaseFromJson(pendingImport.data);
      setPendingImport(null);
      showToast(`Restore berhasil (${res.restoredTables} tabel dipulihkan)`);
    } catch (err) {
      setPendingImport(null);
      showToast(err.message || 'Gagal memulihkan data', 'error');
    }
  };

  const handleExportExcel = async () => {
    try {
      setIsExportingExcel(true);
      const res = await exportAllDataToExcel();
      showToast(`Excel diunduh: ${res.filename}`);
    } catch (err) {
      showToast(err.message || 'Gagal membuat file Excel', 'error');
    } finally {
      setIsExportingExcel(false);
    }
  };

  /* ---------------------------------------------------------
   * HANDLER RESET DATA AMAN
   * --------------------------------------------------------- */
  const handleConfirmReset = async () => {
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') {
      showToast('Ketik RESET untuk konfirmasi', 'error');
      return;
    }
    await resetDatabaseToDefault();
    setShowResetModal(false);
    setResetConfirmText('');
    showToast('Seluruh data berhasil direset ke awal');
  };

  const selectedCityId =
    prayerLocation?.id === 'custom' ? 'custom' : prayerLocation?.id || DEFAULT_CITY_ID;

  return (
    <div className="space-y-4">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4b8326]">
          Preferensi & Data Lokal
        </p>
        <h1 className="text-xl font-extrabold text-[#1f2e17]">Setelan & Backup</h1>
      </header>

      {/* =======================================================
          1. PROFIL & TAMPILAN
         ======================================================= */}
      <section className="glass-card p-4 space-y-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#1f2e17]">Profil & Tampilan</h2>
            <p className="text-[11px] text-[#68775e]">
              Sapaan personal & suasana malam yang lembut
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="flex items-center gap-2">
          <input
            type="text"
            value={nameInput}
            maxLength={30}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Nama panggilan (misal: Ahmad)"
            aria-label="Nama panggilan"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-full bg-[#f8faf5] border border-[#dce7cb] text-xs font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-95 shrink-0"
          >
            Simpan
          </button>
        </form>
        <p className="text-[10px] text-[#7b8b70] -mt-1.5 leading-relaxed">
          Muncul di sapaan Beranda: “Assalamu&apos;alaikum, {profileName || 'Sahabat'}”.
        </p>

        <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#f8faf5] border border-[#e4ecd6]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              {isDark ? <MoonStar className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1f2e17]">Mode Malam Lembut</p>
              <p className="text-[10px] text-[#68775e]">
                Soft Dark Olive — nyaman di mata untuk muhasabah malam
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-label="Mode malam lembut"
            onClick={onToggleTheme}
            className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
              isDark ? 'bg-[#4b8326]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                isDark ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* =======================================================
          2. JADWAL SHOLAT OFFLINE
         ======================================================= */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#1f2e17]">Jadwal Sholat Offline</h2>
            <p className="text-[11px] text-[#68775e]">
              Metode Kemenag RI · dihitung di perangkat, tanpa internet
            </p>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#4c5d43] mb-1.5">
            Kota / Kabupaten
          </label>
          <select
            value={selectedCityId}
            onChange={handleSelectCity}
            className="w-full px-4 py-3 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm font-semibold focus:outline-none focus:bg-white focus:border-[#4b8326]"
          >
            {prayerLocation?.id === 'custom' && (
              <option value="custom">Lokasi Saat Ini (GPS)</option>
            )}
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
          <LocateFixed className="w-3.5 h-3.5" />
          {locating ? 'Mencari lokasi...' : 'Gunakan Lokasi Saat Ini (GPS)'}
        </button>
        {locationError && (
          <p className="text-[11px] font-semibold text-amber-700 leading-snug">
            {locationError}
          </p>
        )}

        {prayerLocation ? (
          <div className="rounded-2xl bg-[#f3f8ea] border border-[#dceac4] p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#1f2e17] truncate">
                {prayerLocation.name}
              </p>
              <p className="num-tabular text-[10px] text-[#68775e] mt-0.5">
                {Number(prayerLocation.lat).toFixed(2)}°, {Number(prayerLocation.lng).toFixed(2)}° ·{' '}
                {getTimezoneLabel(prayerLocation.tz)}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#4b8326] text-white text-[10px] font-bold shrink-0">
              Aktif
            </span>
          </div>
        ) : (
          <p className="text-[11px] text-[#68775e] leading-relaxed">
            Pilih kota untuk mengaktifkan kartu jadwal sholat &amp; hitung mundur waktu
            sholat berikutnya di Beranda.
          </p>
        )}
      </section>

      {/* =======================================================
          3. MODE RAMADHAN 1448 H & QADHA PUASA
         ======================================================= */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
              <MoonStar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Mode Ramadhan 1448 H</h2>
              <p className="text-[11px] text-[#68775e]">
                {RAMADAN_1448.label} · 30 hari
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={ramadanMode}
            aria-label="Mode Ramadhan"
            onClick={handleToggleRamadan}
            className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
              ramadanMode ? 'bg-[#4b8326]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                ramadanMode ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="rounded-2xl bg-[#f3f8ea] border border-[#dceac4] p-3.5 space-y-1">
          <p className="text-[11px] font-semibold text-[#4c5d43] leading-relaxed">
            Saat aktif, Beranda menampilkan kartu Ramadhan: checklist Puasa Wajib, Tarawih,
            Witir, Qiyamul Lail (10 malam terakhir), Zakat Fitrah, serta target khatam 1
            juz/hari.
          </p>
          <p className="text-[10px] text-[#7b8b70] leading-relaxed">
            {RAMADAN_1448.note}. Tanggal resmi menunggu sidang isbat.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowQadha(true)}
          className="w-full flex items-center justify-between gap-2 p-3 rounded-2xl bg-amber-50 border border-amber-200 hover:bg-amber-100 active:scale-[0.99] transition-all text-left"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-extrabold text-[#1f2e17]">
                Hutang &amp; Qadha Puasa
              </span>
              <span className="num-tabular block text-[11px] text-[#68775e] truncate">
                {qadhaSummary.remaining > 0
                  ? `Sisa ${qadhaSummary.remaining} hari · ${qadhaSummary.paid} hari sudah diqadha`
                  : qadhaSummary.debt > 0
                    ? 'Alhamdulillah, semua hutang sudah diqadha'
                    : 'Belum ada catatan hutang/qadha'}
              </span>
            </span>
          </span>
          <span className="text-[11px] font-bold text-[#38661a] shrink-0">Kelola ›</span>
        </button>
      </section>

      {/* =======================================================
          4. TARGET TILAWAH HARIAN
         ======================================================= */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Target Tilawah</h2>
              <p className="num-tabular text-[11px] text-[#68775e]">
                Saat ini: {dailyTarget} hal/hari (~{Math.ceil(604 / dailyTarget)} hari khatam)
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {READING_TARGET_PRESETS.map((pages) => {
            const active = dailyTarget === pages;
            return (
              <button
                key={pages}
                type="button"
                onClick={() => handleSelectReadingTarget(pages)}
                className={`num-tabular py-2.5 rounded-2xl text-xs font-extrabold border transition-all active:scale-95 ${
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (customTargetInput) handleSelectReadingTarget(customTargetInput);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="number"
            min="1"
            max="200"
            value={customTargetInput}
            onChange={(e) => setCustomTargetInput(e.target.value)}
            placeholder="Target kustom (misal: 8)"
            className="num-tabular flex-1 px-3.5 py-2 rounded-full bg-[#f8faf5] border border-[#dce7cb] text-xs focus:outline-none focus:bg-white focus:border-[#4b8326]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-[#ebf3dc] text-[#38661a] text-xs font-bold hover:bg-[#dcecc3] active:scale-95"
          >
            Simpan
          </button>
        </form>
      </section>

      {/* =======================================================
          5. KELOLA IBADAH SUNNAH / KUSTOM
         ======================================================= */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-[#1f2e17]">
              Daftar Ibadah Sunnah
            </h2>
            <p className="text-[11px] text-[#68775e]">
              Aktifkan, edit, atau tambah ibadah rutin
            </p>
          </div>
          <button
            type="button"
            onClick={openAddItem}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah
          </button>
        </div>

        <div className="space-y-2">
          {sunnahItems.map((item) => {
            const isActive = item.active === 1;
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2 p-3 rounded-2xl border transition-colors ${
                  isActive
                    ? 'bg-[#f8faf5] border-[#dce7cb]'
                    : 'bg-slate-50 border-slate-200 opacity-65'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#1f2e17] truncate">{item.name}</p>
                  <p className="num-tabular text-[10px] text-[#68775e]">
                    Target {item.targetPerWeek}x / minggu
                    {item.isDefault === 0 ? ' · Kustom' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditItem(item)}
                    className="p-1.5 rounded-xl text-[#68775e] hover:bg-[#eef3e4]"
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  {item.isDefault === 0 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomItem(item)}
                      className="p-1.5 rounded-xl text-[#68775e] hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Toggle Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    aria-label={`Aktifkan ${item.name}`}
                    onClick={() => handleToggleItemActive(item)}
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors ${
                      isActive ? 'bg-[#4b8326]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        isActive ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =======================================================
          6. KEAMANAN PIN 4 DIGIT
         ======================================================= */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#1f2e17]">Kunci PIN Lokal</h2>
              <p className="text-[11px] text-[#68775e]">
                {hasPin ? 'Aktif (4 digit)' : 'Belum diaktifkan'}
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
              hasPin
                ? 'bg-[#ebf3dc] text-[#38661a]'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            {hasPin ? 'Aktif' : 'Nonaktif'}
          </span>
        </div>

        {!hasPin ? (
          <button
            type="button"
            onClick={() => setPinFlow('setup')}
            className="w-full py-2.5 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-[0.98]"
          >
            Aktifkan PIN 4 Digit
          </button>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onLockNow}
              className="flex items-center justify-center gap-1 py-2.5 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a]"
            >
              <Lock className="w-3.5 h-3.5" />
              Kunci
            </button>
            <button
              type="button"
              onClick={() => setPinFlow('verify_change')}
              className="py-2.5 rounded-full bg-[#eef3e4] text-[#38661a] text-xs font-bold hover:bg-[#dcecc3]"
            >
              Ubah PIN
            </button>
            <button
              type="button"
              onClick={() => setPinFlow('verify_disable')}
              className="py-2.5 rounded-full bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100"
            >
              Matikan
            </button>
          </div>
        )}
      </section>

      {/* =======================================================
          7. BACKUP, RESTORE, & EXPORT EXCEL
         ======================================================= */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-[#1f2e17]">
              Backup & Export Data
            </h2>
            <p className="text-[11px] text-[#68775e] flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3 text-[#4b8326]" />
              Terakhir backup:{' '}
              <span className="font-bold text-[#1f2e17]">
                {formatRelativeBackup(lastBackupAt)}
              </span>
            </p>
          </div>
        </div>

        {backupDue && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-700 leading-relaxed">
              {lastBackupAt
                ? `Sudah ${getBackupAgeDays(lastBackupAt)} hari sejak backup terakhir.`
                : 'Kamu belum pernah membuat backup.'}{' '}
              Ada {Number(totalNotes) || 0} catatan yang hanya tersimpan di perangkat ini — yuk
              backup sekarang.
            </p>
          </div>
        )}

        {/* Export & Import JSON */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={isBackingUp}
            className="flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-95 disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {isBackingUp ? 'Menyiapkan...' : 'Backup JSON'}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-[#eef3e4] text-[#38661a] border border-[#dce7cb] text-xs font-bold hover:bg-[#dcecc3] active:scale-95"
          >
            <Upload className="w-4 h-4" />
            Restore JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFilePicked}
            className="hidden"
          />
        </div>

        {/* Export Excel Multi-Sheet (.xlsx) */}
        <button
          type="button"
          disabled={isExportingExcel}
          onClick={handleExportExcel}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white border border-[#b7d98b] text-[#2f5b15] text-xs font-extrabold hover:bg-[#f4faeb] active:scale-[0.98] disabled:opacity-60"
        >
          <FileSpreadsheet className="w-4 h-4 text-[#4b8326]" />
          {isExportingExcel ? 'Menyiapkan File Excel...' : 'Export Laporan Excel (.xlsx)'}
        </button>

        <p className="text-[10px] text-[#7b8b70] leading-relaxed">
          File Excel berisi 8 sheet rapi: Ringkasan Bulanan, Log Ibadah Harian, Tilawah,
          Sedekah &amp; Kebaikan, Jurnal Doa &amp; Kajian, Muhasabah Malam, Checklist
          Ramadhan, serta Hutang &amp; Qadha Puasa.
        </p>
      </section>

      {/* =======================================================
          8. PASANG APLIKASI (PWA) & PEMBARUAN
         ======================================================= */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#1f2e17]">Pasang Aplikasi (PWA)</h2>
            <p className="text-[11px] text-[#68775e]">
              Layar penuh seperti aplikasi native — tetap 100% offline
            </p>
          </div>
        </div>

        {pwa.isInstalled ? (
          <div className="rounded-2xl bg-[#f3f8ea] border border-[#c4dfa0] p-3.5 flex items-center gap-2.5 text-xs font-bold text-[#38661a]">
            <Check className="w-4 h-4 shrink-0" />
            IbadahKu sudah terpasang &amp; berjalan sebagai aplikasi.
          </div>
        ) : pwa.canInstall ? (
          <button
            type="button"
            onClick={handleInstallApp}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a] active:scale-[0.98] shadow-sm"
          >
            <Download className="w-4 h-4" />
            Pasang IbadahKu ke Perangkat
          </button>
        ) : (
          <div className="rounded-2xl bg-[#f8faf5] border border-[#e4ecd6] p-3.5 text-[11px] text-[#5c6d52] leading-relaxed">
            {isIOS
              ? 'Di iPhone/iPad (Safari): ketuk tombol Bagikan → “Tambahkan ke Layar Utama”.'
              : 'Buka menu browser (⋮) → pilih “Install app” atau “Tambahkan ke Layar Utama”. Tombol pasang otomatis muncul bila browser mendukung.'}
          </div>
        )}

        {pwa.needRefresh && (
          <button
            type="button"
            onClick={handleUpdateApp}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#ebf3dc] border border-[#b7d98b] text-[#2f5b15] text-xs font-extrabold hover:bg-[#dcecc3] active:scale-[0.98]"
          >
            <RefreshCw className="w-4 h-4" />
            Perbarui ke Versi Terbaru
          </button>
        )}

        <p className="text-[10px] text-[#7b8b70] leading-relaxed">
          Setelah dipasang, IbadahKu bisa dibuka tanpa internet. Pembaruan tidak dipaksakan
          — kamu akan diberi tahu saat versi baru siap dipasang.
        </p>
      </section>

      {/* =======================================================
          9. ZONA RESET DATA
         ======================================================= */}
      <section className="glass-card p-4 border-rose-200/80">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-rose-700">Reset Semua Data</h2>
            <p className="text-[11px] text-[#68775e]">
              Hapus seluruh catatan lokal &amp; kembali ke pengaturan awal
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setResetConfirmText('');
              setShowResetModal(true);
            }}
            className="px-3.5 py-2 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-600 hover:text-white transition-colors shrink-0 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </section>

      <p className="text-center text-[10px] text-[#7b8b70] pb-2">
        IbadahKu 2027 · Offline-First IndexedDB · 100% Data Lokal
      </p>

      {/* =======================================================
          OVERLAY PIN LOCK (SETUP / VERIFY)
         ======================================================= */}
      {pinFlow && (
        <PinLock
          mode={pinFlow === 'setup' ? 'setup' : 'verify'}
          expectedPin={storedPin}
          title={
            pinFlow === 'verify_disable'
              ? 'Matikan Kunci PIN'
              : pinFlow === 'verify_change'
                ? 'Verifikasi PIN Lama'
                : undefined
          }
          onSuccess={handlePinSuccess}
          onCancel={() => setPinFlow(null)}
        />
      )}

      {/* =======================================================
          MODAL PELACAK HUTANG & QADHA PUASA
         ======================================================= */}
      {showQadha && (
        <QadhaTrackerModal
          onClose={() => setShowQadha(false)}
          showToast={showToast}
        />
      )}

      {/* =======================================================
          BOTTOM SHEET: TAMBAH / EDIT IBADAH SUNNAH
         ======================================================= */}
      {showItemSheet && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end justify-center animate-fade-in"
          onClick={() => setShowItemSheet(false)}
        >
          <form
            onSubmit={handleSaveItem}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-7 shadow-2xl animate-slide-up space-y-3.5"
          >
            <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1f2e17]">
                {editingItem ? 'Edit Ibadah Sunnah' : 'Tambah Ibadah Sunnah'}
              </h3>
              <button
                type="button"
                onClick={() => setShowItemSheet(false)}
                className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Nama Ibadah
              </label>
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Contoh: Sholawat 100x, Istighfar, Witir"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4c5d43] mb-1">
                Target per Minggu (1–7 hari)
              </label>
              <input
                type="number"
                min="1"
                max="7"
                value={itemTargetWeek}
                onChange={(e) => setItemTargetWeek(e.target.value)}
                className="num-tabular w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-[#dce7cb] text-sm focus:outline-none focus:bg-white focus:border-[#4b8326]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a]"
            >
              Simpan Ibadah
            </button>
          </form>
        </div>
      )}

      {/* =======================================================
          MODAL KONFIRMASI RESTORE JSON
         ======================================================= */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 animate-fade-in"
          onClick={() => setPendingImport(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl animate-slide-up space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#ebf3dc] text-[#4b8326] flex items-center justify-center shrink-0">
                <Check className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-[#1f2e17]">
                  Pulihkan Backup JSON?
                </h3>
                <p className="text-[11px] text-[#68775e] truncate">
                  {pendingImport.filename}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#4c5d43] leading-relaxed">
              Seluruh data yang tersimpan saat ini akan diganti dengan data dari file
              backup tersebut. Pastikan Anda sudah membuat cadangan jika diperlukan.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="py-2.5 rounded-full border border-[#dce7cb] text-xs font-bold text-[#5c6d52]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="py-2.5 rounded-full bg-[#4b8326] text-white text-xs font-bold hover:bg-[#38661a]"
              >
                Pulihkan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================
          MODAL KONFIRMASI RESET DATA AMAN
         ======================================================= */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowResetModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl animate-slide-up space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-rose-700">
                  Hapus Seluruh Data?
                </h3>
                <p className="text-[11px] text-[#68775e]">
                  Tindakan ini tidak dapat dibatalkan
                </p>
              </div>
            </div>

            <p className="text-xs text-[#4c5d43] leading-relaxed">
              Ketik <strong className="text-rose-700">RESET</strong> di bawah ini untuk
              menghapus seluruh log ibadah, tilawah, doa, kajian, muhasabah, catatan
              Ramadhan, dan qadha puasa.
            </p>

            <input
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="Ketik RESET"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f8faf5] border border-rose-200 text-sm font-bold text-center tracking-widest uppercase focus:outline-none focus:border-rose-500"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="py-2.5 rounded-full border border-slate-200 text-xs font-bold text-slate-600"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="py-2.5 rounded-full bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
