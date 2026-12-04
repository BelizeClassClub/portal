import { useEffect, useState, type FormEvent } from 'react'
import { BadgeCheck, MessageSquare, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { formatDateTime } from '@/shared/lib/dates'
import { ROLE_LABELS } from '@/shared/lib/labels'
import type { PautaComment } from '@/shared/lib/types'
import { cn } from '@/shared/lib/utils'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Skeleton } from '@/shared/ui/skeleton'
import { Switch } from '@/shared/ui/switch'
import { Textarea } from '@/shared/ui/textarea'
import { addComment, deleteComment, fetchComments } from '../api'

export function PautaComments({ pautaId }: { pautaId: string }) {
  const { session, isAdmin, isBoard } = useAuth()
  const [comments, setComments] = useState<PautaComment[] | null>(null)
  const [content, setContent] = useState('')
  const [official, setOfficial] = useState(false)
  const [sending, setSending] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<PautaComment | null>(null)

  useEffect(() => {
    let cancelled = false
    setComments(null)
    fetchComments(pautaId)
      .then((data) => !cancelled && setComments(data))
      .catch(() => !cancelled && setComments([]))
    return () => {
      cancelled = true
    }
  }, [pautaId])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const text = content.trim()
    if (!text) return
    setSending(true)
    try {
      const created = await addComment(pautaId, text, isBoard && official)
      setComments((prev) => [...(prev ?? []), created])
      setContent('')
      setOfficial(false)
    } catch {
      toast.error('Não foi possível publicar o comentário.')
    } finally {
      setSending(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    try {
      await deleteComment(pendingDelete.id)
      setComments((prev) => prev?.filter((c) => c.id !== pendingDelete.id) ?? null)
      toast.success('Comentário removido.')
    } catch {
      toast.error('Não foi possível remover o comentário.')
    } finally {
      setPendingDelete(null)
    }
  }

  const userId = session?.user.id

  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <MessageSquare className="size-4" />
        Comentários {comments && comments.length > 0 && <span className="text-muted-foreground">({comments.length})</span>}
      </h3>

      {comments === null ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : comments.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          Nenhum comentário ainda.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className={cn(
                'flex flex-col gap-1.5 rounded-lg border p-3',
                comment.is_official_opinion && 'border-amber-300 bg-amber-50/70',
              )}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="font-medium text-foreground">{comment.author?.full_name || 'Morador'}</span>
                {comment.author && comment.author.units.length > 0 && (
                  <span className="text-muted-foreground">{comment.author.units.join(', ')}</span>
                )}
                {comment.author && comment.author.role !== 'condomino' && (
                  <Badge variant="secondary">{ROLE_LABELS[comment.author.role]}</Badge>
                )}
                {comment.is_official_opinion && (
                  <Badge className="bg-amber-500 text-white">
                    <BadgeCheck />
                    Parecer oficial
                  </Badge>
                )}
                <span className="ml-auto text-muted-foreground">{formatDateTime(comment.created_at)}</span>
                {(comment.user_id === userId || isAdmin) && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setPendingDelete(comment)}
                    aria-label="Remover comentário"
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
              <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <Textarea
          placeholder="Escreva um comentário..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={5000}
          rows={3}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          {isBoard ? (
            <div className="flex items-center gap-2">
              <Switch id="official" checked={official} onCheckedChange={setOfficial} />
              <Label htmlFor="official" className="text-sm font-normal">
                Publicar como parecer oficial
              </Label>
            </div>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={sending || !content.trim()}>
            {sending ? 'Publicando...' : 'Comentar'}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Remover comentário?"
        description="O comentário será apagado permanentemente."
        confirmLabel="Remover"
        onConfirm={confirmDelete}
      />
    </section>
  )
}
