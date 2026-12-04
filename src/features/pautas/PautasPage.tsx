import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ClipboardList, MessageSquare, Plus, Search, SearchX } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { PageHeader } from '@/shared/components/PageHeader'
import { daysUntil, timeAgo } from '@/shared/lib/dates'
import type { PautaCategory, PautaListItem } from '@/shared/lib/types'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/shared/ui/empty'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { fetchPautas } from './api'
import { CategoryIcon, DeadlineBadge, OfficialBadge } from './components/badges'
import { PautaFormDialog } from './components/PautaFormDialog'
import { StageSegments } from './components/StageSegments'
import { CATEGORY_META, CATEGORY_OPTIONS } from './constants'
import { isCompleted, phaseLabel } from './stages'

const ALL = 'todas'

type Filter = 'andamento' | 'atrasadas' | 'concluidas' | 'todas'

const FILTERS: { id: Filter; label: string; test: (p: PautaListItem) => boolean }[] = [
  { id: 'andamento', label: 'Em andamento', test: (p) => !isCompleted(p) },
  { id: 'atrasadas', label: 'Atrasadas', test: (p) => !isCompleted(p) && !!p.due_date && daysUntil(p.due_date) < 0 },
  { id: 'concluidas', label: 'Concluídas', test: isCompleted },
  { id: 'todas', label: 'Todas', test: () => true },
]

// Open items by nearest deadline (undated last), then concluded ones, newest first.
function comparePautas(a: PautaListItem, b: PautaListItem): number {
  if (isCompleted(a) !== isCompleted(b)) return isCompleted(a) ? 1 : -1
  if (isCompleted(a)) return (b.completed_at ?? '').localeCompare(a.completed_at ?? '')
  if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date)
  if (a.due_date || b.due_date) return a.due_date ? -1 : 1
  return b.created_at.localeCompare(a.created_at)
}

function PautaRow({ pauta }: { pauta: PautaListItem }) {
  const phase = phaseLabel(pauta)
  return (
    <li>
      <Link
        to={`/pautas/${pauta.id}`}
        className="flex gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:p-4"
      >
        <CategoryIcon category={pauta.category} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate font-medium">{pauta.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">atualizada {timeAgo(pauta.updated_at)}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            Etapa <strong className="text-foreground">{phase.position}</strong> · {phase.name}
          </span>
          <StageSegments stages={pauta.stages} />
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <DeadlineBadge pauta={pauta} />
            <Badge variant="secondary">
              <MessageSquare />
              {pauta.comment_count}
            </Badge>
            {pauta.official_count > 0 && <OfficialBadge />}
          </div>
        </div>
      </Link>
    </li>
  )
}

export function PautasPage() {
  const { isBoard } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [pautas, setPautas] = useState<PautaListItem[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [formOpen, setFormOpen] = useState(false)

  const query = searchParams.get('q') ?? ''
  const filter = (searchParams.get('filtro') as Filter | null) ?? 'andamento'
  const categoryFilter = searchParams.get('categoria') ?? ALL

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      setPautas(await fetchPautas())
    } catch {
      setLoadError(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  function updateParam(key: string, value: string, fallback: string) {
    const next = new URLSearchParams(searchParams)
    if (!value || value === fallback) next.delete(key)
    else next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, (pautas ?? []).filter(f.test).length])) as Record<Filter, number>,
    [pautas],
  )

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    const test = FILTERS.find((f) => f.id === filter)?.test ?? (() => true)
    return (pautas ?? [])
      .filter(test)
      .filter((p) => categoryFilter === ALL || p.category === categoryFilter)
      .filter((p) => !term || `${p.title} ${p.summary}`.toLowerCase().includes(term))
      .sort(comparePautas)
  }, [pautas, query, filter, categoryFilter])

  const newButton = isBoard && (
    <Button onClick={() => setFormOpen(true)}>
      <Plus />
      Nova pauta
    </Button>
  )

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <PageHeader
        title="Pautas & Obras"
        description="Acompanhe as demandas do condomínio, do planejamento à entrega."
        actions={newButton}
      />

      {pautas === null && !loadError ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : loadError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Não foi possível carregar as pautas</EmptyTitle>
            <EmptyDescription>Verifique sua conexão e tente novamente.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => void load()}>
              Tentar novamente
            </Button>
          </EmptyContent>
        </Empty>
      ) : pautas?.length === 0 ? (
        <Empty className="border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ClipboardList />
            </EmptyMedia>
            <EmptyTitle className="text-base">Nenhuma pauta cadastrada ainda</EmptyTitle>
            <EmptyDescription>
              {isBoard
                ? 'Cadastre a primeira demanda do condomínio para que todos os moradores acompanhem o andamento.'
                : 'Assim que o conselho cadastrar as primeiras demandas, elas aparecerão aqui.'}
            </EmptyDescription>
          </EmptyHeader>
          {newButton && <EmptyContent>{newButton}</EmptyContent>}
        </Empty>
      ) : (
        <>
          <Tabs value={filter} onValueChange={(v) => updateParam('filtro', v, 'andamento')}>
            <TabsList className="h-auto w-full flex-wrap sm:w-fit">
              {FILTERS.map((f) => (
                <TabsTrigger key={f.id} value={f.id}>
                  {f.label} <span className="text-muted-foreground tabular-nums">{counts[f.id]}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por título ou resumo"
                value={query}
                onChange={(e) => updateParam('q', e.target.value, '')}
                className="pl-8"
                aria-label="Buscar pautas"
              />
            </div>
            <Select value={categoryFilter} onValueChange={(v) => updateParam('categoria', v, ALL)}>
              <SelectTrigger className="w-full sm:w-48" aria-label="Filtrar por categoria">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todas as categorias</SelectItem>
                {CATEGORY_OPTIONS.map((c: PautaCategory) => (
                  <SelectItem key={c} value={c}>
                    {CATEGORY_META[c].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {visible.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchX />
                </EmptyMedia>
                <EmptyTitle>Nenhuma pauta encontrada</EmptyTitle>
                <EmptyDescription>Ajuste a busca, a aba ou a categoria.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button variant="outline" onClick={() => setSearchParams({}, { replace: true })}>
                  Limpar filtros
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {visible.map((pauta) => (
                <PautaRow key={pauta.id} pauta={pauta} />
              ))}
            </ul>
          )}
        </>
      )}

      <PautaFormDialog
        open={formOpen}
        pauta={null}
        onOpenChange={setFormOpen}
        onSaved={(saved) => navigate(`/pautas/${saved.id}`)}
      />
    </div>
  )
}
