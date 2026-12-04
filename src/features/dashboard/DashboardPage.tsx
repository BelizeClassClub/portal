import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, CheckCircle2, ClipboardList, Clock, Hammer, type LucideIcon } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { fetchPautas, fetchRecentEvents } from '@/features/pautas/api'
import { CategoryIcon, DeadlineBadge } from '@/features/pautas/components/badges'
import { STAGE_TYPE_LABELS } from '@/features/pautas/constants'
import { currentStage, isCompleted, phaseLabel, stageName } from '@/features/pautas/stages'
import { daysUntil, timeAgo } from '@/shared/lib/dates'
import type { PautaEvent, PautaListItem, StageType } from '@/shared/lib/types'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/shared/ui/empty'
import { Skeleton } from '@/shared/ui/skeleton'

const UPCOMING_WINDOW_DAYS = 30

function Kpi({ label, value, icon: Icon, className }: { label: string; value: number; icon: LucideIcon; className: string }) {
  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-3">
        <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${className}`}>
          <Icon className="size-4" />
        </div>
        <div className="flex flex-col">
          <span className="text-2xl font-semibold tabular-nums">{value}</span>
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
      </CardContent>
    </Card>
  )
}

function eventText(event: PautaEvent): ReactNode {
  const stage =
    event.stage_title || (event.stage_type ? STAGE_TYPE_LABELS[event.stage_type as StageType] : null) || 'etapa'
  switch (event.kind) {
    case 'pauta_created':
      return 'Nova pauta cadastrada'
    case 'stage_started':
      return <>Etapa <strong>{stage}</strong> iniciada</>
    case 'stage_completed':
      return <>Etapa <strong>{stage}</strong> concluída</>
    case 'stage_note':
      return <>Etapa <strong>{stage}</strong> atualizada: {event.detail}</>
    case 'official_opinion':
      return <><strong>Parecer oficial</strong> do conselho publicado</>
    case 'pauta_completed':
      return <>Pauta <strong>concluída</strong></>
  }
}

export function DashboardPage() {
  const { profile, units, isBoard } = useAuth()
  const [pautas, setPautas] = useState<PautaListItem[] | null>(null)
  const [events, setEvents] = useState<PautaEvent[]>([])

  useEffect(() => {
    Promise.all([fetchPautas(), fetchRecentEvents()])
      .then(([p, e]) => {
        setPautas(p)
        setEvents(e)
      })
      .catch(() => setPautas([]))
  }, [])

  const data = useMemo(() => {
    const list = pautas ?? []
    const open = list.filter((p) => !isCompleted(p))
    const year = String(new Date().getFullYear())
    const byStage = new Map<string, number>()
    for (const p of open) {
      const current = currentStage(p)
      if (current) byStage.set(stageName(current.stage), (byStage.get(stageName(current.stage)) ?? 0) + 1)
    }
    return {
      open: open.length,
      late: open.filter((p) => p.due_date && daysUntil(p.due_date) < 0).length,
      dueSoon: open.filter((p) => p.due_date && daysUntil(p.due_date) >= 0 && daysUntil(p.due_date) <= 7).length,
      doneThisYear: list.filter((p) => p.completed_at?.startsWith(year)).length,
      upcoming: open
        .filter((p) => p.due_date && daysUntil(p.due_date) <= UPCOMING_WINDOW_DAYS)
        .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
        .slice(0, 6),
      byStage: [...byStage.entries()].sort((a, b) => b[1] - a[1]),
    }
  }, [pautas])

  const firstName = profile?.full_name.split(/\s+/)[0] || 'morador'
  const maxStageCount = Math.max(1, ...data.byStage.map(([, n]) => n))

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Olá, {firstName}</h1>
        <p className="text-sm text-muted-foreground">
          {units.length > 0 ? `${units.join(', ')} · ` : ''}veja o que está acontecendo no condomínio.
        </p>
      </div>

      {pautas === null ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : pautas.length === 0 ? (
        <Empty className="border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ClipboardList />
            </EmptyMedia>
            <EmptyTitle className="text-base">Ainda não há pautas</EmptyTitle>
            <EmptyDescription>
              Quando o conselho cadastrar as demandas do condomínio, o resumo do andamento aparece aqui.
            </EmptyDescription>
          </EmptyHeader>
          {isBoard && (
            <EmptyContent>
              <Button asChild>
                <Link to="/pautas">Ir para Pautas & Obras</Link>
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label="Em andamento" value={data.open} icon={Hammer} className="bg-primary/10 text-primary" />
            <Kpi label="Atrasadas" value={data.late} icon={AlertTriangle} className="bg-destructive/10 text-destructive" />
            <Kpi label="Vencem em 7 dias" value={data.dueSoon} icon={Clock} className="bg-warning/10 text-warning" />
            <Kpi
              label={`Concluídas em ${new Date().getFullYear()}`}
              value={data.doneThisYear}
              icon={CheckCircle2}
              className="bg-success/10 text-success"
            />
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[1.1fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Atualizações recentes</CardTitle>
              </CardHeader>
              <CardContent>
                {events.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma atualização ainda.</p>
                ) : (
                  <ul className="flex flex-col divide-y">
                    {events.map((event) => (
                      <li key={event.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                        {event.pauta && <CategoryIcon category={event.pauta.category} className="size-9" />}
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="text-sm">{eventText(event)}</span>
                          {event.pauta && (
                            <Link
                              to={`/pautas/${event.pauta.id}`}
                              className="truncate text-sm text-muted-foreground hover:text-foreground hover:underline"
                            >
                              {event.pauta.title}
                            </Link>
                          )}
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(event.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-col gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Próximos prazos</CardTitle>
                </CardHeader>
                <CardContent>
                  {data.upcoming.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhum prazo nos próximos {UPCOMING_WINDOW_DAYS} dias.</p>
                  ) : (
                    <ul className="flex flex-col divide-y">
                      {data.upcoming.map((p) => {
                        const phase = phaseLabel(p)
                        return (
                          <li key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                            <div className="flex min-w-0 flex-1 flex-col">
                              <Link to={`/pautas/${p.id}`} className="truncate text-sm font-medium hover:underline">
                                {p.title}
                              </Link>
                              <span className="text-xs text-muted-foreground">
                                Etapa {phase.position} · {phase.name}
                              </span>
                            </div>
                            <DeadlineBadge pauta={p} />
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {data.byStage.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Em andamento, por etapa atual</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    {data.byStage.map(([name, count]) => (
                      <div key={name} className="grid grid-cols-[minmax(0,10rem)_1fr_1.5rem] items-center gap-3 text-sm">
                        <span className="truncate">{name}</span>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${(count / maxStageCount) * 100}%` }} />
                        </div>
                        <span className="text-right font-medium tabular-nums">{count}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
