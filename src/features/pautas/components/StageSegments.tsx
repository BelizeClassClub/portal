import { cn } from '@/shared/lib/utils'
import type { Stage } from '@/shared/lib/types'
import { STAGE_STATUS_META } from '../constants'
import { stageName } from '../stages'

const SEGMENT_CLASS: Record<Stage['status'], string> = {
  waiting: 'bg-muted',
  working: 'bg-info',
  done: 'bg-success',
}

// One segment per stage, so it reads the same for 2 or 12 stages.
export function StageSegments({ stages, className }: { stages: Stage[]; className?: string }) {
  return (
    <div className={cn('flex gap-0.5', className)} aria-hidden>
      {stages.map((stage) => (
        <span
          key={stage.id}
          className={cn('h-1.5 flex-1 rounded-full', SEGMENT_CLASS[stage.status])}
          title={`${stageName(stage)}: ${STAGE_STATUS_META[stage.status].label}`}
        />
      ))}
    </div>
  )
}
