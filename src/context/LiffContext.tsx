import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  DEFAULT_ADMIN_LIFF_ID,
  closeLiffOrNavigateHome,
  detectLiffContext,
  initializeLineLiff,
  resolveConfiguredLiffId,
  resolveSafeLiffStateTarget,
  type LiffRuntimeSnapshot,
} from '@/lib/line-liff';

export interface LiffContextValue extends LiffRuntimeSnapshot {
  closeAppOrGoHome: () => void;
}

const initialSnapshot = (): LiffRuntimeSnapshot => {
  if (typeof window === 'undefined') {
    return {
      status: 'browser-standard',
      isLiffMode: false,
      isInLineClient: false,
      isInitialized: false,
      liffId: DEFAULT_ADMIN_LIFF_ID,
      os: 'web',
    };
  }
  const ctx = detectLiffContext();
  return {
    status: ctx.shouldActivateFullScreen ? 'initializing' : 'browser-standard',
    isLiffMode: ctx.shouldActivateFullScreen,
    isInLineClient: ctx.isLineUserAgent,
    isInitialized: false,
    liffId: resolveConfiguredLiffId(),
    os: 'web',
  };
};

const LiffContext = createContext<LiffContextValue>({
  status: 'browser-standard',
  isLiffMode: false,
  isInLineClient: false,
  isInitialized: false,
  liffId: DEFAULT_ADMIN_LIFF_ID,
  os: 'web',
  closeAppOrGoHome: () => {},
});

export function LiffProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const location = useLocation();
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<LiffRuntimeSnapshot>(initialSnapshot);

  // Handle LINE LIFF root redirect (?liff.state=/forms) safely within same origin
  useEffect(() => {
    const targetPath = resolveSafeLiffStateTarget(location.search);
    if (!targetPath) return;
    const targetUrl = targetPath.includes('?') ? `${targetPath}&liff=1` : `${targetPath}?liff=1`;
    navigate(targetUrl, { replace: true });
  }, [location.search, navigate]);

  useEffect(() => {
    let active = true;
    initializeLineLiff({
      pathname: location.pathname,
      search: location.search,
    }).then((res) => {
      if (active) {
        setSnapshot(res);
      }
    });
    return () => {
      active = false;
    };
  }, [location.pathname, location.search]);

  const value = useMemo<LiffContextValue>(
    () => ({
      ...snapshot,
      closeAppOrGoHome: () => closeLiffOrNavigateHome(() => navigate('/')),
    }),
    [navigate, snapshot]
  );

  return <LiffContext.Provider value={value}>{children}</LiffContext.Provider>;
}

export function useLiff(): LiffContextValue {
  return useContext(LiffContext);
}
