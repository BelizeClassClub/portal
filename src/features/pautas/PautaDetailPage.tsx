import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Pencil, SearchX } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { formatDate, timeAgo } from '@/shared/lib/dates'
import type { Pauta } from '@/shared/lib/types'
import { Button } from '@/shared/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/shared/ui/empty'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'
import { fetchPauta } from './api'
import { CategoryIcon, DeadlineBadge } from './components/badges'
import { PautaComments } from './components/PautaComments'
import { PautaFormDialog } from './components/PautaFormDialog'
import { StageSegments } from './components/StageSegments'
import { StageTimeline } from './components/StageTimeline'
import { CATEGORY_META } from './constants'
import { phaseLabel } from './stages'

function TextBlock({ title, text }: { title: string; text: string }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="text-sm whitespace-pre-wrap text-muted-foreground">{text || 'Não informado.'}</p>
    </section>
  )
}

export function PautaDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { isBoard } = useAuth()
  const [pauta, setPauta] = useState<Pauta | null | undefined>(undefined)
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    try {
      setPauta(await fetchPauta(id))
    } catch {
      setPauta(null)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const backLink = (
    <Button variant="ghost" size="sm" className="-ml-2 self-start text-muted-foreground" asChild>
      <Link to="/pautas">
        <ArrowLeft />
        Pautas & Obras
      </Link>
    </Button>
  )

  if (pauta === undefined) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        {backLink}
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (pauta === null) {
    return (
      <Empty className="min-h-[50vh] border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchX />
          </EmptyMedia>
          <EmptyTitle>Pauta não encontrada</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>{backLink}</EmptyContent>
      </Empty>
    )
  }

  const phase = phaseLabel(pauta)
  const doneCount = pauta.stages.filter((s) => s.status === 'done').length

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {backLink}

      <header className="flex items-start gap-3">
        <CategoryIcon category={pauta.category} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h1 className="font-heading text-xl leading-snug font-semibold sm:text-2xl">{pauta.title}</h1>
          <p className="text-sm text-muted-foreground">
            {CATEGORY_META[pauta.category].label} · prazo {formatDate(pauta.due_date)} · atualizada {timeAgo(pauta.updated_at)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <DeadlineBadge pauta={pauta} />
          </div>
        </div>
        {isBoard && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil />
            Editar
          </Button>
        )}
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Andamento</h2>
        <div className="flex items-center gap-3 text-sm">
          <span className="shrink-0">
            Etapa <strong>{phase.position}</strong> · {phase.name}
          </span>
          <StageSegments stages={pauta.stages} className="flex-1" />
          <span className="text-muted-foreground tabular-nums">
            {doneCount}/{pauta.stages.length}
          </span>
        </div>
        <StageTimeline stages={pauta.stages} />
      </section>

      <div className="grid gap-6 sm:grid-cols-2">
        <TextBlock title="Resumo" text={pauta.summary} />
        <TextBlock title="Impacto para os moradores" text={pauta.impact} />
      </div>

      <Separator />
      <PautaComments pautaId={pauta.id} />

      <PautaFormDialog
        open={editing}
        pauta={pauta}
        onOpenChange={setEditing}
        onSaved={setPauta}
        onDeleted={() => navigate('/pautas', { replace: true })}
      />
    </div>
  )
}
