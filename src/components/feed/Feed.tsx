import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { ScrollArea } from '../ui/scroll-area'
import { Button } from '../ui/button'
import { Textarea } from '../ui/textarea'
import { Plus, Image as ImageIcon, X, Loader2 } from 'lucide-react'
import { PostCard } from './PostCard'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import type { FeedPost } from '@/types'
import type { Comment } from '@/types'
import { CommentList } from './CommentList'
import { getImageFullUrl } from '@/services/upload'

interface FeedProps {
  posts: FeedPost[]
  setPosts: React.Dispatch<React.SetStateAction<FeedPost[]>>
  onLoginRequired: () => void
  apiBase?: string
  token?: string | null
}

const generateMockPosts = (startId: number, count: number): FeedPost[] => {
  const authors = [
    { name: 'Marie Dupont', avatar: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=100&h=100&fit=crop' },
    { name: 'Lucas Bernard', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop' },
    { name: 'Chloé Moreau', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop' },
  ]
  const captions = ['Magnifique coucher de soleil', 'Moment de détente', 'Aventure en montagne']
  const images = [
    'https://images.unsplash.com/photo-1682687982501-1e58ab814714?w=800&h=800&fit=crop',
    'https://images.unsplash.com/photo-1682687220975-7b2df674d3ce?w=800&h=800&fit=crop',
  ]
  const out: FeedPost[] = []
  for (let i = 0; i < count; i++) {
    const id = startId + i
    const author = authors[id % authors.length]
    out.push({
      id: `generated-${id}`,
      author: author.name,
      authorAvatar: author.avatar,
      image: images[id % images.length],
      caption: captions[id % captions.length],
      likes: Math.floor(Math.random() * 300) + 10,
      comments: Math.floor(Math.random() * 50),
      timestamp: `Il y a ${id} heures`,
      liked: false,
      saved: false,
    })
  }
  return out
}

export function Feed({ posts, setPosts, onLoginRequired, apiBase, token }: FeedProps) {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const [newCaption, setNewCaption] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedImages, setSelectedImages] = useState<string[]>([])
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [creating, setCreating] = useState(false)
  const [postToDelete, setPostToDelete] = useState<string | null>(null)
  const [postToEdit, setPostToEdit] = useState<FeedPost | null>(null)
  const [editCaption, setEditCaption] = useState('')
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [displayedPosts, setDisplayedPosts] = useState<FeedPost[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const observerTarget = useRef<HTMLDivElement>(null)
  const POSTS_PER_PAGE = 10
  const [commentPostId, setCommentPostId] = useState<string | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')

  useEffect(() => {
    if (!commentPostId) return
    if (!apiBase || !token) {
      setComments([])
      return
    }
    let cancelled = false
    fetch(`${apiBase}/posts/${commentPostId}/comments`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (cancelled) return
        setComments(Array.isArray(data) ? data.map((c: { id: number; content: string; user?: { id: number; username: string }; created_at?: string }) => ({
          id: c.id,
          content: c.content,
          user_id: c.user?.id ?? 0,
          user: c.user ? { id: c.user.id, username: c.user.username, email: '' } : undefined,
          post_id: parseInt(commentPostId, 10),
          created_at: c.created_at ?? '',
        })) : [])
      })
      .catch(() => { if (!cancelled) setComments([]) })
    return () => { cancelled = true }
  }, [commentPostId, apiBase, token])

  useEffect(() => {
    if (apiBase) setDisplayedPosts([])
    else setDisplayedPosts([...posts, ...generateMockPosts(posts.length, POSTS_PER_PAGE)])
  }, [])

  useEffect(() => {
    if (apiBase) setDisplayedPosts([...posts])
    else if (posts.length > 0) {
      setDisplayedPosts((prev) => {
        const userPosts = posts.filter((p) => !p.id.startsWith('generated-'))
        const generated = prev.filter((p) => p.id.startsWith('generated-'))
        return [...userPosts, ...generated]
      })
    }
  }, [posts, apiBase])

  const loadMore = useCallback(() => {
    if (apiBase || isLoading || !hasMore) return
    setIsLoading(true)
    setTimeout(() => {
      setDisplayedPosts((prev) => [...prev, ...generateMockPosts(prev.length, POSTS_PER_PAGE)])
      setIsLoading(false)
      if (displayedPosts.length >= 50) setHasMore(false)
    }, 500)
  }, [apiBase, isLoading, hasMore, displayedPosts.length])

  useEffect(() => {
    const ob = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting && hasMore && !isLoading) loadMore() },
      { threshold: 0.1 },
    )
    const t = observerTarget.current
    if (t) ob.observe(t)
    return () => { if (t) ob.unobserve(t) }
  }, [loadMore, hasMore, isLoading])

  const handleLike = async (postId: string) => {
    if (!isAuthenticated) {
      onLoginRequired()
      return
    }
    if (apiBase && token) {
      const post = posts.find((p) => p.id === postId)
      const method = post?.liked ? 'DELETE' : 'POST'
      const res = await fetch(`${apiBase}/posts/${postId}/like`, { method, headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
      if (!res || !res.ok) return
      const data = await res.json().catch(() => ({}))
      const newLikes = typeof data.likes === 'number' ? data.likes : (post?.liked ? (post?.likes ?? 0) - 1 : (post?.likes ?? 0) + 1)
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, liked: !p.liked, likes: newLikes } : p)))
      setDisplayedPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, liked: !p.liked, likes: newLikes } : p)))
      return
    }
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p)))
    setDisplayedPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p)))
  }
  const handleSave = async (postId: string) => {
    if (!isAuthenticated) {
      onLoginRequired()
      return
    }
    if (apiBase && token) {
      const post = posts.find((p) => p.id === postId)
      const method = post?.saved ? 'DELETE' : 'POST'
      const res = await fetch(`${apiBase}/posts/${postId}/save`, { method, headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
      if (!res || !res.ok) return
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p)))
      setDisplayedPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p)))
      toast.success(post?.saved ? 'Retiré des sauvegardes' : 'Publication sauvegardée')
      return
    }
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p)))
    setDisplayedPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p)))
    toast.success('Publication sauvegardée')
  }
  const handleDeleteRequest = (postId: string) => setPostToDelete(postId)
  const handleDeleteConfirm = async () => {
    if (!postToDelete) return
    if (apiBase && token) {
      try {
        const res = await fetch(`${apiBase}/posts/${postToDelete}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) throw new Error('Suppression échouée')
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Erreur')
        return
      }
    }
    setPosts((prev) => prev.filter((p) => p.id !== postToDelete))
    setDisplayedPosts((prev) => prev.filter((p) => p.id !== postToDelete))
    toast.success('Publication supprimée')
    setPostToDelete(null)
  }
  const handleReport = () => toast.success('Publication signalée.')
  const handleOpenComments = (postId: string) => {
    if (apiBase && (!token || !isAuthenticated)) {
      onLoginRequired()
      return
    }
    setCommentPostId(postId)
  }
  const handleCloseComments = () => {
    setCommentPostId(null)
    setComments([])
    setNewComment('')
  }
  const handleAddComment = async () => {
    const content = newComment.trim()
    if (!content || !commentPostId) return
    if (apiBase && token) {
      try {
        const res = await fetch(`${apiBase}/posts/${commentPostId}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ content }),
        })
        if (!res.ok) throw new Error('Envoi échoué')
        const c = await res.json()
        setComments((prev) => [...prev, {
          id: c.id,
          content: c.content,
          user_id: c.user?.id ?? 0,
          user: c.user,
          post_id: parseInt(commentPostId, 10),
          created_at: c.created_at ?? '',
        }])
        setNewComment('')
        setPosts((prev) => prev.map((p) => (p.id === commentPostId ? { ...p, comments: p.comments + 1 } : p)))
        setDisplayedPosts((prev) => prev.map((p) => (p.id === commentPostId ? { ...p, comments: p.comments + 1 } : p)))
        toast.success('Commentaire ajouté')
      } catch {
        toast.error('Impossible d\'ajouter le commentaire')
      }
      return
    }
    setNewComment('')
    if (apiBase) toast.info('Connectez-vous pour commenter')
  }
  const handleEditRequest = (postId: string) => {
    const p = posts.find((x) => x.id === postId)
    if (p) { setPostToEdit(p); setEditCaption(p.caption); setIsEditDialogOpen(true) }
  }
  const handleEditConfirm = async () => {
    if (!postToEdit) return
    if (apiBase && token) {
      try {
        const res = await fetch(`${apiBase}/posts/${postToEdit.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ caption: editCaption }),
        })
        if (!res.ok) throw new Error('Modification échouée')
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Erreur')
        return
      }
    }
    setPosts((prev) => prev.map((p) => (p.id === postToEdit.id ? { ...p, caption: editCaption } : p)))
    setDisplayedPosts((prev) => prev.map((p) => (p.id === postToEdit.id ? { ...p, caption: editCaption } : p)))
    toast.success('Publication modifiée')
    setIsEditDialogOpen(false)
    setPostToEdit(null)
    setEditCaption('')
  }
  const handleNewPostClick = () => {
    if (!isAuthenticated) { onLoginRequired(); return }
    setIsDialogOpen(true)
  }

  const handleCreatePost = async () => {
    const hasImage = selectedImages.length > 0 || selectedFiles.length > 0
    if (!newCaption.trim() && !hasImage) {
      toast.error('Ajoutez du texte ou une image')
      return
    }

    if (apiBase && token) {
      const file = selectedFiles[0]
      if (file) {
        setCreating(true)
        try {
          const form = new FormData()
          form.append('image', file)
          const upRes = await fetch(`${apiBase}/upload`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: form,
          })
          if (!upRes.ok) throw new Error('Upload échoué')
          const { url } = await upRes.json()
          const postRes = await fetch(`${apiBase}/posts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ image_url: url, caption: newCaption.trim() || null }),
          })
          if (!postRes.ok) {
            const err = await postRes.json().catch(() => ({}))
            throw new Error((err as { error?: string }).error || 'Publication échouée')
          }
          const created = await postRes.json()
          const newPost: FeedPost = {
            id: String(created.id),
            author: created.author ?? user?.username ?? 'Mon Compte',
            authorAvatar: created.authorAvatar ?? user?.avatar ?? '',
            image: created.image != null && created.image !== '' ? String(created.image) : String(url),
            caption: created.caption ?? newCaption,
            likes: created.likes ?? 0,
            comments: created.comments ?? 0,
            timestamp: created.timestamp ?? "À l'instant",
            liked: false,
            saved: false,
          }
          setPosts((prev) => [newPost, ...prev])
          setDisplayedPosts((prev) => [newPost, ...prev])
          setNewCaption('')
          setSelectedImages([])
          setSelectedFiles([])
          setIsDialogOpen(false)
          toast.success('Publication créée !')
        } catch (e) {
          toast.error(e instanceof Error ? e.message : 'Erreur')
        } finally {
          setCreating(false)
        }
        return
      }

      const captionTrim = newCaption.trim()
      if (!captionTrim) {
        toast.error('Ajoutez du texte ou une image')
        return
      }
      setCreating(true)
      try {
        const postRes = await fetch(`${apiBase}/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ image_url: null, caption: captionTrim }),
        })
        if (!postRes.ok) {
          const err = await postRes.json().catch(() => ({}))
          throw new Error((err as { error?: string }).error || 'Publication échouée')
        }
        const created = await postRes.json()
        const newPost: FeedPost = {
          id: String(created.id),
          author: created.author ?? user?.username ?? 'Mon Compte',
          authorAvatar: created.authorAvatar ?? user?.avatar ?? '',
          image: created.image != null && created.image !== '' ? String(created.image) : '',
          caption: created.caption ?? captionTrim,
          likes: created.likes ?? 0,
          comments: created.comments ?? 0,
          timestamp: created.timestamp ?? "À l'instant",
          liked: false,
          saved: false,
        }
        setPosts((prev) => [newPost, ...prev])
        setDisplayedPosts((prev) => [newPost, ...prev])
        setNewCaption('')
        setSelectedImages([])
        setSelectedFiles([])
        setIsDialogOpen(false)
        toast.success('Publication créée !')
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Erreur')
      } finally {
        setCreating(false)
      }
      return
    }

    const newPost: FeedPost = {
      id: Date.now().toString(),
      author: user?.username ?? 'Mon Compte',
      authorAvatar: user?.avatar ?? 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop',
      image: typeof selectedImages[0] === 'string' ? selectedImages[0] : '',
      caption: newCaption,
      likes: 0,
      comments: 0,
      timestamp: "À l'instant",
      liked: false,
    }
    setPosts((prev) => [newPost, ...prev])
    setDisplayedPosts((prev) => [newPost, ...prev])
    setNewCaption('')
    setSelectedImages([])
    setSelectedFiles([])
    setIsDialogOpen(false)
    toast.success('Publication créée !')
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    const list = Array.from(files)
    setSelectedFiles((prev) => [...prev, ...list])
    list.forEach((file) => {
      const r = new FileReader()
      r.onloadend = () => setSelectedImages((prev) => [...prev, r.result as string])
      r.readAsDataURL(file)
    })
  }

  return (
    <div className="h-full flex flex-col">
      <div className="border-b p-3 md:p-4 flex items-center justify-between bg-background/70 backdrop-blur-md">
        <h1 className="text-title text-lg md:text-xl">Fil d&apos;actualité</h1>
        <Dialog open={isDialogOpen} onOpenChange={(o) => { setIsDialogOpen(o); if (!o) { setNewCaption(''); setSelectedImages([]); setSelectedFiles([]) } }}>
          <Button onClick={handleNewPostClick} size="sm" className="md:size-default">
            <Plus className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Nouvelle publication</span>
            <span className="sm:hidden">Publier</span>
          </Button>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Créer une publication</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <Textarea placeholder="Quoi de neuf ?" value={newCaption} onChange={(e) => setNewCaption(e.target.value)} rows={4} />
              {selectedImages.length > 0 && (
                <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                  {selectedImages.map((img, i) => (
                    <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <Button variant="destructive" size="icon" className="absolute top-2 right-2 h-8 w-8" onClick={() => { setSelectedImages((prev) => prev.filter((_, j) => j !== i)); setSelectedFiles((prev) => prev.filter((_, j) => j !== i)) }}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleImageSelect} className="hidden" />
              <Button variant="outline" className="w-full" onClick={() => fileInputRef.current?.click()}>
                <ImageIcon className="mr-2 h-4 w-4" /> Ajouter des photos
              </Button>
              <Button onClick={handleCreatePost} className="w-full" disabled={creating}>{creating ? 'Publication...' : 'Publier'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <ScrollArea className="flex-1 min-w-0">
        <div className="max-w-2xl mx-auto py-3 md:py-6 space-y-4 md:space-y-6 px-3 md:px-0 pb-24 md:pb-0">
          {displayedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onLike={handleLike}
              onSave={handleSave}
              onDelete={handleDeleteRequest}
              onReport={handleReport}
              onEdit={handleEditRequest}
              onOpenComments={handleOpenComments}
              onAuthorClick={(username) => navigate(`/profile/${encodeURIComponent(username)}`)}
              isOwnPost={post.author === user?.username}
            />
          ))}
          {isLoading && <div className="flex justify-center py-4"><Loader2 className="h-6 w-6 animate-spin" /></div>}
          <div ref={observerTarget} className="h-10" />
        </div>
      </ScrollArea>
      <AlertDialog open={!!postToDelete} onOpenChange={() => setPostToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la publication ?</AlertDialogTitle>
            <AlertDialogDescription>Cette action est irréversible.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={isEditDialogOpen} onOpenChange={(o) => { if (!o) { setPostToEdit(null); setEditCaption('') }; setIsEditDialogOpen(o) }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Modifier la publication</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-4">
            {postToEdit && (
              <>
                {postToEdit.image ? (
                  <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                    <img src={getImageFullUrl(postToEdit.image)} alt="" className="w-full h-full object-cover" />
                  </div>
                ) : null}
                <Textarea placeholder="Légende..." value={editCaption} onChange={(e) => setEditCaption(e.target.value)} rows={4} />
                <Button onClick={handleEditConfirm} className="w-full">Enregistrer</Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <CommentList
        open={!!commentPostId}
        onClose={handleCloseComments}
        comments={comments}
        newComment={newComment}
        onNewCommentChange={setNewComment}
        onAddComment={handleAddComment}
      />
    </div>
  )
}
