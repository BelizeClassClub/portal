import { Loader2 } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

export function PageLoader({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center justify-center text-muted-foreground',
        fullScreen ? 'min-h-svh' : 'min-h-[40vh]',
      )}
    >
      <Loader2 className="size-5 animate-spin" />
    </div>
  )
}
