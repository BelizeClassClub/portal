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
  eletrica: { label: 'Elétrica', icon: Zap, className: 'bg-amber-100 text-amber-700' },
  manutencao: { label: 'Manutenção', icon: Wrench, className: 'bg-slate-100 text-slate-700' },
  seguranca: { label: 'Segurança', icon: ShieldCheck, className: 'bg-indigo-100 text-indigo-700' },
  sustentabilidade: { label: 'Sustentabilidade', icon: Leaf, className: 'bg-emerald-100 text-emerald-700' },
  lazer: { label: 'Lazer', icon: PartyPopper, className: 'bg-pink-100 text-pink-700' },
  hidraulica: { label: 'Hidráulica', icon: Droplets, className: 'bg-sky-100 text-sky-700' },
}

export const CATEGORY_OPTIONS = Object.keys(CATEGORY_META) as PautaCategory[]

export const STATUS_META: Record<PautaStatus, { label: string; className: string }> = {
  planejamento: { label: 'Planejamento', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  cotacao: { label: 'Cotação', className: 'bg-violet-100 text-violet-700 border-violet-200' },
  execucao: { label: 'Execução', className: 'bg-blue-100 text-blue-700 border-blue-200' },
  concluido: { label: 'Concluído', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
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
    cardClassName: 'border-blue-300 bg-blue-50/60',
    chipClassName: 'bg-blue-100 text-blue-700',
  },
  done: {
    label: 'Concluída',
    icon: CheckCircle2,
    cardClassName: 'border-emerald-300 bg-emerald-50/60',
    chipClassName: 'bg-emerald-100 text-emerald-700',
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
