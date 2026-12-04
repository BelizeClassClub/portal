import type { Database } from './database.types'

type PublicSchema = Database['public']

export type UserRole = PublicSchema['Enums']['user_role']
export type PautaCategory = PublicSchema['Enums']['pauta_category']
export type PautaStatus = PublicSchema['Enums']['pauta_status']

export type Profile = PublicSchema['Tables']['profiles']['Row']

export type StageKey = 'planejamento' | 'cotacao' | 'execucao'
export type StageStatus = 'waiting' | 'working' | 'done'

export interface Stage {
  status: StageStatus
  start_date: string | null
  end_date: string | null
}

export type Stages = Record<StageKey, Stage>

export type PautaRow = PublicSchema['Tables']['pautas']['Row']
export type Pauta = Omit<PautaRow, 'stages'> & { stages: Stages }

export interface CommentAuthor {
  full_name: string
  role: UserRole
  units: string[]
}

export type PautaComment = PublicSchema['Tables']['pauta_comments']['Row'] & {
  author: CommentAuthor | null
}

export type Member = PublicSchema['Functions']['admin_list_members']['Returns'][number]
