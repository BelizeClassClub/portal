import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/shared/lib/supabase'
import { PageHeader } from '@/shared/components/PageHeader'
import { ROLE_LABELS } from '@/shared/lib/labels'
import { AppearanceSettings } from '@/shared/theme/AppearanceSettings'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent } from '@/shared/ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { useAuth } from './auth-context'

export function ProfilePage() {
  const { profile, session, units, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setFullName(profile?.full_name ?? '')
  }, [profile])

  if (!profile) return null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!profile) return
    setSaving(true)
    const { error } = await supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', profile.id)
    setSaving(false)
    if (error) {
      toast.error('Não foi possível salvar seu nome.')
      return
    }
    await refreshProfile()
    toast.success('Nome atualizado.')
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <PageHeader title="Meu perfil" description="Seus dados e a aparência do portal." />
      <Card>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>{session?.user.email}</span>
                <Badge variant="secondary">{ROLE_LABELS[profile.role]}</Badge>
              </div>
              <Field>
                <FieldLabel htmlFor="profile_name">Nome completo</FieldLabel>
                <Input
                  id="profile_name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  minLength={1}
                  maxLength={120}
                />
              </Field>
              <Field>
                <FieldTitle>Unidades</FieldTitle>
                <div className="flex flex-wrap gap-1.5">
                  {units.length > 0 ? (
                    units.map((unit) => (
                      <Badge key={unit} variant="outline">
                        {unit}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">Nenhuma unidade vinculada</span>
                  )}
                </div>
                <FieldDescription>Para alterar unidades ou e-mail, fale com a administração.</FieldDescription>
              </Field>
              <Button type="submit" disabled={saving || fullName.trim() === profile.full_name} className="self-start">
                {saving ? 'Salvando...' : 'Salvar'}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      <AppearanceSettings />
    </div>
  )
}
