import type { Database } from './database.types'

type PublicSchema = Database['public']

export type UserRole = PublicSchema['Enums']['user_role']
export type PautaCategory = PublicSchema['Enums']['pauta_category']
export type PautaEventKind = PublicSchema['Enums']['pauta_event_kind']

export type Profile = PublicSchema['Tables']['profiles']['Row']

// Mirrors the catalog validated by public.is_valid_pauta_stages().
export type StageType = 'planejamento' | 'cotacao' | 'aprovacao' | 'execucao' | 'vistoria' | 'outro'
export type StageStatus = 'waiting' | 'working' | 'done'

export interface Stage {
  id: string
  type: StageType
  title: string | null
  status: StageStatus
  start_date: string | null
  end_date: string | null
  note: string | null
}

export type PautaRow = PublicSchema['Tables']['pautas']['Row']
export type Pauta = Omit<PautaRow, 'stages'> & { stages: Stage[] }

export type PautaListItem = Pauta & {
  comment_count: number
  official_count: number
}

export interface CommentAuthor {
  full_name: string
  role: UserRole
  units: string[]
}

export type PautaComment = PublicSchema['Tables']['pauta_comments']['Row'] & {
  author: CommentAuthor | null
}

export type PautaEvent = PublicSchema['Tables']['pauta_events']['Row'] & {
  pauta: Pick<Pauta, 'id' | 'title' | 'category'> | null
}

export type Member = PublicSchema['Functions']['admin_list_members']['Returns'][number]
