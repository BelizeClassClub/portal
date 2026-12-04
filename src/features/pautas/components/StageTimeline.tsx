import { formatDate } from '@/shared/lib/dates'
import type { Stage } from '@/shared/lib/types'
import { cn } from '@/shared/lib/utils'
import { STAGE_STATUS_META } from '../constants'
import { stageName } from '../stages'
import { StageStatusBadge } from './badges'

const DOT_CLASS: Record<Stage['status'], string> = {
  waiting: 'border-border bg-card text-muted-foreground',
  working: 'border-info bg-card text-info',
  done: 'border-success bg-success text-background',
}

function stageDates(stage: Stage): string {
  if (!stage.start_date) return 'Ainda não iniciada'
  return `${formatDate(stage.start_date)} → ${stage.end_date ? formatDate(stage.end_date) : 'em andamento'}`
}

export function StageTimeline({ stages }: { stages: Stage[] }) {
  const currentIndex = stages.findIndex((s) => s.status !== 'done')

  return (
    <ol className="flex flex-col">
      {stages.map((stage, index) => {
        const Icon = STAGE_STATUS_META[stage.status].icon
        const isCurrent = index === currentIndex
        const isLast = index === stages.length - 1
        return (
          <li key={stage.id} className="relative grid grid-cols-[1.75rem_1fr] gap-3 pb-5 last:pb-0">
            {!isLast && (
              <span
                className={cn(
                  'absolute top-7 bottom-0 left-[0.8125rem] w-0.5',
                  stage.status === 'done' ? 'bg-success/50' : 'bg-border',
                )}
                aria-hidden
              />
            )}
            <span className={cn('z-0 flex size-7 items-center justify-center rounded-full border-2', DOT_CLASS[stage.status])}>
              <Icon className="size-3.5" />
            </span>
            <div className={cn(isCurrent && stage.status === 'working' && '-mt-1.5 rounded-xl border border-info/35 bg-info/5 px-3 py-2.5')}>
              <div className="flex flex-wrap items-center gap-2 font-medium">
                <span>
                  {index + 1}. {stageName(stage)}
                </span>
                <StageStatusBadge status={stage.status} />
                {isCurrent && <span className="text-xs font-normal text-muted-foreground">etapa atual</span>}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">{stageDates(stage)}</p>
              {stage.note && <p className="mt-1 text-sm whitespace-pre-wrap">{stage.note}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
