import { useState, useRef } from 'react'
import { ImagePlus } from 'lucide-react'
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

interface CreatePostProps {
  open: boolean
  onClose: () => void
  onSubmit: (imageUrl: string, caption: string) => void
}

export function CreatePost({ open, onClose, onSubmit }: CreatePostProps) {
  const [caption, setCaption] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => setImageUrl(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleSubmit = () => {
    if (!imageUrl.trim()) return
    onSubmit(imageUrl, caption.trim())
    setCaption('')
    setImageUrl('')
    onClose()
  }

  const handleClose = () => {
    setCaption('')
    setImageUrl('')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent onClose={handleClose}>
        <DialogHeader>
          <DialogTitle>Nouvelle publication</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Image</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFile}
            />
            {imageUrl ? (
              <div className="mt-2 relative">
                <img src={imageUrl} alt="Aperçu" className="w-full max-h-64 object-contain rounded-lg border border-border" />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-2"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Changer l'image
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 flex items-center justify-center gap-2 w-full h-32 border border-dashed border-border rounded-lg bg-muted/30 hover:bg-muted/50 text-muted-foreground"
              >
                <ImagePlus className="size-8" /> Choisir une image
              </button>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="caption">Légende</Label>
            <Input
              id="caption"
              placeholder="Écrivez une légende..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Annuler</Button>
          <Button onClick={handleSubmit} disabled={!imageUrl}>
            Publier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
