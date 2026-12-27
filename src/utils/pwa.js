import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

const listeners = new Set();
let deferredPrompt = null;
let initialized = false;

let state = {
  canInstall: false,
  isInstalled: false,
  needRefresh: false,
  offlineReady: false,
  updateSW: null,
};

function emit(patch) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function detectStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

/**
 * Dipanggil sekali di main.jsx sebelum React dirender.
 * Menangkap beforeinstallprompt + mendaftarkan service worker dengan mode prompt.
 */
export function initPwa() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  emit({ isInstalled: detectStandalone() });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    emit({ canInstall: true });
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emit({ canInstall: false, isInstalled: true });
  });

  try {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        emit({ needRefresh: true });
      },
      onOfflineReady() {
        emit({ offlineReady: true });
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        // Cek pembaruan berkala tanpa mengganggu pemakaian offline.
        setInterval(() => {
          registration.update().catch(() => {});
        }, 60 * 60 * 1000);
      },
      onRegisterError(error) {
        console.warn('Pendaftaran service worker gagal:', error);
      },
    });
    emit({ updateSW });
  } catch (error) {
    console.warn('PWA tidak tersedia:', error);
  }
}

export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  promptEvent.prompt();
  try {
    const choice = await promptEvent.userChoice;
    emit({ canInstall: false });
    return choice?.outcome || 'dismissed';
  } catch {
    emit({ canInstall: false });
    return 'dismissed';
  }
}

export async function applyPwaUpdate() {
  if (state.updateSW) {
    await state.updateSW(true);
  } else {
    window.location.reload();
  }
}

export function consumeOfflineReady() {
  if (!state.offlineReady) return false;
  emit({ offlineReady: false });
  return true;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function usePwa() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
