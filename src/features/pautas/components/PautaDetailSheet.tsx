import { Pencil } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { formatDate } from '@/shared/lib/dates'
import type { Pauta } from '@/shared/lib/types'
import { Button } from '@/shared/ui/button'
import { Separator } from '@/shared/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/shared/ui/sheet'
import { CATEGORY_META } from '../constants'
import { CategoryIcon, DeadlineBadge, StatusBadge } from './badges'
import { PautaComments } from './PautaComments'
import { StagePipeline } from './StagePipeline'

interface PautaDetailSheetProps {
  pauta: Pauta | null
  onClose: () => void
  onEdit: (pauta: Pauta) => void
}

function TextBlock({ title, text }: { title: string; text: string }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="text-sm whitespace-pre-wrap text-muted-foreground">{text || 'Não informado.'}</p>
    </section>
  )
}

export function PautaDetailSheet({ pauta, onClose, onEdit }: PautaDetailSheetProps) {
  const { isBoard } = useAuth()

  return (
    <Sheet open={pauta !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-2xl">
        {pauta && (
          <>
            <SheetHeader className="gap-3 pr-12">
              <div className="flex items-start gap-3">
                <CategoryIcon category={pauta.category} />
                <div className="flex min-w-0 flex-col gap-1">
                  <SheetTitle className="text-lg leading-snug">{pauta.title}</SheetTitle>
                  <SheetDescription>
                    {CATEGORY_META[pauta.category].label} · Prazo {formatDate(pauta.due_date)}
                  </SheetDescription>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={pauta.status} />
                <DeadlineBadge pauta={pauta} />
                {isBoard && (
                  <Button variant="outline" size="sm" className="ml-auto" onClick={() => onEdit(pauta)}>
                    <Pencil />
                    Editar
                  </Button>
                )}
              </div>
            </SheetHeader>

            <div className="flex flex-col gap-6 px-4 pb-6">
              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold">Andamento</h3>
                <StagePipeline stages={pauta.stages} />
              </section>
              <TextBlock title="Resumo" text={pauta.summary} />
              <TextBlock title="Impacto" text={pauta.impact} />
              <Separator />
              <PautaComments pautaId={pauta.id} />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
