import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import type { Stage, StageStatus, StageType } from '@/shared/lib/types'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Textarea } from '@/shared/ui/textarea'
import { MAX_STAGES, newStage, STAGE_STATUS_META, STAGE_STATUS_OPTIONS, STAGE_TYPE_LABELS, STAGE_TYPE_OPTIONS } from '../constants'

interface StagesEditorProps {
  stages: Stage[]
  onChange: (stages: Stage[]) => void
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      {children}
    </label>
  )
}

export function StagesEditor({ stages, onChange }: StagesEditorProps) {
  function update(index: number, patch: Partial<Stage>) {
    onChange(stages.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  function move(index: number, delta: -1 | 1) {
    const next = [...stages]
    const [item] = next.splice(index, 1)
    next.splice(index + delta, 0, item)
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-3">
      {stages.map((stage, index) => (
        <div key={stage.id} className="flex flex-col gap-3 rounded-lg border p-3">
          <div className="flex items-center gap-1">
            <span className="mr-auto text-sm font-semibold">Etapa {index + 1}</span>
            <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => move(index, -1)} aria-label="Mover para cima">
              <ArrowUp />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={index === stages.length - 1}
              onClick={() => move(index, 1)}
              aria-label="Mover para baixo"
            >
              <ArrowDown />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={stages.length === 1}
              onClick={() => onChange(stages.filter((_, i) => i !== index))}
              aria-label="Remover etapa"
            >
              <Trash2 />
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Labeled label="Tipo">
              <Select value={stage.type} onValueChange={(v) => update(index, { type: v as StageType })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGE_TYPE_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {STAGE_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Labeled>
            <Labeled label={stage.type === 'outro' ? 'Nome da etapa' : 'Nome (opcional)'}>
              <Input
                value={stage.title ?? ''}
                onChange={(e) => update(index, { title: e.target.value || null })}
                placeholder={stage.type === 'outro' ? 'Ex.: Teste de pressão' : STAGE_TYPE_LABELS[stage.type]}
                required={stage.type === 'outro'}
                maxLength={80}
              />
            </Labeled>
            <Labeled label="Status">
              <Select value={stage.status} onValueChange={(v) => update(index, { status: v as StageStatus })}>
                <SelectTrigger className="w-full">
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
            </Labeled>
            <div className="grid grid-cols-2 gap-2">
              <Labeled label="Início">
                <Input
                  type="date"
                  value={stage.start_date ?? ''}
                  max={stage.end_date ?? undefined}
                  onChange={(e) => update(index, { start_date: e.target.value || null })}
                />
              </Labeled>
              <Labeled label="Fim">
                <Input
                  type="date"
                  value={stage.end_date ?? ''}
                  min={stage.start_date ?? undefined}
                  onChange={(e) => update(index, { end_date: e.target.value || null })}
                />
              </Labeled>
            </div>
          </div>

          <Labeled label="Observação (aparece para os moradores)">
            <Textarea
              rows={2}
              value={stage.note ?? ''}
              onChange={(e) => update(index, { note: e.target.value || null })}
              placeholder="Ex.: 2 de 3 orçamentos recebidos"
              maxLength={500}
            />
          </Labeled>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        className="self-start"
        disabled={stages.length >= MAX_STAGES}
        onClick={() => onChange([...stages, newStage()])}
      >
        <Plus />
        Adicionar etapa
      </Button>
    </div>
  )
}
