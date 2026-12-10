import { registerSW } from 'virtual:pwa-register';

export type PwaUpdateCheckResult = 'updated' | 'up-to-date' | 'offline' | 'unsupported';

type UpdateListener = (available: boolean) => void;

let initialized = false;
let currentRegistration: ServiceWorkerRegistration | undefined;
let updateAvailable = false;
let lastCheckTimestamp = 0;
const listeners = new Set<UpdateListener>();

function notifyListeners() {
  listeners.forEach((cb) => cb(updateAvailable));
}

function markUpdateAvailable() {
  if (!updateAvailable) {
    updateAvailable = true;
    notifyListeners();
  }
}

function attachRegistrationListeners(registration: ServiceWorkerRegistration) {
  currentRegistration = registration;

  if (registration.waiting && navigator.serviceWorker?.controller) {
    markUpdateAvailable();
  }

  registration.addEventListener('updatefound', () => {
    const installing = registration.installing;
    if (!installing) return;
    installing.addEventListener('statechange', () => {
      if (
        (installing.state === 'installed' || installing.state === 'activated') &&
        navigator.serviceWorker?.controller
      ) {
        markUpdateAvailable();
      }
    });
  });
}

export function initPwaUpdates() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const hasSW = 'serviceWorker' in navigator;
  let activeController: ServiceWorker | null = hasSW
    ? navigator.serviceWorker.controller
    : null;

  if (hasSW) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (activeController !== null) {
        markUpdateAvailable();
      }
      activeController = navigator.serviceWorker.controller;
    });
  }

  registerSW({
    immediate: true,
    onNeedRefresh() {
      markUpdateAvailable();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      attachRegistrationListeners(registration);
    },
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (!navigator.onLine || !currentRegistration) return;
    const now = Date.now();
    if (now - lastCheckTimestamp < 60_000) return;
    lastCheckTimestamp = now;
    currentRegistration.update().catch(() => {
      // ignore network/update check errors when resuming from background
    });
  });
}

export function subscribePwaUpdate(cb: UpdateListener): () => void {
  listeners.add(cb);
  cb(updateAvailable);
  return () => {
    listeners.delete(cb);
  };
}

export function isPwaUpdateAvailable(): boolean {
  return updateAvailable;
}

export async function checkForPwaUpdate(): Promise<PwaUpdateCheckResult> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return 'unsupported';
  }
  if (!navigator.onLine) {
    return 'offline';
  }
  if (updateAvailable) {
    return 'updated';
  }

  const registration =
    currentRegistration ?? (await navigator.serviceWorker.getRegistration().catch(() => undefined));

  if (!registration) {
    return 'unsupported';
  }

  if (!currentRegistration) {
    attachRegistrationListeners(registration);
  }

  lastCheckTimestamp = Date.now();

  try {
    await registration.update();
  } catch {
    return navigator.onLine ? 'up-to-date' : 'offline';
  }

  if (registration.waiting) {
    markUpdateAvailable();
    return 'updated';
  }

  const installing = registration.installing;
  if (installing) {
    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      const timer = window.setTimeout(done, 8000);
      installing.addEventListener('statechange', () => {
        if (
          installing.state === 'installed' ||
          installing.state === 'activated' ||
          installing.state === 'redundant'
        ) {
          window.clearTimeout(timer);
          done();
        }
      });
    });
  }

  if (registration.waiting) {
    markUpdateAvailable();
  }

  return updateAvailable ? 'updated' : 'up-to-date';
}

export function applyPwaUpdate() {
  if (currentRegistration?.waiting) {
    currentRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
  }
  window.location.reload();
}
