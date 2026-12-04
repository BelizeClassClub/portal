import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { AlertTriangle, CheckCircle2, ClipboardList, Hammer, Plus, Search, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { PageHeader } from '@/shared/components/PageHeader'
import type { Pauta, PautaCategory, PautaStatus } from '@/shared/lib/types'
import { Button } from '@/shared/ui/button'
import { Card, CardContent } from '@/shared/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/shared/ui/empty'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { fetchPautas } from './api'
import { CategoryIcon, DeadlineBadge, StatusBadge } from './components/badges'
import { PautaDetailSheet } from './components/PautaDetailSheet'
import { PautaFormDialog } from './components/PautaFormDialog'
import { CATEGORY_META, CATEGORY_OPTIONS, STATUS_META, STATUS_OPTIONS } from './constants'
import { getDeadlineState } from './deadline'

const ALL = 'todos'

// Open items first (nearest deadline first, undated last), then concluded ones, newest first.
function comparePautas(a: Pauta, b: Pauta): number {
  const aDone = a.status === 'concluido'
  const bDone = b.status === 'concluido'
  if (aDone !== bDone) return aDone ? 1 : -1
  if (aDone) return (b.completed_at ?? '').localeCompare(a.completed_at ?? '')
  if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date)
  if (a.due_date) return -1
  if (b.due_date) return 1
  return b.created_at.localeCompare(a.created_at)
}

function StatCard({ label, value, icon: Icon, className }: { label: string; value: number; icon: typeof ClipboardList; className: string }) {
  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-3">
        <div className={`flex size-9 items-center justify-center rounded-lg ${className}`}>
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

function PautaRowItem({ pauta, onOpen }: { pauta: Pauta; onOpen: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:p-4"
      >
        <CategoryIcon category={pauta.category} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate font-medium">{pauta.title}</span>
          {pauta.summary && <span className="line-clamp-1 text-sm text-muted-foreground">{pauta.summary}</span>}
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={pauta.status} />
            <DeadlineBadge pauta={pauta} />
          </div>
        </div>
      </button>
    </li>
  )
}

export function PautasPage() {
  const { isBoard } = useAuth()
  const { id: selectedId } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [pautas, setPautas] = useState<Pauta[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Pauta | null>(null)

  const query = searchParams.get('q') ?? ''
  const statusFilter = searchParams.get('status') ?? ALL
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

  const selected = useMemo(() => pautas?.find((p) => p.id === selectedId) ?? null, [pautas, selectedId])

  useEffect(() => {
    if (pautas && selectedId && !selected) {
      toast.error('Pauta não encontrada.')
      navigate({ pathname: '/pautas', search: searchParams.toString() }, { replace: true })
    }
  }, [pautas, selectedId, selected, navigate, searchParams])

  function updateFilter(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (!value || value === ALL) next.delete(key)
    else next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  function openPauta(id: string | null) {
    navigate({ pathname: id ? `/pautas/${id}` : '/pautas', search: searchParams.toString() })
  }

  const stats = useMemo(() => {
    const list = pautas ?? []
    return {
      total: list.length,
      open: list.filter((p) => p.status !== 'concluido').length,
      late: list.filter((p) => getDeadlineState(p).tone === 'late').length,
      done: list.filter((p) => p.status === 'concluido').length,
    }
  }, [pautas])

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (pautas ?? [])
      .filter((p) => statusFilter === ALL || p.status === statusFilter)
      .filter((p) => categoryFilter === ALL || p.category === categoryFilter)
      .filter((p) => !term || `${p.title} ${p.summary}`.toLowerCase().includes(term))
      .sort(comparePautas)
  }, [pautas, query, statusFilter, categoryFilter])

  const hasFilters = query !== '' || statusFilter !== ALL || categoryFilter !== ALL

  function startCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function handleSaved(saved: Pauta) {
    setPautas((prev) => {
      const list = prev ?? []
      return list.some((p) => p.id === saved.id) ? list.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...list]
    })
  }

  function handleDeleted(id: string) {
    setPautas((prev) => prev?.filter((p) => p.id !== id) ?? null)
    if (selectedId === id) openPauta(null)
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        title="Pautas & Obras"
        description="Acompanhe as demandas do condomínio, do planejamento à execução."
        actions={
          isBoard && (
            <Button onClick={startCreate}>
              <Plus />
              Nova pauta
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total de pautas" value={stats.total} icon={ClipboardList} className="bg-muted text-muted-foreground" />
        <StatCard label="Em andamento" value={stats.open} icon={Hammer} className="bg-primary/10 text-primary" />
        <StatCard label="Atrasadas" value={stats.late} icon={AlertTriangle} className="bg-destructive/10 text-destructive" />
        <StatCard label="Concluídas" value={stats.done} icon={CheckCircle2} className="bg-success/10 text-success" />
      </div>

      {pautas === null && !loadError ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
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
      ) : stats.total === 0 ? (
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
          {isBoard && (
            <EmptyContent>
              <Button onClick={startCreate}>
                <Plus />
                Criar primeira pauta
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por título ou resumo"
                value={query}
                onChange={(e) => updateFilter('q', e.target.value)}
                className="pl-8"
                aria-label="Buscar pautas"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v) => updateFilter('status', v)}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Filtrar por status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos os status</SelectItem>
                {STATUS_OPTIONS.map((s: PautaStatus) => (
                  <SelectItem key={s} value={s}>
                    {STATUS_META[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={(v) => updateFilter('categoria', v)}>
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
                <EmptyDescription>Ajuste a busca ou os filtros.</EmptyDescription>
              </EmptyHeader>
              {hasFilters && (
                <EmptyContent>
                  <Button variant="outline" onClick={() => setSearchParams({}, { replace: true })}>
                    Limpar filtros
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {visible.map((pauta) => (
                <PautaRowItem key={pauta.id} pauta={pauta} onOpen={() => openPauta(pauta.id)} />
              ))}
            </ul>
          )}
        </div>
      )}

      <PautaDetailSheet
        pauta={selected}
        onClose={() => openPauta(null)}
        onEdit={(p) => {
          setEditing(p)
          setFormOpen(true)
        }}
      />

      <PautaFormDialog
        open={formOpen}
        pauta={editing}
        onOpenChange={setFormOpen}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </div>
  )
}
