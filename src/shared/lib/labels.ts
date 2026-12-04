import type { UserRole } from './types'

export const ROLE_LABELS: Record<UserRole, string> = {
  condomino: 'Condômino',
  conselho: 'Conselho',
  admin: 'Administração',
}

export const ROLE_OPTIONS: UserRole[] = ['condomino', 'conselho', 'admin']
