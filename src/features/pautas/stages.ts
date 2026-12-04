import type { Pauta, Stage } from '@/shared/lib/types'
import { STAGE_TYPE_LABELS } from './constants'

export function stageName(stage: Pick<Stage, 'type' | 'title'>): string {
  return stage.title?.trim() || STAGE_TYPE_LABELS[stage.type]
}

export function isCompleted(pauta: Pick<Pauta, 'completed_at'>): boolean {
  return pauta.completed_at !== null
}

// The current stage is the first one not done; null once every stage is done.
export function currentStage(pauta: Pick<Pauta, 'stages'>): { index: number; stage: Stage } | null {
  const index = pauta.stages.findIndex((s) => s.status !== 'done')
  return index === -1 ? null : { index, stage: pauta.stages[index] }
}

export function phaseLabel(pauta: Pick<Pauta, 'stages'>): { position: string; name: string } {
  const current = currentStage(pauta)
  const total = pauta.stages.length
  if (!current) return { position: `${total} de ${total}`, name: 'Todas as etapas concluídas' }
  return { position: `${current.index + 1} de ${total}`, name: stageName(current.stage) }
}
