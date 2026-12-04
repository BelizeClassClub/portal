import { useEffect, useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import type { Pauta, PautaCategory, PautaStatus, StageKey, Stages, StageStatus } from '@/shared/lib/types'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Textarea } from '@/shared/ui/textarea'
import { createPauta, deletePauta, updatePauta, type PautaInput } from '../api'
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  defaultStages,
  STAGE_KEYS,
  STAGE_LABELS,
  STAGE_STATUS_META,
  STAGE_STATUS_OPTIONS,
  STATUS_META,
  STATUS_OPTIONS,
} from '../constants'

interface PautaFormDialogProps {
  open: boolean
  pauta: Pauta | null
  onOpenChange: (open: boolean) => void
  onSaved: (pauta: Pauta) => void
  onDeleted: (id: string) => void
}

interface FormState {
  title: string
  category: PautaCategory | ''
  status: PautaStatus
  due_date: string
  summary: string
  impact: string
  stages: Stages
}

function initialState(pauta: Pauta | null): FormState {
  return {
    title: pauta?.title ?? '',
    category: pauta?.category ?? '',
    status: pauta?.status ?? 'planejamento',
    due_date: pauta?.due_date ?? '',
    summary: pauta?.summary ?? '',
    impact: pauta?.impact ?? '',
    stages: pauta ? structuredClone(pauta.stages) : defaultStages(),
  }
}

export function PautaFormDialog({ open, pauta, onOpenChange, onSaved, onDeleted }: PautaFormDialogProps) {
  const [form, setForm] = useState<FormState>(() => initialState(pauta))
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isEdit = pauta !== null

  useEffect(() => {
    if (open) setForm(initialState(pauta))
  }, [open, pauta])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function setStage(key: StageKey, field: 'status' | 'start_date' | 'end_date', value: string) {
    setForm((prev) => ({
      ...prev,
      stages: {
        ...prev.stages,
        [key]: {
          ...prev.stages[key],
          [field]: field === 'status' ? (value as StageStatus) : value || null,
        },
      },
    }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!form.category) {
      toast.error('Escolha uma categoria.')
      return
    }
    const input: PautaInput = {
      title: form.title.trim(),
      category: form.category,
      status: form.status,
      due_date: form.due_date || null,
      summary: form.summary.trim(),
      impact: form.impact.trim(),
      stages: form.stages,
    }
    setSaving(true)
    try {
      const saved = pauta ? await updatePauta(pauta.id, input) : await createPauta(input)
      toast.success(isEdit ? 'Pauta atualizada.' : 'Pauta criada.')
      onSaved(saved)
      onOpenChange(false)
    } catch {
      toast.error('Não foi possível salvar a pauta.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!pauta) return
    try {
      await deletePauta(pauta.id)
      toast.success('Pauta excluída.')
      setConfirmDelete(false)
      onOpenChange(false)
      onDeleted(pauta.id)
    } catch {
      toast.error('Não foi possível excluir a pauta.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar pauta' : 'Nova pauta'}</DialogTitle>
          <DialogDescription>Informações visíveis para todos os moradores.</DialogDescription>
        </DialogHeader>

        <form id="pauta-form" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="pauta_title">Título</FieldLabel>
              <Input
                id="pauta_title"
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                required
                minLength={3}
                maxLength={200}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel>Categoria</FieldLabel>
                <Select value={form.category} onValueChange={(v) => set('category', v as PautaCategory)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {CATEGORY_META[c].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Status</FieldLabel>
                <Select value={form.status} onValueChange={(v) => set('status', v as PautaStatus)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_META[s].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="pauta_due">Prazo</FieldLabel>
                <Input
                  id="pauta_due"
                  type="date"
                  value={form.due_date}
                  onChange={(e) => set('due_date', e.target.value)}
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="pauta_summary">Resumo</FieldLabel>
              <Textarea
                id="pauta_summary"
                value={form.summary}
                onChange={(e) => set('summary', e.target.value)}
                rows={3}
                maxLength={5000}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="pauta_impact">Impacto</FieldLabel>
              <Textarea
                id="pauta_impact"
                value={form.impact}
                onChange={(e) => set('impact', e.target.value)}
                rows={2}
                maxLength={5000}
              />
            </Field>

            <FieldSet>
              <FieldLegend variant="label">Etapas</FieldLegend>
              <div className="grid gap-3 sm:grid-cols-3">
                {STAGE_KEYS.map((key, index) => (
                  <div key={key} className="flex flex-col gap-2 rounded-lg border p-3">
                    <span className="text-sm font-semibold">
                      {index + 1}. {STAGE_LABELS[key]}
                    </span>
                    <Select value={form.stages[key].status} onValueChange={(v) => setStage(key, 'status', v)}>
                      <SelectTrigger className="w-full" aria-label={`Status de ${STAGE_LABELS[key]}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STAGE_STATUS_OPTIONS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {STAGE_STATUS_META[s].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                      Início
                      <Input
                        type="date"
                        value={form.stages[key].start_date ?? ''}
                        onChange={(e) => setStage(key, 'start_date', e.target.value)}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                      Fim
                      <Input
                        type="date"
                        value={form.stages[key].end_date ?? ''}
                        onChange={(e) => setStage(key, 'end_date', e.target.value)}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </FieldSet>
          </FieldGroup>
        </form>

        <DialogFooter className="sm:justify-between">
          {isEdit ? (
            <Button type="button" variant="destructive" onClick={() => setConfirmDelete(true)}>
              <Trash2 />
              Excluir
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="pauta-form" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </DialogFooter>

        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Excluir pauta?"
          description="A pauta e todos os comentários serão apagados permanentemente."
          confirmLabel="Excluir"
          onConfirm={handleDelete}
        />
      </DialogContent>
    </Dialog>
  )
}
