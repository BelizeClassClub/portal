import { Moon, Sun } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { useTheme } from './theme-context'

export function ModeToggle() {
  const { resolvedMode, toggleMode } = useTheme()
  const isDark = resolvedMode === 'dark'
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleMode}
      aria-label={isDark ? 'Usar modo claro' : 'Usar modo escuro'}
      title={isDark ? 'Modo claro' : 'Modo escuro'}
    >
      {isDark ? <Sun /> : <Moon />}
    </Button>
  )
}
