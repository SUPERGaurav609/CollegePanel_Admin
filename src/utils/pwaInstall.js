let deferredPrompt = null;
const listeners = new Set();

const detectEnvironment = () => {
  if (typeof window === 'undefined') {
    return { canInstall: false, isInstalled: false, isIos: false, isAndroid: false };
  }
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  return {
    canInstall: Boolean(deferredPrompt),
    isInstalled: Boolean(isStandalone),
    isIos,
    isAndroid
  };
};

const notifyListeners = () => {
  const snapshot = detectEnvironment();
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // Ignore subscriber errors
    }
  });
};

export const initPwaLifecycle = () => {
  if (typeof window === 'undefined') return;

  if (!window.__pwaLifecycleInitialized) {
    window.__pwaLifecycleInitialized = true;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      notifyListeners();
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      notifyListeners();
    });

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/firebase-messaging-sw.js', { scope: '/' })
          .catch((err) => console.warn('Service worker registration skipped:', err?.message));
      });
    }
  }
};

export const getPwaState = () => detectEnvironment();

export const subscribePwaState = (callback) => {
  listeners.add(callback);
  callback(detectEnvironment());
  return () => listeners.delete(callback);
};

export const triggerPwaInstall = async () => {
  if (!deferredPrompt) {
    return { outcome: 'unavailable' };
  }
  try {
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult?.outcome === 'accepted') {
      deferredPrompt = null;
      notifyListeners();
    }
    return { outcome: choiceResult?.outcome || 'dismissed' };
  } catch {
    return { outcome: 'error' };
  }
};
