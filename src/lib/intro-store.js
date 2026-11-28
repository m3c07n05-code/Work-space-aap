import { useState, useEffect } from 'react';

const SESSION_KEY = 'nexora_crd_intro_entered_v7';
const MODE_KEY = 'nexora_crd_intro_mode_v6';
const EVENT_NAME = 'nexora-crd-intro-state-change';

export function isBackendOrAdminPathname(pathname = '') {
  const path = String(pathname || (typeof window !== 'undefined' ? window.location.pathname : '') || '/');
  return path.startsWith('/backend') || path.startsWith('/admin');
}

function persistIntroDismissed() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(SESSION_KEY, 'true');
  } catch (e) {
    // Ignore storage restriction
  }
  try {
    localStorage.setItem(SESSION_KEY, 'true');
  } catch (e) {
    // Ignore storage restriction
  }
}

function getInitialIntroOpen() {
  if (typeof window === 'undefined') return false;
  try {
    const path = window.location.pathname || '/';
    const search = window.location.search || '';
    if (isBackendOrAdminPathname(path) || search.includes('view=')) {
      persistIntroDismissed();
      return false;
    }
    const isDismissed =
      sessionStorage.getItem(SESSION_KEY) === 'true' ||
      localStorage.getItem(SESSION_KEY) === 'true';
    if (isDismissed) {
      persistIntroDismissed();
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

function getInitialIntroMode() {
  if (typeof window === 'undefined') return 'tilted-grid';
  try {
    const savedMode = sessionStorage.getItem(MODE_KEY);
    if (savedMode === 'mochi' || savedMode === 'grass' || savedMode === 'tilted-grid') {
      return savedMode;
    }
    return 'tilted-grid';
  } catch (e) {
    return 'tilted-grid';
  }
}

export function enterMainApp() {
  if (typeof window === 'undefined') return;
  persistIntroDismissed();
  window.dispatchEvent(
    new CustomEvent(EVENT_NAME, { detail: { isOpen: false } })
  );
}

export function reopenIntroPortal(mode = 'mochi') {
  if (typeof window === 'undefined') return;
  const targetMode =
    typeof mode === 'string' && (mode === 'mochi' || mode === 'grass' || mode === 'tilted-grid')
      ? mode
      : 'mochi';
  try {
    sessionStorage.setItem(MODE_KEY, targetMode);
  } catch (e) {
    // Ignore storage restriction
  }
  window.dispatchEvent(
    new CustomEvent(EVENT_NAME, { detail: { isOpen: true, mode: targetMode } })
  );
}

export function setIntroMode(mode = 'tilted-grid') {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(MODE_KEY, mode);
  } catch (e) {
    // Ignore storage restriction
  }
  window.dispatchEvent(
    new CustomEvent(EVENT_NAME, { detail: { mode } })
  );
}

export function useIntroPortal() {
  const [isIntroOpen, setIsIntroOpen] = useState(getInitialIntroOpen);
  const [introMode, setIntroModeState] = useState(getInitialIntroMode);

  useEffect(() => {
    if (typeof window !== 'undefined' && isBackendOrAdminPathname(window.location.pathname)) {
      persistIntroDismissed();
      setIsIntroOpen(false);
    }

    const handleUpdate = (e) => {
      if (typeof e?.detail?.isOpen === 'boolean') {
        setIsIntroOpen(e.detail.isOpen);
      }
      if (typeof e?.detail?.mode === 'string') {
        setIntroModeState(e.detail.mode);
      }
    };
    window.addEventListener(EVENT_NAME, handleUpdate);
    return () => window.removeEventListener(EVENT_NAME, handleUpdate);
  }, []);

  return {
    isIntroOpen,
    introMode,
    enterMainApp,
    reopenIntroPortal,
    setIntroMode,
  };
}
