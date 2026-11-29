import { useCallback, useEffect, useState } from 'react';

export function useThemeTone() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark') {
        document.documentElement.classList.add('dark');
        return true;
      }
      if (saved === 'light') {
        document.documentElement.classList.remove('dark');
        return false;
      }
    } catch {
      // Ignore storage access restriction
    }
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const setDarkTheme = useCallback((nextDark: boolean) => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', nextDark);
    try {
      localStorage.setItem('theme', nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage access restriction
    }
    setIsDark(nextDark);
  }, []);

  return {
    isDark,
    tone: (isDark ? 'dark' : 'light') as 'light' | 'dark',
    setDarkTheme,
  };
}
