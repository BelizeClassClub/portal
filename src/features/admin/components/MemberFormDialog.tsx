import { useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { ROLE_LABELS, ROLE_OPTIONS } from '@/shared/lib/labels'
import type { Member, UserRole } from '@/shared/lib/types'
import { parseUnitList } from '@/shared/lib/units'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { createMember, updateMember } from '../api'

interface MemberFormDialogProps {
  open: boolean
  member: Member | null
  isSelf: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function MemberFormDialog({ open, member, isSelf, onOpenChange, onSaved }: MemberFormDialogProps) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [units, setUnits] = useState('')
  const [role, setRole] = useState<UserRole>('condomino')
  const [saving, setSaving] = useState(false)
  const isEdit = member !== null

  useEffect(() => {
    if (!open) return
    setFullName(member?.full_name ?? '')
    setEmail(member?.email ?? '')
    setUnits(member?.units.join(', ') ?? '')
    setRole(member?.role ?? 'condomino')
  }, [open, member])

  const { units: unitList, invalid: invalidUnits } = parseUnitList(units)
  const losesAccess = member !== null && member.active && unitList.length === 0 && role !== 'admin'

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (invalidUnits.length > 0) return
    if (!isEdit && unitList.length === 0 && role !== 'admin') {
      toast.error('Informe ao menos uma unidade.')
      return
    }
    setSaving(true)
    try {
      if (member) {
        const result = await updateMember({ user_id: member.id, full_name: fullName.trim(), role, units: unitList })
        toast.success(result.deactivated ? 'Dados salvos. Sem unidade, o acesso foi desativado.' : 'Dados salvos.')
      } else {
        await createMember({ full_name: fullName.trim(), email: email.trim(), role, units: unitList })
        toast.success('Morador cadastrado. Ele já pode entrar com o e-mail informado.')
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível salvar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar morador' : 'Novo morador'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Altere nome, unidades e cargo. O e-mail é a identidade de acesso e não muda.'
              : 'A pessoa entra no portal com este e-mail, recebendo um código de acesso.'}
          </DialogDescription>
        </DialogHeader>
        <form id="member-form" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="member_name">Nome completo</FieldLabel>
              <Input
                id="member_name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={120}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="member_email">E-mail</FieldLabel>
              <Input
                id="member_email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isEdit}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="member_units">Unidades</FieldLabel>
              <Input
                id="member_units"
                placeholder="Ex.: 101, 1502"
                value={units}
                onChange={(e) => setUnits(e.target.value)}
                aria-invalid={invalidUnits.length > 0}
              />
              {invalidUnits.length > 0 ? (
                <FieldError>
                  Unidade inválida: {invalidUnits.join(', ')}. Use o número do apartamento, de 101 a 3003.
                </FieldError>
              ) : (
                <FieldDescription>Separe várias unidades por vírgula. Admins podem ficar sem unidade.</FieldDescription>
              )}
            </Field>
            <Field>
              <FieldLabel>Cargo</FieldLabel>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)} disabled={isSelf}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isSelf && <FieldDescription>Você não pode alterar o seu próprio cargo.</FieldDescription>}
            </Field>
            {losesAccess && (
              <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                Sem unidade vinculada, o acesso desta pessoa será desativado ao salvar.
              </p>
            )}
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="member-form" disabled={saving || invalidUnits.length > 0}>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
