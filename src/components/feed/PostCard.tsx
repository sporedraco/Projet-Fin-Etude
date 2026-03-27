import { Heart, MessageCircle, Send, MoreVertical, Bookmark, Flag, Trash2, Edit } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'
import { Card } from '../ui/card'
import { ImageWithFallback } from '../common/ImageWithFallback'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { getImageFullUrl } from '@/services/upload'
import type { FeedPost } from '@/types'

interface PostCardProps {
  post: FeedPost
  onLike: (postId: string) => void
  onSave: (postId: string) => void
  onDelete: (postId: string) => void
  onReport: (postId: string) => void
  onEdit: (postId: string) => void
  onOpenComments?: (postId: string) => void
  onAuthorClick?: (username: string) => void
  isOwnPost?: boolean
}

export function PostCard({
  post,
  onLike,
  onSave,
  onDelete,
  onReport,
  onEdit,
  onOpenComments,
  onAuthorClick,
  isOwnPost = false,
}: PostCardProps) {
  const handleAuthorClick = () => {
    if (onAuthorClick && post.author) onAuthorClick(post.author)
  }

  const handleShare = () => {
    const url = window.location.href
    const title = `Publication de ${post.author}`
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title, url }).catch(() => {
        navigator.clipboard?.writeText(url).then(() => toast.success('Lien copié'))
      })
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => toast.success('Lien copié'))
    } else {
      toast.success('Lien copié')
    }
  }

  return (
    <Card className="overflow-hidden w-full max-w-full min-w-0">
      <div className="p-3 md:p-4 flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={handleAuthorClick}
          className="flex items-center gap-3 min-w-0 flex-1 text-left outline-none rounded-md focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Voir le profil de ${post.author}`}
        >
          <Avatar className="h-9 w-9 md:h-10 md:w-10 shrink-0">
            <AvatarImage src={getImageFullUrl(post.authorAvatar)} alt={post.author} />
            <AvatarFallback>{post.author[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0 overflow-hidden">
            <p className="text-sm md:text-base truncate font-medium">{post.author}</p>
            <p className="text-muted-foreground text-xs md:text-sm truncate">{post.timestamp}</p>
          </div>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">Options</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onClick={() => onSave(post.id)}>
              <Bookmark className={`mr-2 h-4 w-4 ${post.saved ? 'fill-current' : ''}`} />
              {post.saved ? 'Retirer de sauvegardé' : 'Sauvegarder'}
            </DropdownMenuItem>
            {isOwnPost && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onEdit(post.id)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Modifier
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onDelete(post.id)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Supprimer
                </DropdownMenuItem>
              </>
            )}
            {!isOwnPost && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onReport(post.id)}
                  className="text-destructive focus:text-destructive"
                >
                  <Flag className="mr-2 h-4 w-4" />
                  Signaler
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {post.image ? (
        <div className="relative w-full max-w-[600px] mx-auto min-w-0 overflow-hidden bg-muted" style={{ aspectRatio: '1 / 1' }}>
          <ImageWithFallback
            src={getImageFullUrl(post.image)}
            alt={post.caption}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        </div>
      ) : null}

      <div className="p-3 md:p-4 space-y-2 md:space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1 md:gap-2 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onLike(post.id)}
              className="gap-2 h-9 px-2 md:px-3"
              aria-label="J'aime"
            >
              <Heart className={`h-5 w-5 ${post.liked ? 'fill-red-500 text-red-500' : ''}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenComments?.(post.id)}
              className="gap-2 h-9 px-2 md:px-3"
              aria-label="Commenter"
            >
              <MessageCircle className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShare}
              className="gap-2 h-9 px-2 md:px-3"
              aria-label="Partager"
            >
              <Send className="h-5 w-5" />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSave(post.id)}
            className="h-9 px-2 md:px-3"
          >
            <Bookmark className={`h-5 w-5 ${post.saved ? 'fill-current' : ''}`} />
          </Button>
        </div>
        <div className="min-w-0 overflow-hidden">
          <p className="text-caption">{post.likes} j&apos;aime</p>
          <p className="mt-2 text-body break-words">
            <span className="mr-2 font-semibold shrink-0">{post.author}</span>
            <span className="break-words">{post.caption}</span>
          </p>
          {(post.comments > 0 || onOpenComments) && (
            <button
              type="button"
              className="text-caption mt-2 hover:underline break-words text-left"
              onClick={() => onOpenComments?.(post.id)}
            >
              {post.comments > 0 ? `Voir les ${post.comments} commentaires` : 'Ajouter un commentaire'}
            </button>
          )}
        </div>
      </div>
    </Card>
  )
}
