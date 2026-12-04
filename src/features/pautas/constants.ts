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
import type { PautaCategory, PautaStatus, StageKey, Stages, StageStatus } from '@/shared/lib/types'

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

type SemanticBadge = 'secondary' | 'info' | 'brand' | 'success' | 'warning' | 'destructive'

export const STATUS_META: Record<PautaStatus, { label: string; variant: SemanticBadge }> = {
  planejamento: { label: 'Planejamento', variant: 'secondary' },
  cotacao: { label: 'Cotação', variant: 'info' },
  execucao: { label: 'Execução', variant: 'brand' },
  concluido: { label: 'Concluído', variant: 'success' },
}

export const STATUS_OPTIONS = Object.keys(STATUS_META) as PautaStatus[]

export const STAGE_KEYS: StageKey[] = ['planejamento', 'cotacao', 'execucao']

export const STAGE_LABELS: Record<StageKey, string> = {
  planejamento: 'Planejamento',
  cotacao: 'Cotação',
  execucao: 'Execução',
}

interface StageStatusMeta {
  label: string
  icon: LucideIcon
  cardClassName: string
  chipClassName: string
}

export const STAGE_STATUS_META: Record<StageStatus, StageStatusMeta> = {
  waiting: {
    label: 'Aguardando',
    icon: Circle,
    cardClassName: 'border-border bg-muted/30',
    chipClassName: 'bg-muted text-muted-foreground',
  },
  working: {
    label: 'Em andamento',
    icon: LoaderCircle,
    cardClassName: 'border-info/40 bg-info/5',
    chipClassName: 'bg-info/15 text-info',
  },
  done: {
    label: 'Concluída',
    icon: CheckCircle2,
    cardClassName: 'border-success/40 bg-success/5',
    chipClassName: 'bg-success/15 text-success',
  },
}

export const STAGE_STATUS_OPTIONS = Object.keys(STAGE_STATUS_META) as StageStatus[]

export function defaultStages(): Stages {
  return {
    planejamento: { status: 'waiting', start_date: null, end_date: null },
    cotacao: { status: 'waiting', start_date: null, end_date: null },
    execucao: { status: 'waiting', start_date: null, end_date: null },
  }
}
