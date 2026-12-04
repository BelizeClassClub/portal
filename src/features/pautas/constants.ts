import {
  CheckCircle2,
  Circle,
  Droplets,
  Leaf,
  LoaderCircle,
  PartyPopper,
  ShieldCheck,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { PautaCategory, Stage, StageStatus, StageType } from '@/shared/lib/types'

interface CategoryMeta {
  label: string
  icon: LucideIcon
  className: string
}

export const CATEGORY_META: Record<PautaCategory, CategoryMeta> = {
  eletrica: { label: 'Elétrica', icon: Zap, className: 'bg-cat-eletrica/15 text-cat-eletrica' },
  manutencao: { label: 'Manutenção', icon: Wrench, className: 'bg-cat-manutencao/15 text-cat-manutencao' },
  seguranca: { label: 'Segurança', icon: ShieldCheck, className: 'bg-cat-seguranca/15 text-cat-seguranca' },
  sustentabilidade: { label: 'Sustentabilidade', icon: Leaf, className: 'bg-cat-sustentabilidade/15 text-cat-sustentabilidade' },
  lazer: { label: 'Lazer', icon: PartyPopper, className: 'bg-cat-lazer/15 text-cat-lazer' },
  hidraulica: { label: 'Hidráulica', icon: Droplets, className: 'bg-cat-hidraulica/15 text-cat-hidraulica' },
}

export const CATEGORY_OPTIONS = Object.keys(CATEGORY_META) as PautaCategory[]

export const STAGE_TYPE_LABELS: Record<StageType, string> = {
  planejamento: 'Planejamento',
  cotacao: 'Cotação',
  aprovacao: 'Aprovação em assembleia',
  execucao: 'Execução',
  vistoria: 'Vistoria e entrega',
  outro: 'Outra etapa',
}

export const STAGE_TYPE_OPTIONS = Object.keys(STAGE_TYPE_LABELS) as StageType[]

interface StageStatusMeta {
  label: string
  icon: LucideIcon
  badge: 'secondary' | 'info' | 'success'
}

export const STAGE_STATUS_META: Record<StageStatus, StageStatusMeta> = {
  waiting: { label: 'Aguardando', icon: Circle, badge: 'secondary' },
  working: { label: 'Em andamento', icon: LoaderCircle, badge: 'info' },
  done: { label: 'Concluída', icon: CheckCircle2, badge: 'success' },
}

export const STAGE_STATUS_OPTIONS = Object.keys(STAGE_STATUS_META) as StageStatus[]

export const MAX_STAGES = 12

export function newStage(type: StageType = 'outro'): Stage {
  return { id: crypto.randomUUID(), type, title: null, status: 'waiting', start_date: null, end_date: null, note: null }
}

// Same template the database uses for new pautas.
export function defaultStages(): Stage[] {
  return [newStage('planejamento'), newStage('cotacao'), newStage('execucao')]
}
