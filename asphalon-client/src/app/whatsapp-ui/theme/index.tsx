import React, { ReactNode, createContext, useContext, useMemo } from 'react';
import { ThemeProvider } from 'styled-components';
import { asphalonLightTheme } from './light';
import { asphalonDarkTheme } from './dark';
import { ThemeKind, useThemeOptional, useSystemThemeKind } from '../../hooks/useTheme';

type WhatsAppThemeContextValue = {
  mode: 'light' | 'dark';
};

const WhatsAppThemeContext = createContext<WhatsAppThemeContextValue>({ mode: 'light' });

export function WhatsAppThemeProvider({ children }: { children: ReactNode }) {
  const cinnyTheme = useThemeOptional();
  const systemThemeKind = useSystemThemeKind();

  // Use Cinny's theme when available (logged in), otherwise fall back to system preference
  const isDark = cinnyTheme ? cinnyTheme.kind === ThemeKind.Dark : systemThemeKind === ThemeKind.Dark;
  const styledTheme = isDark ? asphalonDarkTheme : asphalonLightTheme;
  const contextValue = useMemo(() => ({ mode: isDark ? 'dark' as const : 'light' as const }), [isDark]);

  return (
    <WhatsAppThemeContext.Provider value={contextValue}>
      <ThemeProvider theme={styledTheme}>{children}</ThemeProvider>
    </WhatsAppThemeContext.Provider>
  );
}

export const useWhatsAppTheme = () => useContext(WhatsAppThemeContext);
