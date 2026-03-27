import type { Comment as CommentType } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog'
import { Input } from '../ui/input'
import { Button } from '../ui/button'

interface CommentListProps {
  open: boolean
  onClose: () => void
  comments: CommentType[]
  newComment: string
  onNewCommentChange: (v: string) => void
  onAddComment: () => void
}

export function CommentList({
  open,
  onClose,
  comments,
  newComment,
  onNewCommentChange,
  onAddComment,
}: CommentListProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent onClose={onClose} className="max-w-[min(90vw,28rem)] min-w-0 overflow-hidden">
        <DialogHeader>
          <DialogTitle>Commentaires</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 max-h-80 overflow-y-auto overflow-x-hidden min-w-0 w-full">
          {comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun commentaire.</p>
          ) : (
            <ul className="space-y-3 list-none p-0 m-0 min-w-0">
              {comments.map((c) => (
                <li key={c.id} className="flex gap-2 min-w-0">
                  <span className="font-semibold text-sm shrink-0">
                    {c.user?.username ?? 'Utilisateur'}:
                  </span>
                  <span className="text-sm text-foreground min-w-0 break-words break-all">
                    {c.content}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex gap-2 pt-2 border-t border-border">
          <Input
            placeholder="Ajouter un commentaire..."
            value={newComment}
            onChange={(e) => onNewCommentChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onAddComment()}
          />
          <Button onClick={onAddComment} disabled={!newComment.trim()}>
            Envoyer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
