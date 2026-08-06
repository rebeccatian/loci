'use client';

import { useEffect, useState } from "react";
import SwitchText from "./switch-text";

type Theme = 'light' | 'dark';

export function getTheme(): Theme {
  if (typeof window !== 'undefined' && window.localStorage) {
    const storedTheme = localStorage.getItem('theme') as Theme ?? 'dark';
    return storedTheme;
  }
  return 'dark';
}

export default function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>(getTheme());
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const handleThemeChange = (selected: string) => {
    const newTheme = selected === 'Black' ? 'dark' : 'light';
    setTheme(newTheme);
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('theme', newTheme);
    }
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };
  
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">Scrapbook page color</p>
      <SwitchText
        defaultChecked
        wrapperClassName="self-end"
        choices={['White', 'Black']}
        onChange={handleThemeChange}
      />
    </div>
  )
}