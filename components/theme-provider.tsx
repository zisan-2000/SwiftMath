"use client";

// Thin wrapper around next-themes so the rest of the app can stay server-first.
// Mounted once in the root layout; it toggles a `class` (light/dark) on <html>,
// which our token-based globals.css reacts to.

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { useEffect, type ComponentProps } from "react";
import { PWA_THEME_COLORS } from "@/lib/pwa-theme-color";

function ThemeColorSync() {
  const { forcedTheme, resolvedTheme } = useTheme();
  const theme = forcedTheme ?? resolvedTheme;

  useEffect(() => {
    if (theme !== "light" && theme !== "dark") return;
    const color = PWA_THEME_COLORS[theme];

    function syncThemeColor() {
      for (const meta of document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
        if (meta.content !== color) meta.content = color;
      }
    }

    syncThemeColor();
    // App Router can replace the server-rendered viewport tags during navigation.
    const observer = new MutationObserver(syncThemeColor);
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, [theme]);

  return null;
}

export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props}>
      <ThemeColorSync />
      {children}
    </NextThemesProvider>
  );
}
