import { useCallback, useEffect, useMemo, useState } from 'react'
import { Building, FileSpreadsheet, Pencil, Search, UserCheck, UserPlus, Users, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { PageHeader } from '@/shared/components/PageHeader'
import { ROLE_LABELS } from '@/shared/lib/labels'
import type { Member } from '@/shared/lib/types'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent } from '@/shared/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/shared/ui/empty'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { listMembers, setMemberActive } from './api'
import { ImportMembersDialog } from './components/ImportMembersDialog'
import { MemberFormDialog } from './components/MemberFormDialog'

type StatusFilter = 'active' | 'inactive' | 'all'

export function MembersPage() {
  const { session } = useAuth()
  const [members, setMembers] = useState<Member[] | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Member | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [deactivating, setDeactivating] = useState<Member | null>(null)

  const load = useCallback(async () => {
    try {
      setMembers(await listMembers())
    } catch {
      toast.error('Não foi possível carregar os moradores.')
      setMembers([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const stats = useMemo(() => {
    const list = members ?? []
    const active = list.filter((m) => m.active)
    return {
      active: active.length,
      inactive: list.length - active.length,
      units: new Set(active.flatMap((m) => m.units)).size,
    }
  }, [members])

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (members ?? [])
      .filter((m) => statusFilter === 'all' || (statusFilter === 'active' ? m.active : !m.active))
      .filter((m) => !term || `${m.full_name} ${m.email} ${m.units.join(' ')}`.toLowerCase().includes(term))
  }, [members, query, statusFilter])

  function openForm(member: Member | null) {
    setEditing(member)
    setFormOpen(true)
  }

  async function changeActive(member: Member, active: boolean) {
    try {
      await setMemberActive(member.id, active)
      toast.success(active ? 'Acesso reativado.' : 'Acesso desativado.')
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível alterar o acesso.')
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        title="Gestão de Moradores"
        description="Somente a administração cadastra moradores. Quem sai do condomínio deve ser desativado."
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet />
              Importar planilha
            </Button>
            <Button onClick={() => openForm(null)}>
              <UserPlus />
              Novo morador
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Moradores ativos', value: stats.active, icon: Users },
          { label: 'Unidades com cadastro', value: stats.units, icon: Building },
          { label: 'Desativados', value: stats.inactive, icon: UserX },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} size="sm">
            <CardContent className="flex items-center gap-3">
              <Icon className="size-4 text-muted-foreground" />
              <div className="flex flex-col">
                <span className="text-xl font-semibold tabular-nums">{value}</span>
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, e-mail ou unidade"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
            aria-label="Buscar moradores"
          />
        </div>
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <TabsList>
            <TabsTrigger value="active">Ativos</TabsTrigger>
            <TabsTrigger value="inactive">Desativados</TabsTrigger>
            <TabsTrigger value="all">Todos</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {members === null ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Users />
            </EmptyMedia>
            <EmptyTitle>{members.length <= 1 ? 'Nenhum morador cadastrado ainda' : 'Ninguém encontrado'}</EmptyTitle>
            <EmptyDescription>
              {members.length <= 1
                ? 'Importe a planilha de moradores ou cadastre um por um.'
                : 'Ajuste a busca ou o filtro.'}
            </EmptyDescription>
          </EmptyHeader>
          {members.length <= 1 && (
            <EmptyContent>
              <Button onClick={() => setImportOpen(true)}>
                <FileSpreadsheet />
                Importar planilha
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Unidades</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((member) => {
                const isSelf = member.id === session?.user.id
                return (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {member.full_name || '-'}
                          {isSelf && <span className="ml-1 text-xs text-muted-foreground">(você)</span>}
                        </span>
                        <span className="text-xs text-muted-foreground">{member.email}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {member.units.length > 0 ? (
                          member.units.map((unit) => (
                            <Badge key={unit} variant="outline">
                              {unit}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">Sem unidade</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{ROLE_LABELS[member.role]}</TableCell>
                    <TableCell>
                      {member.active ? (
                        <Badge className="bg-emerald-100 text-emerald-800">Ativo</Badge>
                      ) : (
                        <Badge variant="secondary">Desativado</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openForm(member)}>
                          <Pencil />
                          Editar
                        </Button>
                        {member.active ? (
                          <Button variant="ghost" size="sm" disabled={isSelf} onClick={() => setDeactivating(member)}>
                            <UserX />
                            Desativar
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => void changeActive(member, true)}>
                            <UserCheck />
                            Reativar
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <MemberFormDialog
        open={formOpen}
        member={editing}
        isSelf={editing?.id === session?.user.id}
        onOpenChange={setFormOpen}
        onSaved={() => void load()}
      />
      <ImportMembersDialog open={importOpen} onOpenChange={setImportOpen} onImported={() => void load()} />
      <ConfirmDialog
        open={deactivating !== null}
        onOpenChange={(open) => !open && setDeactivating(null)}
        title={`Desativar ${deactivating?.full_name ?? 'morador'}?`}
        description="A pessoa não conseguirá mais entrar no portal. Os comentários dela continuam no histórico e o acesso pode ser reativado depois."
        confirmLabel="Desativar"
        onConfirm={async () => {
          if (deactivating) await changeActive(deactivating, false)
          setDeactivating(null)
        }}
      />
    </div>
  )
}
