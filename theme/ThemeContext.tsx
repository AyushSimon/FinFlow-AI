import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { darkPalette, lightPalette, ThemeMode, ThemePalette } from './colors';

interface ThemeContextValue {
  colors: ThemePalette;
  isDark: boolean;
  themeMode: ThemeMode;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: darkPalette,
  isDark: true,
  themeMode: 'dark',
});

export function ThemeProvider({
  mode = 'dark',
  children,
}: {
  mode: ThemeMode;
  children: React.ReactNode;
}) {
  const systemScheme = useColorScheme();
  const value = useMemo<ThemeContextValue>(() => {
    const resolved: 'dark' | 'light' =
      mode === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : mode;
    return {
      colors: resolved === 'light' ? lightPalette : darkPalette,
      isDark: resolved === 'dark',
      themeMode: mode,
    };
  }, [mode, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
