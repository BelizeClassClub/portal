import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  readStored,
  STORAGE_KEYS,
  systemPrefersDark,
  type ModePreference,
  type PaletteId,
  type TextSize,
} from './theme-config'
import { ThemeContext, type ThemeContextValue } from './theme-context'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [stored] = useState(readStored)
  const [mode, setModeState] = useState<ModePreference>(stored.mode)
  const [palette, setPaletteState] = useState<PaletteId>(stored.palette)
  const [textSize, setTextSizeState] = useState<TextSize>(stored.textSize)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)

  // Follow OS changes while the preference is "system".
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!query) return
    const onChange = () => setSystemDark(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const resolvedMode = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode

  useEffect(() => {
    document.documentElement.setAttribute('data-mode', resolvedMode)
  }, [resolvedMode])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', palette)
  }, [palette])

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', textSize)
  }, [textSize])

  const setMode = useCallback((next: ModePreference) => {
    localStorage.setItem(STORAGE_KEYS.mode, next)
    setModeState(next)
  }, [])

  const setPalette = useCallback((next: PaletteId) => {
    localStorage.setItem(STORAGE_KEYS.palette, next)
    setPaletteState(next)
  }, [])

  const setTextSize = useCallback((next: TextSize) => {
    localStorage.setItem(STORAGE_KEYS.textSize, next)
    setTextSizeState(next)
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      resolvedMode,
      palette,
      textSize,
      setMode,
      toggleMode: () => setMode(resolvedMode === 'dark' ? 'light' : 'dark'),
      setPalette,
      setTextSize,
    }),
    [mode, resolvedMode, palette, textSize, setMode, setPalette, setTextSize],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
