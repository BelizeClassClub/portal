// Admin-only member management. Creating users and banning them needs the service role,
// which must never reach the browser, so these operations live here.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

type Role = 'condomino' | 'conselho' | 'admin'

interface MemberInput {
  full_name: string
  email: string
  role?: Role
  units: string[]
}

interface ImportResult {
  email: string
  status: 'created' | 'updated' | 'error'
  units?: string[]
  message?: string
}

const ROLES: Role[] = ['condomino', 'conselho', 'admin']
const ALLOWED_ORIGINS = [
  'https://portal.belizeclassclub.com.br',
  'https://belizeclassclub.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]
const BAN_FOREVER = '876000h'
const MAX_IMPORT_ROWS = 50
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Keep in sync with src/shared/lib/units.ts and the units_label_check constraint.
const UNIT_RE = /^([1-9]|[12][0-9]|30)0[1-3]$/

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function json(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })
}

function serviceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY')
  if (!url || !key) throw new HttpError(500, 'Função sem credenciais do Supabase.')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

async function requireAdmin(db: SupabaseClient, req: Request): Promise<string> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) throw new HttpError(401, 'Sessão ausente.')
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'Sessão inválida.')
  const { data: profile } = await db.from('profiles').select('role, active').eq('id', data.user.id).maybeSingle()
  if (!profile?.active || profile.role !== 'admin') throw new HttpError(403, 'Apenas administradores.')
  return data.user.id
}

function normalizeUnits(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const units = new Set<string>()
  for (const token of raw.map((u) => String(u).trim()).filter(Boolean)) {
    const unit = token.replace(/\D/g, '').replace(/^0+/, '')
    if (!UNIT_RE.test(unit)) throw new HttpError(400, `Unidade inválida: ${token.slice(0, 30)}`)
    units.add(unit)
  }
  return [...units]
}

function parseMember(raw: unknown, { roleRequired }: { roleRequired: boolean }): MemberInput {
  const input = (raw ?? {}) as Record<string, unknown>
  const full_name = String(input.full_name ?? '').trim()
  const email = String(input.email ?? '').trim().toLowerCase()
  const role = input.role === undefined || input.role === null || input.role === '' ? undefined : (input.role as Role)
  const units = normalizeUnits(input.units)

  if (!full_name || full_name.length > 120) throw new HttpError(400, 'Nome inválido.')
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'E-mail inválido.')
  if (role !== undefined && !ROLES.includes(role)) throw new HttpError(400, 'Cargo inválido.')
  if (roleRequired && role === undefined) throw new HttpError(400, 'Cargo obrigatório.')
  if (units.length === 0 && role !== 'admin') throw new HttpError(400, 'Informe ao menos uma unidade.')
  return { full_name, email, role, units }
}

async function setBan(db: SupabaseClient, userId: string, active: boolean): Promise<void> {
  const { error } = await db.auth.admin.updateUserById(userId, { ban_duration: active ? 'none' : BAN_FOREVER })
  if (error) throw new HttpError(500, 'Falha ao atualizar o acesso do usuário.')
}

async function setUnits(db: SupabaseClient, userId: string, units: string[], merge: boolean): Promise<string[]> {
  const { data, error } = await db.rpc('set_member_units', { p_user_id: userId, p_labels: units, p_merge: merge })
  if (error) throw new HttpError(500, 'Falha ao vincular unidades.')
  return (data as string[]) ?? []
}

async function findUserId(db: SupabaseClient, email: string): Promise<string | null> {
  const { data, error } = await db.rpc('member_id_by_email', { p_email: email })
  if (error) throw new HttpError(500, 'Falha ao consultar e-mail.')
  return (data as string | null) ?? null
}

// mode "create" rejects existing e-mails; "import" merges units into existing members and reactivates them.
async function saveMember(
  db: SupabaseClient,
  callerId: string,
  member: MemberInput,
  mode: 'create' | 'import',
): Promise<ImportResult> {
  let userId = await findUserId(db, member.email)
  const existed = userId !== null

  if (existed && mode === 'create') throw new HttpError(409, 'E-mail já cadastrado.')

  if (!userId) {
    const { data, error } = await db.auth.admin.createUser({
      email: member.email,
      email_confirm: true,
      user_metadata: { full_name: member.full_name },
    })
    if (error || !data.user) throw new HttpError(500, 'Falha ao criar usuário.')
    userId = data.user.id
  }

  const units = await setUnits(db, userId, member.units, mode === 'import')
  const patch: Record<string, unknown> = { full_name: member.full_name, active: true }
  // Never let a spreadsheet row demote the admin running the import.
  if (member.role && userId !== callerId) patch.role = member.role
  const { error } = await db.from('profiles').update(patch).eq('id', userId)
  if (error) throw new HttpError(500, 'Falha ao salvar perfil.')
  if (existed) await setBan(db, userId, true)

  return { email: member.email, status: existed ? 'updated' : 'created', units }
}

