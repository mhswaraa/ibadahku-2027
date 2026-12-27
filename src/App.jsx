import { useState, useCallback, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { db, setSetting } from './db/database';
import { toISODate } from './utils/format';
import { applyPwaUpdate, consumeOfflineReady, usePwa } from './utils/pwa';
import BottomNav from './components/BottomNav';
import PinLock from './components/PinLock';
import Onboarding from './components/Onboarding';
import QuickAddSheet from './components/QuickAddSheet';
import HomePage from './pages/HomePage';
import TilawahPage from './pages/TilawahPage';
import JournalPage from './pages/JournalPage';
import StatsPage from './pages/StatsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedDate, setSelectedDate] = useState(() => toISODate());
  const [journalSubTab, setJournalSubTab] = useState('muhasabah');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [toast, setToast] = useState(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  const pinRow = useLiveQuery(() => db.settings.get('pin'), []);
  const settingsRows = useLiveQuery(() => db.settings.toArray(), []);
  const isBooting = pinRow === undefined || settingsRows === undefined;
  const storedPin = pinRow?.value ? String(pinRow.value) : '';
  const hasPin = storedPin.length === 4;

  const settings = useMemo(() => {
    const map = {};
    for (const row of settingsRows || []) map[row.key] = row.value;
    return map;
  }, [settingsRows]);

  const theme = settings.theme === 'dark' ? 'dark' : 'light';
  const onboardingDone = settings.onboardingDone === true;
  const profileName = typeof settings.profileName === 'string' ? settings.profileName : '';
  const prayerLocation = settings.prayerLocation || null;
  const ramadanMode = settings.ramadanMode === true;

  const pwa = usePwa();

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    if (!isBooting && !hasPin) {
      setIsUnlocked(true);
    }
  }, [isBooting, hasPin]);

  // Terapkan tema ke root dokumen + simpan cache untuk mencegah kilatan tema saat memuat.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('ibadahku-theme', theme);
    } catch {
      // Penyimpanan lokal bisa diblokir pada mode privat; abaikan.
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0f150b' : '#4b8326');
    }
  }, [theme]);

  // Service worker selesai meng-cache aset → beri tahu pengguna bahwa aplikasi siap offline.
  useEffect(() => {
    if (pwa.offlineReady && consumeOfflineReady()) {
      showToast('IbadahKu siap dipakai offline');
    }
  }, [pwa.offlineReady, showToast]);

  const handleToggleTheme = useCallback(async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    try {
      await setSetting('theme', nextTheme);
      showToast(nextTheme === 'dark' ? 'Mode malam lembut aktif' : 'Mode terang aktif');
    } catch (err) {
      showToast(err.message || 'Gagal mengubah tema', 'error');
    }
  }, [theme, showToast]);

  const handleApplyUpdate = useCallback(async () => {
    try {
      await applyPwaUpdate();
    } catch {
      window.location.reload();
    }
  }, []);

  const handleLockNow = useCallback(() => {
    if (hasPin) {
      setIsUnlocked(false);
    } else {
      showToast('Aktifkan PIN terlebih dahulu', 'error');
    }
  }, [hasPin, showToast]);

  const handleEmergencyResetPin = useCallback(async () => {
    await setSetting('pin', '');
    setIsUnlocked(true);
    showToast('PIN berhasil dinonaktifkan');
  }, [showToast]);

  const handleNavigate = useCallback((tab, options = {}) => {
    if (options.journalSubTab) {
      setJournalSubTab(options.journalSubTab);
    }
    if (options.date) {
      setSelectedDate(options.date);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (isBooting) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#f4f7ee] px-6">
        <div className="w-12 h-12 rounded-3xl hero-gradient animate-pulse mb-3" />
        <p className="text-xs font-bold text-[#38661a] tracking-wide">
          Memuat IbadahKu 2027...
        </p>
      </div>
    );
  }

  if (hasPin && !isUnlocked) {
    return (
      <PinLock
        mode="unlock"
        expectedPin={storedPin}
        onSuccess={() => setIsUnlocked(true)}
        onEmergencyReset={handleEmergencyResetPin}
      />
    );
  }

  if (!onboardingDone) {
    return <Onboarding />;
  }

  return (
    <div className="app-shell px-4 pt-4">
      <main>
        {activeTab === 'home' && (
          <HomePage
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
            onNavigate={handleNavigate}
            showToast={showToast}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            profileName={profileName}
            prayerLocation={prayerLocation}
            ramadanMode={ramadanMode}
          />
        )}

        {activeTab === 'tilawah' && (
          <TilawahPage
            selectedDate={selectedDate}
            showToast={showToast}
          />
        )}

        {activeTab === 'journal' && (
          <JournalPage
            selectedDate={selectedDate}
            initialSubTab={journalSubTab}
            onSubTabChange={setJournalSubTab}
            showToast={showToast}
          />
        )}

        {activeTab === 'stats' && <StatsPage showToast={showToast} />}

        {activeTab === 'settings' && (
          <SettingsPage
            onLockNow={handleLockNow}
            showToast={showToast}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />
        )}
      </main>

      {/* Banner pembaruan PWA (mode prompt) */}
      {pwa.needRefresh && !updateDismissed && (
        <div
          className="fixed top-0 left-0 right-0 z-50 px-3 pointer-events-none flex justify-center animate-fade-in"
          style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
        >
          <div
            role="status"
            className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#1f2e17] text-white border border-[#38661a] shadow-xl px-4 py-3 flex items-center gap-2.5"
          >
            <RefreshCw className="w-4 h-4 text-[#a3d977] shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold leading-tight">
                Versi baru IbadahKu tersedia
              </p>
              <p className="text-[10px] text-white/70 mt-0.5">
                Muat ulang untuk memakai pembaruan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUpdateDismissed(true)}
              className="px-2.5 py-1.5 rounded-full text-[10px] font-bold text-white/75 hover:bg-white/10 shrink-0"
            >
              Nanti
            </button>
            <button
              type="button"
              onClick={handleApplyUpdate}
              className="px-3 py-1.5 rounded-full bg-[#4b8326] text-white text-[10px] font-bold hover:bg-[#5a9a30] shrink-0"
            >
              Perbarui
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed left-0 right-0 z-50 px-4 pointer-events-none flex justify-center animate-slide-up"
          style={{ bottom: 'calc(6.25rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div
            className={`max-w-sm w-full px-4 py-2.5 rounded-full shadow-lg border flex items-center gap-2.5 text-xs font-semibold ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-[#1f2e17] text-white border-[#38661a]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#a3d977] shrink-0" />
            )}
            <span className="leading-snug">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Quick-Add global dari tombol "+" di BottomNav */}
      {quickAddOpen && (
        <QuickAddSheet
          onClose={() => setQuickAddOpen(false)}
          showToast={showToast}
          selectedDate={selectedDate}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        onChange={(tab) => handleNavigate(tab)}
        onQuickAdd={() => setQuickAddOpen(true)}
      />
    </div>
  );
}
