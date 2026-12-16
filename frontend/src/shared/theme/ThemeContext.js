import React, { createContext, useContext, useMemo, useState } from 'react';
import { DARK_COLORS, LIGHT_COLORS } from './tokens';

const ThemeContext = createContext({
  modo: 'light',
  colors: LIGHT_COLORS,
  esOscuro: false,
  cambiarModo: () => {},
});

export function ThemeProvider({ children }) {
  const [modo, setModo] = useState('light');

  const value = useMemo(
    () => ({
      modo,
      colors: modo === 'dark' ? DARK_COLORS : LIGHT_COLORS,
      esOscuro: modo === 'dark',
      cambiarModo: (nuevoModo) => {
        if (nuevoModo === 'light' || nuevoModo === 'dark') {
          setModo(nuevoModo);
        }
      },
    }),
    [modo]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
