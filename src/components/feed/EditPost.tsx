import { useState, useEffect } from 'react'
import type { FeedPost } from '@/types'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../ui/dialog'

interface EditPostProps {
  post: FeedPost | null
  open: boolean
  onClose: () => void
  onSave: (postId: string, caption: string) => void
}

export function EditPost({ post, open, onClose, onSave }: EditPostProps) {
  const [caption, setCaption] = useState('')

  useEffect(() => {
    if (post) setCaption(post.caption ?? '')
  }, [post])

  const handleSave = () => {
    if (!post) return
    onSave(post.id, caption.trim())
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent onClose={onClose}>
        <DialogHeader>
          <DialogTitle>Modifier la publication</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-caption">Légende</Label>
            <Input
              id="edit-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={handleSave}>Enregistrer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
