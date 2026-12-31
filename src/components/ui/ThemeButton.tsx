"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { onThemeChange, paintBrowserBar, readTheme, setTheme } from "@/lib/theme";
import { IconButton } from "./Button";

export function ThemeButton() {
  const theme = useSyncExternalStore(onThemeChange, readTheme, () => "light" as const);
  const isDark = theme === "dark";

  useEffect(() => paintBrowserBar(theme), [theme]);

  return (
    <IconButton aria-label={isDark ? "Açık temaya geç" : "Koyu temaya geç"} onClick={() => setTheme(isDark ? "light" : "dark")}>
      {isDark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
    </IconButton>
  );
}
