import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/shared/lib/supabase'
import type { Member, UserRole } from '@/shared/lib/types'

export interface MemberPayload {
  full_name: string
  email: string
  role?: UserRole
  units: string[]
}

export interface ImportResult {
  email: string
  status: 'created' | 'updated' | 'error'
  units?: string[]
  message?: string
}

export const IMPORT_BATCH_SIZE = 20

export async function listMembers(): Promise<Member[]> {
  const { data, error } = await supabase.rpc('admin_list_members')
  if (error) throw error
  return data
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('admin-members', { body })
  if (error) {
    let message = 'Erro inesperado.'
    if (error instanceof FunctionsHttpError) {
      const payload = (await error.context.json().catch(() => null)) as { error?: string } | null
      message = payload?.error ?? message
    }
    throw new Error(message)
  }
  return data as T
}

export function createMember(member: MemberPayload) {
  return invoke<ImportResult>({ action: 'create', member })
}

export function updateMember(member: { user_id: string; full_name: string; role: UserRole; units: string[] }) {
  return invoke<{ units: string[]; deactivated: boolean }>({ action: 'update', member })
}

export function setMemberActive(userId: string, active: boolean) {
  return invoke<{ active: boolean }>({ action: 'set_active', user_id: userId, active })
}

export async function importMembers(rows: MemberPayload[]): Promise<ImportResult[]> {
  const { results } = await invoke<{ results: ImportResult[] }>({ action: 'import', rows })
  return results
}
