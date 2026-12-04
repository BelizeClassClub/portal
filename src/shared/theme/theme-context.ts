import { createContext, useContext } from 'react'
import type { ModePreference, PaletteId, ResolvedMode, TextSize } from './theme-config'

export interface ThemeContextValue {
  mode: ModePreference
  resolvedMode: ResolvedMode
  palette: PaletteId
  textSize: TextSize
  setMode: (mode: ModePreference) => void
  toggleMode: () => void
  setPalette: (palette: PaletteId) => void
  setTextSize: (size: TextSize) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