async function updateMember(db: SupabaseClient, callerId: string, raw: Record<string, unknown>) {
  const userId = String(raw.user_id ?? '')
  const role = raw.role as Role
  const full_name = String(raw.full_name ?? '').trim()
  const units = normalizeUnits(raw.units)

  if (!userId) throw new HttpError(400, 'Usuário não informado.')
  if (!full_name || full_name.length > 120) throw new HttpError(400, 'Nome inválido.')
  if (!ROLES.includes(role)) throw new HttpError(400, 'Cargo inválido.')
  if (userId === callerId && role !== 'admin') throw new HttpError(400, 'Você não pode remover seu próprio acesso de admin.')

  const finalUnits = await setUnits(db, userId, units, false)
  // Non-admins without any unit lose access; admins (e.g. the system maintainer) do not need one.
  const active = finalUnits.length > 0 || role === 'admin'
  const patch: Record<string, unknown> = { full_name, role }
  if (!active) patch.active = false
  const { error } = await db.from('profiles').update(patch).eq('id', userId)
  if (error) throw new HttpError(500, 'Falha ao salvar perfil.')
  if (!active) await setBan(db, userId, false)

  return { units: finalUnits, deactivated: !active }
}

async function setActive(db: SupabaseClient, callerId: string, raw: Record<string, unknown>) {
  const userId = String(raw.user_id ?? '')
  const active = raw.active === true
  if (!userId) throw new HttpError(400, 'Usuário não informado.')
  if (userId === callerId && !active) throw new HttpError(400, 'Você não pode desativar a si mesmo.')

  if (active) {
    const { data: profile } = await db.from('profiles').select('role').eq('id', userId).maybeSingle()
    const { count } = await db.from('unit_members').select('id', { count: 'exact', head: true }).eq('user_id', userId)
    if (profile?.role !== 'admin' && !count) throw new HttpError(400, 'Vincule uma unidade antes de reativar.')
  }

  const { error } = await db.from('profiles').update({ active }).eq('id', userId)
  if (error) throw new HttpError(500, 'Falha ao salvar perfil.')
  await setBan(db, userId, active)
  return { active }
}

async function importMembers(db: SupabaseClient, callerId: string, rows: unknown): Promise<ImportResult[]> {
  if (!Array.isArray(rows) || rows.length === 0) throw new HttpError(400, 'Nenhuma linha para importar.')
  if (rows.length > MAX_IMPORT_ROWS) throw new HttpError(400, `Envie no máximo ${MAX_IMPORT_ROWS} linhas por vez.`)

  const results: ImportResult[] = []
  for (const row of rows) {
    const email = String((row as Record<string, unknown>)?.email ?? '')
    try {
      results.push(await saveMember(db, callerId, parseMember(row, { roleRequired: false }), 'import'))
    } catch (err) {
      results.push({ email, status: 'error', message: err instanceof HttpError ? err.message : 'Erro inesperado.' })
    }
  }
  return results
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get('origin'))
  if (req.method === 'OPTIONS') return new Response('ok', { headers })
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405, headers)

  try {
    const db = serviceClient()
    const callerId = await requireAdmin(db, req)
    const body = (await req.json()) as Record<string, unknown>

    switch (body.action) {
      case 'create':
        return json(await saveMember(db, callerId, parseMember(body.member, { roleRequired: true }), 'create'), 200, headers)
      case 'import':
        return json({ results: await importMembers(db, callerId, body.rows) }, 200, headers)
      case 'update':
        return json(await updateMember(db, callerId, (body.member ?? {}) as Record<string, unknown>), 200, headers)
      case 'set_active':
        return json(await setActive(db, callerId, body), 200, headers)
      default:
        return json({ error: 'Ação desconhecida.' }, 400, headers)
    }
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status, headers)
    console.error(err)
    return json({ error: 'Erro inesperado.' }, 500, headers)
  }
})
