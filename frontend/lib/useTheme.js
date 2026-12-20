"use client";

import { useCallback, useEffect, useState } from "react";

export const THEME_STORAGE_KEY = "motionflare-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Applies a theme choice to <html>. Kept in sync with the inline boot script in app/layout.js. */
export function applyTheme(theme) {
  if (typeof document === "undefined") return;
  const dark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia(DARK_QUERY).matches);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

/**
 * Theme preference: "system" (default), "light" or "dark".
 */
export function useTheme() {
  const [theme, setTheme] = useState("system");

  // The boot script already applied the saved theme; pick up the stored choice.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === "light" || stored === "dark") setTheme(stored);
    } catch {
      /* storage unavailable: stay on the system theme */
    }
  }, []);

  const set = useCallback((next) => {
    setTheme(next);
    try {
      if (next === "system") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* storage unavailable: keep the choice for this visit only */
    }
    applyTheme(next);
  }, []);

  // Follow the OS while the preference is "system".
  useEffect(() => {
    if (theme !== "system" || typeof window === "undefined") return undefined;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = () => applyTheme("system");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [theme]);

  return [theme, set];
}
