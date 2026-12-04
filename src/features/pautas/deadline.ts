import { daysUntil, formatDate } from '@/shared/lib/dates'
import type { Pauta } from '@/shared/lib/types'

export type DeadlineTone = 'done' | 'ok' | 'soon' | 'late' | 'none'

export interface DeadlineState {
  tone: DeadlineTone
  label: string
}

// Rules: done = every stage done; late = past due; soon = due within 7 days; ok = further out.
export function getDeadlineState(pauta: Pick<Pauta, 'due_date' | 'completed_at'>): DeadlineState {
  if (pauta.completed_at) return { tone: 'done', label: `Concluído em ${formatDate(pauta.completed_at)}` }
  if (!pauta.due_date) return { tone: 'none', label: 'Sem prazo' }

  const days = daysUntil(pauta.due_date)
  if (days < 0) {
    const late = Math.abs(days)
    return { tone: 'late', label: `Atrasado há ${late} ${late === 1 ? 'dia' : 'dias'}` }
  }
  if (days === 0) return { tone: 'soon', label: 'Vence hoje' }
  if (days <= 7) return { tone: 'soon', label: `Vence em ${days} ${days === 1 ? 'dia' : 'dias'}` }
  return { tone: 'ok', label: `No prazo · ${formatDate(pauta.due_date)}` }
}
