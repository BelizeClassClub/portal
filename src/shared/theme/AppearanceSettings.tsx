import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { MODE_OPTIONS, PALETTES, TEXT_SIZE_OPTIONS, type ModePreference, type TextSize } from './theme-config'
import { useTheme } from './theme-context'

const MODE_ICONS: Record<ModePreference, LucideIcon> = { light: Sun, dark: Moon, system: Monitor }
// Literal classes so Tailwind emits them; previews each size relative to the current root size.
const TEXT_PREVIEW: Record<TextSize, string> = { sm: 'text-xs', md: 'text-sm', lg: 'text-base', xl: 'text-lg' }

function OptionButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
        'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        selected ? 'border-primary bg-primary/10 font-medium text-foreground' : 'hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

export function AppearanceSettings() {
  const { mode, palette, textSize, setMode, setPalette, setTextSize } = useTheme()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Aparência</CardTitle>
        <CardDescription>Vale só para este aparelho.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Modo</h3>
          <div className="grid grid-cols-3 gap-2">
            {MODE_OPTIONS.map((option) => {
              const Icon = MODE_ICONS[option.id]
              return (
                <OptionButton key={option.id} selected={mode === option.id} onClick={() => setMode(option.id)}>
                  <Icon className="size-4" />
                  {option.label}
                </OptionButton>
              )
            })}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Cores</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PALETTES.map((option) => (
              <OptionButton key={option.id} selected={palette === option.id} onClick={() => setPalette(option.id)}>
                <span
                  className="flex size-5 items-center justify-center rounded-full text-white"
                  style={{ background: option.swatch }}
                >
                  {palette === option.id && <Check className="size-3" />}
                </span>
                {option.label}
              </OptionButton>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Tamanho do texto</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TEXT_SIZE_OPTIONS.map((option) => (
              <OptionButton key={option.id} selected={textSize === option.id} onClick={() => setTextSize(option.id)}>
                <span className={TEXT_PREVIEW[option.id]}>{option.label}</span>
              </OptionButton>
            ))}
          </div>
        </section>
      </CardContent>
    </Card>
  )
}
