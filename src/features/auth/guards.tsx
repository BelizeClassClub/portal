import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { LogOut, ShieldAlert, UserX } from 'lucide-react'
import { PageLoader } from '@/shared/components/PageLoader'
import { Button } from '@/shared/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/shared/ui/empty'
import { useAuth } from './auth-context'

// Gate for the whole app: only signed-in, active members get past it.
export function RequireMember({ children }: { children: ReactNode }) {
  const { session, isActive, loading, signOut } = useAuth()
  if (loading) return <PageLoader fullScreen />
  if (!session) return <Navigate to="/login" replace />
  if (!isActive) {
    return (
      <Empty className="min-h-svh">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UserX />
          </EmptyMedia>
          <EmptyTitle>Acesso desativado</EmptyTitle>
          <EmptyDescription>
            Seu acesso ao portal não está ativo. Se você ainda mora no condomínio, procure a administração.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => void signOut()}>
            <LogOut />
            Sair
          </Button>
        </EmptyContent>
      </Empty>
    )
  }
  return children
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth()
  if (!isAdmin) {
    return (
      <Empty className="min-h-[50vh]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldAlert />
          </EmptyMedia>
          <EmptyTitle>Acesso restrito</EmptyTitle>
          <EmptyDescription>Esta área é exclusiva da administração do condomínio.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return children
}
