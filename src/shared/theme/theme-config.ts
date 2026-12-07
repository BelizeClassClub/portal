// Theme preferences live in localStorage and are applied as attributes on <html>.
// index.html runs the same logic inline before first paint; keep the keys in sync.

export type ModePreference = 'light' | 'dark' | 'system'
export type ResolvedMode = 'light' | 'dark'
export type PaletteId = 'belize' | 'navy' | 'garden' | 'terracotta' | 'graphite'
export type TextSize = 'sm' | 'md' | 'lg' | 'xl'

export const STORAGE_KEYS = {
  mode: 'belize-mode',
  palette: 'belize-palette',
  textSize: 'belize-text-size',
} as const

export interface PaletteMeta {
  id: PaletteId
  label: string
  // Swatch preview only (light-mode brand color); real values live in index.css.
  swatch: string
}

export const PALETTES: PaletteMeta[] = [
  { id: 'belize', label: 'Belize', swatch: 'oklch(44.6% 0.064 207)' },
  { id: 'navy', label: 'Azul-marinho', swatch: 'oklch(34% 0.07 250)' },
  { id: 'garden', label: 'Jardim', swatch: 'oklch(50.8% 0.118 165.612)' },
  { id: 'terracotta', label: 'Terracota', swatch: 'oklch(55.3% 0.195 38.402)' },
  { id: 'graphite', label: 'Grafite', swatch: 'oklch(26.9% 0 0)' },
]

export const MODE_OPTIONS: { id: ModePreference; label: string }[] = [
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Escuro' },
  { id: 'system', label: 'Automático' },
]

export const TEXT_SIZE_OPTIONS: { id: TextSize; label: string }[] = [
  { id: 'sm', label: 'Pequeno' },
  { id: 'md', label: 'Normal' },
  { id: 'lg', label: 'Grande' },
  { id: 'xl', label: 'Muito grande' },
]

const isMode = (v: string | null): v is ModePreference => v === 'light' || v === 'dark' || v === 'system'
const isPalette = (v: string | null): v is PaletteId => PALETTES.some((p) => p.id === v)
const isTextSize = (v: string | null): v is TextSize => TEXT_SIZE_OPTIONS.some((s) => s.id === v)

export function readStored() {
  const mode = localStorage.getItem(STORAGE_KEYS.mode)
  const palette = localStorage.getItem(STORAGE_KEYS.palette)
  const textSize = localStorage.getItem(STORAGE_KEYS.textSize)
  return {
    mode: isMode(mode) ? mode : 'system',
    palette: isPalette(palette) ? palette : 'belize',
    textSize: isTextSize(textSize) ? textSize : 'md',
  } satisfies { mode: ModePreference; palette: PaletteId; textSize: TextSize }
}

export function systemPrefersDark(): boolean {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}
