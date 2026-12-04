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
    <Badge variant="outline" className={meta.className}>
      {meta.label}
    </Badge>
  )
}

const DEADLINE_STYLES: Record<DeadlineTone, { className: string; icon: typeof Clock }> = {
  done: { className: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: CheckCircle2 },
  ok: { className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CalendarDays },
  soon: { className: 'bg-amber-100 text-amber-800 border-amber-200', icon: CalendarClock },
  late: { className: 'bg-red-100 text-red-700 border-red-200', icon: AlertTriangle },
  none: { className: 'bg-muted text-muted-foreground', icon: Clock },
}

export function DeadlineBadge({ pauta }: { pauta: Pick<Pauta, 'status' | 'due_date' | 'completed_at'> }) {
  const state = getDeadlineState(pauta)
  const style = DEADLINE_STYLES[state.tone]
  return (
    <Badge variant="outline" className={style.className}>
      <style.icon />
      {state.label}
    </Badge>
  )
}
