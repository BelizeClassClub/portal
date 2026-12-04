import { ChevronRight } from 'lucide-react'
import { Fragment } from 'react'
import { cn } from '@/shared/lib/utils'
import { formatDate } from '@/shared/lib/dates'
import type { Stages } from '@/shared/lib/types'
import { STAGE_KEYS, STAGE_LABELS, STAGE_STATUS_META } from '../constants'

export function StagePipeline({ stages }: { stages: Stages }) {
  return (
    <div className="grid grid-cols-1 items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
      {STAGE_KEYS.map((key, index) => {
        const stage = stages[key]
        const meta = STAGE_STATUS_META[stage.status]
        return (
          <Fragment key={key}>
            {index > 0 && (
              <ChevronRight className="hidden size-4 self-center text-muted-foreground sm:block" aria-hidden />
            )}
            <div className={cn('flex flex-col gap-2 rounded-lg border p-3', meta.cardClassName)}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">
                  {index + 1}. {STAGE_LABELS[key]}
                </span>
                <meta.icon className={cn('size-4', stage.status === 'working' && 'animate-spin [animation-duration:3s]')} />
              </div>
              <span className={cn('w-fit rounded-full px-2 py-0.5 text-xs font-medium', meta.chipClassName)}>
                {meta.label}
              </span>
              <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-xs text-muted-foreground">
                <dt>Início</dt>
                <dd className="text-foreground">{formatDate(stage.start_date)}</dd>
                <dt>Fim</dt>
                <dd className="text-foreground">{formatDate(stage.end_date)}</dd>
              </dl>
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}
