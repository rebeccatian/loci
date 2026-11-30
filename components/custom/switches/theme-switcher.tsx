'use client';

import { useCallback, useEffect, useSyncExternalStore } from "react";
import SwitchButton from "./switch-text";

type Theme = 'light' | 'dark';
const themeListeners = new Set<() => void>();

export function getTheme(): Theme {
  if (typeof window !== 'undefined' && window.localStorage) {
    const storedTheme = localStorage.getItem('theme') as Theme ?? 'dark';
    return storedTheme;
  }
  return 'dark';
}

function subscribeToTheme(callback: () => void) {
  themeListeners.add(callback);

  return () => {
    themeListeners.delete(callback);
  };
}

function setStoredTheme(theme: Theme) {
  localStorage.setItem('theme', theme);
  themeListeners.forEach((listener) => listener());
}

export default function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, () => 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const handleThemeChange = useCallback((isDark: boolean) => {
    const newTheme = isDark ? 'dark' : 'light';
    setStoredTheme(newTheme);
  }, []);
  
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm self-end">Scrapbook page color</p>
      <SwitchButton accessibleLabel="Dark theme"
        checked={theme === "dark"}
        wrapperClassName="self-end"
        labels={['Light', 'Dark']}
        onChange={handleThemeChange}
      />
    </div>
  )
}
