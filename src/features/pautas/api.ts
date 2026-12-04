import { supabase } from '@/shared/lib/supabase'
import type { Json } from '@/shared/lib/database.types'
import type {
  CommentAuthor,
  Pauta,
  PautaComment,
  PautaEvent,
  PautaListItem,
  PautaRow,
  Stage,
} from '@/shared/lib/types'
import { STAGE_STATUS_OPTIONS, STAGE_TYPE_OPTIONS } from './constants'

export type PautaInput = Pick<Pauta, 'title' | 'category' | 'impact' | 'summary' | 'due_date' | 'stages'>

// The database validates stages; this only narrows the Json type and drops anything malformed.
function normalizeStages(raw: Json): Stage[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return []
    const s = item as Record<string, Json | undefined>
    if (typeof s.id !== 'string' || !STAGE_TYPE_OPTIONS.includes(s.type as Stage['type'])) return []
    const str = (v: Json | undefined) => (typeof v === 'string' && v !== '' ? v : null)
    return [
      {
        id: s.id,
        type: s.type as Stage['type'],
        title: str(s.title),
        status: STAGE_STATUS_OPTIONS.includes(s.status as Stage['status']) ? (s.status as Stage['status']) : 'waiting',
        start_date: str(s.start_date),
        end_date: str(s.end_date),
        note: str(s.note),
      },
    ]
  })
}

function toPauta(row: PautaRow): Pauta {
  return { ...row, stages: normalizeStages(row.stages) }
}

const toJson = (stages: Stage[]) => stages as unknown as NonNullable<Json>

export async function fetchPautas(): Promise<PautaListItem[]> {
  const { data, error } = await supabase
    .from('pautas')
    .select('*, comment_count:pauta_comments(count), official_count:pauta_comments(count)')
    .eq('official_count.is_official_opinion', true)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(({ comment_count, official_count, ...row }) => ({
    ...toPauta(row as PautaRow),
    comment_count: (comment_count as { count: number }[])[0]?.count ?? 0,
    official_count: (official_count as { count: number }[])[0]?.count ?? 0,
  }))
}

export async function fetchPauta(id: string): Promise<Pauta | null> {
  const { data, error } = await supabase.from('pautas').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data ? toPauta(data) : null
}

export async function createPauta(input: PautaInput): Promise<Pauta> {
  const { data, error } = await supabase
    .from('pautas')
    .insert({ ...input, stages: toJson(input.stages) })
    .select('*')
    .single()
  if (error) throw error
  return toPauta(data)
}

export async function updatePauta(id: string, input: PautaInput): Promise<Pauta> {
  const { data, error } = await supabase
    .from('pautas')
    .update({ ...input, stages: toJson(input.stages) })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return toPauta(data)
}

export async function deletePauta(id: string): Promise<void> {
  const { error } = await supabase.from('pautas').delete().eq('id', id)
  if (error) throw error
}

export async function fetchRecentEvents(limit = 8): Promise<PautaEvent[]> {
  const { data, error } = await supabase
    .from('pauta_events')
    .select('*, pauta:pautas(id, title, category)')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

const COMMENT_COLUMNS =
  'id, pauta_id, user_id, content, is_official_opinion, created_at, author:profiles(full_name, role, unit_members(unit:units(label)))'

interface RawAuthor {
  full_name: string
  role: CommentAuthor['role']
  unit_members: { unit: { label: string } | null }[]
}

type RawComment = Omit<PautaComment, 'author'> & { author: RawAuthor | null }

function toComment({ author, ...rest }: RawComment): PautaComment {
  return {
    ...rest,
    author: author && {
      full_name: author.full_name,
      role: author.role,
      units: author.unit_members
        .map((m) => m.unit?.label)
        .filter((label): label is string => Boolean(label))
        .sort(),
    },
  }
}

export async function fetchComments(pautaId: string): Promise<PautaComment[]> {
  const { data, error } = await supabase
    .from('pauta_comments')
    .select(COMMENT_COLUMNS)
    .eq('pauta_id', pautaId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(toComment)
}

export async function addComment(pautaId: string, content: string, isOfficial: boolean): Promise<PautaComment> {
  const { data, error } = await supabase
    .from('pauta_comments')
    .insert({ pauta_id: pautaId, content, is_official_opinion: isOfficial })
    .select(COMMENT_COLUMNS)
    .single()
  if (error) throw error
  return toComment(data)
}

export async function deleteComment(id: string): Promise<void> {
  const { error } = await supabase.from('pauta_comments').delete().eq('id', id)
  if (error) throw error
}
