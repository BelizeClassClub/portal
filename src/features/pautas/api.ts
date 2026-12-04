import { supabase } from '@/shared/lib/supabase'
import type { Json } from '@/shared/lib/database.types'
import type { CommentAuthor, Pauta, PautaComment, PautaRow, Stage, StageKey, Stages } from '@/shared/lib/types'
import { defaultStages, STAGE_KEYS, STAGE_STATUS_OPTIONS } from './constants'

export type PautaInput = Pick<Pauta, 'title' | 'category' | 'status' | 'impact' | 'summary' | 'due_date' | 'stages'>

function normalizeStages(raw: Json): Stages {
  const stages = defaultStages()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return stages
  for (const key of STAGE_KEYS) {
    const value = (raw as Record<string, Partial<Stage> | undefined>)[key]
    if (!value) continue
    stages[key as StageKey] = {
      status: STAGE_STATUS_OPTIONS.includes(value.status as Stage['status']) ? (value.status as Stage['status']) : 'waiting',
      start_date: value.start_date ?? null,
      end_date: value.end_date ?? null,
    }
  }
  return stages
}

function toPauta(row: PautaRow): Pauta {
  return { ...row, stages: normalizeStages(row.stages) }
}

export async function fetchPautas(): Promise<Pauta[]> {
  const { data, error } = await supabase.from('pautas').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data.map(toPauta)
}

export async function createPauta(input: PautaInput): Promise<Pauta> {
  const { data, error } = await supabase
    .from('pautas')
    .insert({ ...input, stages: input.stages as unknown as NonNullable<Json> })
    .select('*')
    .single()
  if (error) throw error
  return toPauta(data)
}

export async function updatePauta(id: string, input: PautaInput): Promise<Pauta> {
  const { data, error } = await supabase
    .from('pautas')
    .update({ ...input, stages: input.stages as unknown as NonNullable<Json> })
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
    .order('created_at', { ascending: true })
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
