import { useMemo, useState, type ChangeEvent } from 'react'
import { CheckCircle2, Download, FileUp, XCircle } from 'lucide-react'
import { ROLE_LABELS } from '@/shared/lib/labels'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { Textarea } from '@/shared/ui/textarea'
import { IMPORT_BATCH_SIZE, importMembers, type ImportResult } from '../api'
import { downloadTemplate, parseSpreadsheet } from '../spreadsheet'

interface ImportMembersDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImported: () => void
}

type Phase = 'input' | 'running' | 'done'

export function ImportMembersDialog({ open, onOpenChange, onImported }: ImportMembersDialogProps) {
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<Phase>('input')
  const [processed, setProcessed] = useState(0)
  const [results, setResults] = useState<ImportResult[]>([])

  const rows = useMemo(() => parseSpreadsheet(text), [text])
  const validRows = rows.filter((r) => r.errors.length === 0)
  const invalidRows = rows.filter((r) => r.errors.length > 0)

  function reset() {
    setText('')
    setPhase('input')
    setProcessed(0)
    setResults([])
  }

  function handleOpenChange(next: boolean) {
    if (phase === 'running') return
    if (!next) {
      if (phase === 'done') onImported()
      reset()
    }
    onOpenChange(next)
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) setText(await file.text())
    event.target.value = ''
  }

  async function runImport() {
    setPhase('running')
    setProcessed(0)
    const all: ImportResult[] = []
    // Small batches keep each Edge Function call well under its time limit.
    for (let i = 0; i < validRows.length; i += IMPORT_BATCH_SIZE) {
      const batch = validRows.slice(i, i + IMPORT_BATCH_SIZE)
      try {
        all.push(
          ...(await importMembers(
            batch.map(({ full_name, email, units, role }) => ({ full_name, email, units, role })),
          )),
        )
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro inesperado.'
        all.push(...batch.map((r) => ({ email: r.email, status: 'error' as const, message })))
      }
      setProcessed(Math.min(i + batch.length, validRows.length))
      setResults([...all])
    }
    setPhase('done')
  }

  const created = results.filter((r) => r.status === 'created').length
  const updated = results.filter((r) => r.status === 'updated').length
  const failed = results.filter((r) => r.status === 'error')

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Importar moradores</DialogTitle>
          <DialogDescription>
            Colunas: nome, e-mail, unidades e cargo (opcional). Várias unidades na mesma célula separadas por
            vírgula. Quem já tem cadastro recebe as novas unidades e é reativado.
          </DialogDescription>
        </DialogHeader>

        {phase === 'input' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={downloadTemplate}>
                <Download />
                Baixar modelo
              </Button>
              <Button variant="outline" size="sm" asChild>
                <label className="cursor-pointer">
                  <FileUp />
                  Abrir arquivo CSV
                  <input type="file" accept=".csv,.tsv,.txt,text/csv" className="sr-only" onChange={handleFile} />
                </label>
              </Button>
            </div>
            <Textarea
              placeholder="Ou copie as linhas da planilha (Excel / Google Planilhas) e cole aqui"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              className="font-mono text-xs"
            />

            {rows.length > 0 && (
              <>
                <div className="flex flex-wrap gap-2 text-sm">
                  <Badge className="bg-emerald-100 text-emerald-800">{validRows.length} prontos</Badge>
                  {invalidRows.length > 0 && (
                    <Badge className="bg-red-100 text-red-700">{invalidRows.length} com erro (serão ignorados)</Badge>
                  )}
                </div>
                <div className="max-h-72 overflow-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-14">Linha</TableHead>
                        <TableHead>Nome</TableHead>
                        <TableHead>E-mail</TableHead>
                        <TableHead>Unidades</TableHead>
                        <TableHead>Cargo</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((row) => (
                        <TableRow key={`${row.lines[0]}-${row.email}`} className={row.errors.length ? 'bg-red-50' : ''}>
                          <TableCell className="text-muted-foreground">{row.lines.join(', ')}</TableCell>
                          <TableCell>
                            {row.full_name || '-'}
                            {row.errors.length > 0 && (
                              <span className="block text-xs text-red-700">{row.errors.join(' · ')}</span>
                            )}
                          </TableCell>
                          <TableCell>{row.email || '-'}</TableCell>
                          <TableCell>{row.units.join(', ') || '-'}</TableCell>
                          <TableCell>{ROLE_LABELS[row.role ?? 'condomino']}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </div>
        )}

        {phase !== 'input' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <span>{phase === 'running' ? 'Importando...' : 'Importação concluída'}</span>
                <span className="tabular-nums text-muted-foreground">
                  {processed} / {validRows.length}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${validRows.length ? (processed / validRows.length) * 100 : 0}%` }}
                />
              </div>
            </div>
            {phase === 'done' && (
              <>
                <div className="flex flex-wrap gap-2 text-sm">
                  <Badge className="bg-emerald-100 text-emerald-800">
                    <CheckCircle2 />
                    {created} criados
                  </Badge>
                  <Badge className="bg-blue-100 text-blue-700">{updated} atualizados</Badge>
                  {failed.length > 0 && (
                    <Badge className="bg-red-100 text-red-700">
                      <XCircle />
                      {failed.length} com erro
                    </Badge>
                  )}
                </div>
                {failed.length > 0 && (
                  <ul className="max-h-48 overflow-auto rounded-lg border p-3 text-sm">
                    {failed.map((r) => (
                      <li key={r.email}>
                        <strong>{r.email}</strong>: {r.message}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        )}

        <DialogFooter>
          {phase === 'input' ? (
            <>
              <Button variant="outline" onClick={() => handleOpenChange(false)}>
                Cancelar
              </Button>
              <Button onClick={() => void runImport()} disabled={validRows.length === 0}>
                Importar {validRows.length > 0 ? validRows.length : ''} moradores
              </Button>
            </>
          ) : (
            <Button onClick={() => handleOpenChange(false)} disabled={phase === 'running'}>
              Fechar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
