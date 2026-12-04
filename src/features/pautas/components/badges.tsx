import { AlertTriangle, CalendarClock, CalendarDays, CheckCircle2, Clock } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { Pauta, PautaCategory, PautaStatus } from '@/shared/lib/types'
import { Badge } from '@/shared/ui/badge'
import { CATEGORY_META, STATUS_META } from '../constants'
import { getDeadlineState, type DeadlineTone } from '../deadline'

export function CategoryIcon({ category, className }: { category: PautaCategory; className?: string }) {
  const meta = CATEGORY_META[category]
  return (
    <div
      className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', meta.className, className)}
      title={meta.label}
    >
      <meta.icon className="size-5" />
    </div>
  )
}

export function StatusBadge({ status }: { status: PautaStatus }) {
  const meta = STATUS_META[status]
  return (
    <Badge variant={meta.variant}>{meta.label}</Badge>
  )
}

const DEADLINE_STYLES: Record<DeadlineTone, { variant: 'success' | 'warning' | 'destructive' | 'secondary'; icon: typeof Clock }> = {
  done: { variant: 'success', icon: CheckCircle2 },
  ok: { variant: 'success', icon: CalendarDays },
  soon: { variant: 'warning', icon: CalendarClock },
  late: { variant: 'destructive', icon: AlertTriangle },
  none: { variant: 'secondary', icon: Clock },
}

export function DeadlineBadge({ pauta }: { pauta: Pick<Pauta, 'status' | 'due_date' | 'completed_at'> }) {
  const state = getDeadlineState(pauta)
  const style = DEADLINE_STYLES[state.tone]
  return (
    <Badge variant={style.variant}>
      <style.icon />
      {state.label}
    </Badge>
  )
}
