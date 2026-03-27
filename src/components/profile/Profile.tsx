import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ScrollArea } from '../ui/scroll-area'
import { Button } from '../ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import {
  Settings,
  Grid,
  Bookmark as BookmarkIcon,
  Loader2,
  ArrowLeft,
  ImageIcon,
  FileText,
  Palette,
  MapPin,
  Calendar,
  Link as LinkIcon,
} from 'lucide-react'
import { PostCard } from '../feed/PostCard'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { getImageFullUrl } from '@/services/upload'
import { BG_PREF_KEY, authSession } from '@/lib/authStorage'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog'
import { Textarea } from '../ui/textarea'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { VisuallyHidden } from '../ui/visually-hidden'
import type { FeedPost } from '@/types'
import { SHOW_PHONE_UI } from '@/config/features'
import { cn } from '@/lib/utils'

interface ProfileProps {
  posts: FeedPost[]
  setPosts: React.Dispatch<React.SetStateAction<FeedPost[]>>
  profileUsername?: string | null
}

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const API_PREFIX = API_BASE.endsWith('/api') ? API_BASE : `${API_BASE}/api`

type ProfileUser = { id: number; username: string; avatar: string; bio: string; created_at?: string | null }

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 10_000) return `${Math.round(n / 1000)}k`
  if (n >= 1_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`
  return String(n)
}

function formatMemberSince(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const month = d.toLocaleDateString('fr-FR', { month: 'long' })
  const year = d.getFullYear()
  return `Membre depuis ${month} ${year}`
}

function bioWebsiteUrl(bio: string | undefined): string | null {
  if (!bio) return null
  const m = bio.match(/https?:\/\/[^\s]+|www\.[^\s]+/i)
  if (!m) return null
  let url = m[0]
  if (url.startsWith('www.')) url = `https://${url}`
  return url
}

/** Ligne « 📍 … » dans la bio → affichée sous le profil (optionnel). */
function locationFromBio(bio: string | undefined): string | null {
  if (!bio) return null
  const m = bio.match(/📍\s*([^\n]+)/u)
  return m ? m[1].trim() : null
}

export function Profile({ posts, setPosts, profileUsername = null }: ProfileProps) {
  const navigate = useNavigate()
  const { user, token, updateUser } = useAuth()
  const [postToDelete, setPostToDelete] = useState<string | null>(null)
  const [postToEdit, setPostToEdit] = useState<FeedPost | null>(null)
  const [editCaption, setEditCaption] = useState('')
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [editUsername, setEditUsername] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileUser, setProfileUser] = useState<ProfileUser | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileLoadError, setProfileLoadError] = useState(false)
  const [backgroundType, setBackgroundType] = useState<'default' | 'color' | 'image'>(
    !user?.background_preference ? 'default' : (user.background_preference.startsWith('#') ? 'color' : 'image')
  )
  const [backgroundColor, setBackgroundColor] = useState(
    (user?.background_preference?.startsWith('#') ? user.background_preference : '#6366f1') as string
  )
  const [backgroundImageFile, setBackgroundImageFile] = useState<File | null>(null)
  const [savingBackground, setSavingBackground] = useState(false)
  const [settingsPhone, setSettingsPhone] = useState('')
  const [savingPhone, setSavingPhone] = useState(false)
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [savingTwoFactor, setSavingTwoFactor] = useState(false)
  const [serverSecondFactor, setServerSecondFactor] = useState<'sms' | 'email' | 'none' | null>(null)
  const [gridPost, setGridPost] = useState<FeedPost | null>(null)

  const isViewingOther = Boolean(profileUsername && profileUsername !== user?.username)

  useEffect(() => {
    if (!isViewingOther || !profileUsername) {
      setProfileUser(null)
      setProfileLoadError(false)
      return
    }
    setProfileLoading(true)
    setProfileLoadError(false)
    fetch(`${API_PREFIX}/profile/${encodeURIComponent(profileUsername)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Not found'))))
      .then((data: { id: number; username: string; avatar?: string; bio?: string; created_at?: string | null }) => {
        setProfileUser({
          id: data.id,
          username: data.username,
          avatar: data.avatar ?? '',
          bio: data.bio ?? '',
          created_at: data.created_at ?? null,
        })
      })
      .catch(() => setProfileLoadError(true))
      .finally(() => setProfileLoading(false))
  }, [profileUsername, isViewingOther, API_PREFIX])

  useEffect(() => {
    if (isEditProfileOpen && user) {
      setEditUsername(user.username ?? '')
      setEditBio(user.bio ?? '')
      setEditAvatarFile(null)
      setRemoveAvatar(false)
    }
  }, [isEditProfileOpen, user])

  useEffect(() => {
    if (isSettingsOpen && user) {
      const bg = user.background_preference
      if (!bg || !bg.trim()) {
        setBackgroundType('default')
        setBackgroundColor('#6366f1')
      } else if (bg.startsWith('#')) {
        setBackgroundType('color')
        setBackgroundColor(bg)
      } else {
        setBackgroundType('image')
        setBackgroundColor('#6366f1')
      }
      setBackgroundImageFile(null)
    }
  }, [isSettingsOpen, user])

  useEffect(() => {
    if (isSettingsOpen && user) {
      setSettingsPhone((user as { phone?: string | null }).phone ? String((user as { phone?: string | null }).phone) : '')
    }
  }, [isSettingsOpen, user])

  useEffect(() => {
    if (isSettingsOpen && user) {
      setTwoFactorEnabled((user as { two_factor_enabled?: boolean }).two_factor_enabled === true)
    }
  }, [isSettingsOpen, user])

  useEffect(() => {
    if (!isSettingsOpen) return
    fetch(`${API_PREFIX}/health`)
      .then((r) => r.json())
      .then((d: { loginSecondFactor?: string }) => {
        const v = d.loginSecondFactor
        if (v === 'sms' || v === 'email' || v === 'none') setServerSecondFactor(v)
        else setServerSecondFactor('none')
      })
      .catch(() => setServerSecondFactor('none'))
  }, [isSettingsOpen, API_PREFIX])

  const displayUsername = isViewingOther ? profileUsername : user?.username
  const myPosts = posts.filter((post) => post.author === (isViewingOther ? profileUsername : user?.username))
  const savedPosts = posts.filter((post) => post.saved)

  const handleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, liked: !post.liked, likes: post.liked ? post.likes - 1 : post.likes + 1 }
          : post,
      ),
    )
  }

  const handleSave = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) => (post.id === postId ? { ...post, saved: !post.saved } : post)),
    )
    const post = posts.find((p) => p.id === postId)
    toast.success(post?.saved ? 'Publication retirée des sauvegardes' : 'Publication sauvegardée')
  }

  const handleDeleteRequest = (postId: string) => setPostToDelete(postId)

  const handleDeleteConfirm = () => {
    if (postToDelete) {
      setPosts((prev) => prev.filter((post) => post.id !== postToDelete))
      toast.success('Publication supprimée')
      setPostToDelete(null)
    }
  }

  const handleReport = () => {
    toast.success("Publication signalée. Notre équipe va l'examiner.")
  }

  const handleEditRequest = (postId: string) => {
    const post = posts.find((p) => p.id === postId)
    if (post) {
      setPostToEdit(post)
      setEditCaption(post.caption)
      setIsEditDialogOpen(true)
    }
  }

  const handleEditConfirm = () => {
    if (postToEdit) {
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postToEdit.id ? { ...post, caption: editCaption } : post,
        ),
      )
      toast.success('Publication modifiée')
      setIsEditDialogOpen(false)
      setPostToEdit(null)
      setEditCaption('')
    }
  }

  const handleEditDialogClose = (open: boolean) => {
    if (!open) {
      setPostToEdit(null)
      setEditCaption('')
    }
    setIsEditDialogOpen(open)
  }

  const saveTwoFactor = async (next: boolean) => {
    if (!API_PREFIX) {
      toast.error('Configuration API manquante')
      return
    }
    if (!token) {
      toast.error('Session expirée. Reconnectez-vous.')
      return
    }
    setSavingTwoFactor(true)
    try {
      const res = await fetch(`${API_PREFIX}/me`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ two_factor_enabled: next }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string; user?: { two_factor_enabled?: boolean } }
      if (!res.ok) throw new Error(data.error ?? 'Erreur')
      const enabled =
        typeof data.user?.two_factor_enabled === 'boolean' ? data.user.two_factor_enabled : next
      updateUser({ two_factor_enabled: enabled })
      setTwoFactorEnabled(enabled)
      if (enabled) {
        if (serverSecondFactor === 'sms') toast.success('Confirmation par SMS activée')
        else if (serverSecondFactor === 'email') toast.success('Confirmation par e-mail activée')
        else toast.success('Confirmation par code activée pour votre compte')
      } else {
        toast.success('Connexion avec e-mail et mot de passe uniquement')
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setSavingTwoFactor(false)
    }
  }

  if (isViewingOther && profileLoading) {
    return (
      <ScrollArea className="h-full overflow-x-hidden">
        <div className="max-w-4xl mx-auto py-12 px-4 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ScrollArea>
    )
  }

  if (isViewingOther && profileLoadError) {
    return (
      <ScrollArea className="h-full overflow-x-hidden">
        <div className="max-w-4xl mx-auto py-8 px-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/profile')} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour au profil
          </Button>
          <p className="text-muted-foreground text-center py-8">Utilisateur introuvable.</p>
        </div>
      </ScrollArea>
    )
  }

  const avatarUrl = isViewingOther && profileUser ? profileUser.avatar : user?.avatar
  const bio = isViewingOther && profileUser ? profileUser.bio : user?.bio
  const bioLine = bio ?? undefined
  const createdAtForMeta = isViewingOther ? profileUser?.created_at : user?.created_at
  const websiteFromBio = bioWebsiteUrl(bioLine)
  const locationLine = locationFromBio(bioLine)
  const memberSinceLabel = createdAtForMeta ? formatMemberSince(createdAtForMeta) : ''
  const pubCount = myPosts.length
  const followersCount = 0
  const followingCount = 0

  const renderPostGrid = (list: FeedPost[]) => {
    if (list.length === 0) {
      return <div className="text-center text-muted-foreground py-12">Aucune publication</div>
    }
    return (
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {list.map((post) => (
          <button
            key={post.id}
            type="button"
            className="aspect-square rounded-xl overflow-hidden bg-muted/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setGridPost(post)}
          >
            {post.image ? (
              <img src={getImageFullUrl(post.image)} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-2 text-center text-muted-foreground">
                <FileText className="h-8 w-8 shrink-0 opacity-70" aria-hidden />
                <span className="text-[10px] leading-tight line-clamp-3 break-words">{post.caption || 'Texte'}</span>
              </div>
            )}
          </button>
        ))}
      </div>
    )
  }

  return (
    <ScrollArea className="h-full overflow-x-hidden">
      <div className="max-w-5xl mx-auto pb-24 md:pb-8 overflow-x-hidden min-w-0">
        {isViewingOther && (
          <div className="px-4 pt-6">
            <Button variant="ghost" size="sm" onClick={() => navigate(user ? '/profile' : '/feed')} className="mb-2 -ml-1">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {user ? 'Retour au profil' : 'Retour au fil'}
            </Button>
          </div>
        )}

        {/* Bannière (z-20) au-dessus de la carte (z-10) ; avatar (z-30) au-dessus de tout */}
        <div className="relative w-full isolate">
          <div
            className="relative z-20 h-32 sm:h-40 md:h-44 w-full rounded-b-2xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-orange-500 pointer-events-none"
            aria-hidden
          />
          <div className="relative z-[30] max-w-5xl mx-auto px-4 -mt-10 sm:-mt-12 md:-mt-14 h-0 pointer-events-none">
            <div className="pointer-events-auto absolute left-5 sm:left-6 md:left-8 -top-12 sm:-top-14">
              <Avatar className="h-24 w-24 sm:h-28 sm:w-28 md:h-32 md:w-32 ring-4 ring-card dark:ring-[#1a1a1a] border border-border/60 dark:border-white/10 shadow-lg">
                <AvatarImage src={getImageFullUrl(avatarUrl)} alt={displayUsername ?? ''} />
                <AvatarFallback className="bg-white text-black text-3xl font-semibold">
                  {(displayUsername ?? '?').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
          <div className="relative z-10 max-w-5xl mx-auto px-4 -mt-10 sm:-mt-12 md:-mt-14">
            <div className="profile-card-panel rounded-2xl border border-border/80 dark:border-white/10 bg-card dark:bg-[#1a1a1a] shadow-xl shadow-black/20 dark:shadow-black/40 p-5 sm:p-6 md:p-8 pt-14 sm:pt-16 md:pt-20 relative text-zinc-950 dark:text-zinc-50">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0 flex-1 text-left md:pr-4">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight truncate text-inherit">
                    {displayUsername}
                  </h1>
                  {!isViewingOther && user?.email ? (
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5 truncate">{user.email}</p>
                  ) : null}
                  {bio ? (
                    <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-200 mt-3 whitespace-pre-wrap break-words">
                      {bio}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-x-6 gap-y-1 mt-4 text-sm">
                    <span>
                      <span className="font-semibold text-inherit">{formatCompactCount(pubCount)}</span>{' '}
                      <span className="text-zinc-600 dark:text-zinc-400">publications</span>
                    </span>
                    <span>
                      <span className="font-semibold text-inherit">{formatCompactCount(followersCount)}</span>{' '}
                      <span className="text-zinc-600 dark:text-zinc-400">abonnés</span>
                    </span>
                    <span>
                      <span className="font-semibold text-inherit">{formatCompactCount(followingCount)}</span>{' '}
                      <span className="text-zinc-600 dark:text-zinc-400">abonnements</span>
                    </span>
                  </div>

                  {(locationLine || memberSinceLabel || websiteFromBio) ? (
                    <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-sm text-muted-foreground">
                      {locationLine ? (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 shrink-0 opacity-80" />
                          {locationLine}
                        </span>
                      ) : null}
                      {memberSinceLabel ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 shrink-0 opacity-80" />
                          {memberSinceLabel}
                        </span>
                      ) : null}
                      {websiteFromBio ? (
                        <a
                          href={websiteFromBio}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-primary hover:underline"
                        >
                          <LinkIcon className="h-4 w-4 shrink-0 opacity-80" />
                          {websiteFromBio.replace(/^https?:\/\//, '')}
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {!isViewingOther ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      className="rounded-full px-5 font-medium"
                      onClick={() => setIsEditProfileOpen(true)}
                    >
                      Modifier le profil
                    </Button>
                    <Button variant="ghost" size="icon" className="rounded-full shrink-0" onClick={() => setIsSettingsOpen(true)} aria-label="Paramètres">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 mt-8">
          <Tabs defaultValue="posts" className="w-full min-w-0">
            <TabsList className="profile-page-tabs w-full flex flex-wrap justify-start gap-0 rounded-none border-b border-border/60 bg-transparent p-0 h-auto min-h-0">
              <TabsTrigger
                value="posts"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-3 sm:px-4 py-3 text-sm font-medium text-muted-foreground data-[state=active]:text-foreground shadow-none"
              >
                <Grid className="mr-2 h-4 w-4 shrink-0 opacity-80" />
                Publications
              </TabsTrigger>
              {!isViewingOther && (
                <>
                  <TabsTrigger
                    value="saved"
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-3 sm:px-4 py-3 text-sm font-medium text-muted-foreground data-[state=active]:text-foreground shadow-none"
                  >
                    <BookmarkIcon className="mr-2 h-4 w-4 shrink-0 opacity-80" />
                    Enregistrements
                  </TabsTrigger>
                </>
              )}
            </TabsList>
            <TabsContent value="posts" className="mt-6 min-w-0">
              {renderPostGrid(myPosts)}
            </TabsContent>
            {!isViewingOther && (
              <>
                <TabsContent value="saved" className="mt-6 min-w-0">
                  {savedPosts.length === 0 ? (
                    <div className="text-center text-muted-foreground py-12">Aucune publication enregistrée</div>
                  ) : (
                    renderPostGrid(savedPosts)
                  )}
                </TabsContent>
              </>
            )}
          </Tabs>
        </div>
      </div>

      <Dialog open={!!gridPost} onOpenChange={(o) => !o && setGridPost(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-0 gap-0 border-border bg-background" aria-describedby={undefined}>
          <VisuallyHidden>
            <DialogTitle>Publication</DialogTitle>
          </VisuallyHidden>
          {gridPost ? (
            <PostCard
              post={gridPost}
              onLike={handleLike}
              onSave={handleSave}
              onDelete={handleDeleteRequest}
              onReport={handleReport}
              onEdit={handleEditRequest}
              isOwnPost={gridPost.author === user?.username}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!postToDelete} onOpenChange={() => setPostToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la publication ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Êtes-vous sûr de vouloir supprimer cette publication ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isEditDialogOpen} onOpenChange={handleEditDialogClose}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Modifier la publication</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {postToEdit && (
              <>
                <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                  <img src={postToEdit.image} alt="Post" className="w-full h-full object-cover" />
                </div>
                <Textarea
                  placeholder="Légende..."
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  rows={4}
                />
                <Button onClick={handleEditConfirm} className="w-full">
                  Enregistrer les modifications
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="panel-glass">
          <DialogHeader>
            <DialogTitle>Paramètres du profil</DialogTitle>
            <DialogDescription>Gérez vos préférences et paramètres de compte</DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <h3>Compte</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between py-2">
                  <span className="text-muted-foreground">Nom d&apos;utilisateur</span>
                  <span>{user?.username}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-muted-foreground">Email</span>
                  <span>{user?.email}</span>
                </div>
              </div>
              {SHOW_PHONE_UI && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <Label htmlFor="settings-phone" className="text-sm">Téléphone (connexion par SMS)</Label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      id="settings-phone"
                      type="tel"
                      inputMode="tel"
                      placeholder="06 12 34 56 78"
                      value={settingsPhone}
                      onChange={(e) => setSettingsPhone(e.target.value)}
                      disabled={savingPhone}
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingPhone || !token}
                      onClick={async () => {
                        if (!API_PREFIX || !token) return
                        setSavingPhone(true)
                        try {
                          const res = await fetch(`${API_PREFIX}/me`, {
                            method: 'PUT',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({ phone: settingsPhone.trim() || null }),
                          })
                          const data = await res.json().catch(() => ({}))
                          if (!res.ok) throw new Error((data as { error?: string }).error ?? 'Erreur')
                          const u = (data as { user?: { phone?: string | null } }).user
                          if (u) updateUser({ phone: u.phone ?? null } as Parameters<typeof updateUser>[0])
                          toast.success('Numéro enregistré')
                        } catch (e) {
                          toast.error(e instanceof Error ? e.message : 'Erreur')
                        } finally {
                          setSavingPhone(false)
                        }
                      }}
                    >
                      {savingPhone ? '…' : 'Enregistrer'}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Utilisé pour la connexion par code SMS. Laissez vide pour retirer.</p>
                </div>
              )}
            </div>
            <div className="space-y-2 pt-2 border-t border-border">
              <h3 className="font-medium">Sécurité</h3>
              {serverSecondFactor === null ? (
                <p className="text-sm text-muted-foreground">Chargement…</p>
              ) : (
                <div className="flex items-center justify-between gap-4 rounded-lg border border-border/80 p-3">
                  <div className="min-w-0">
                    <Label className="text-sm font-medium">
                      {serverSecondFactor === 'email'
                        ? 'Confirmation par e-mail'
                        : serverSecondFactor === 'sms'
                          ? 'Confirmation par SMS'
                          : 'Confirmation par code après connexion'}
                    </Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {serverSecondFactor === 'none' ? (
                        <>
                          <span className="text-foreground/90">Désactivé :</span> connexion avec e-mail et mot de passe uniquement.{' '}
                          <span className="text-foreground/90">Activé :</span> un code vous sera demandé après le mot de passe lorsque le serveur enverra les codes (e-mail ou SMS).
                        </>
                      ) : (
                        <>
                          <span className="text-foreground/90">Désactivé :</span> connexion avec e-mail et mot de passe seulement.{' '}
                          <span className="text-foreground/90">Activé :</span>{' '}
                          {serverSecondFactor === 'email'
                            ? 'après le bon mot de passe, un code à 6 chiffres est envoyé à votre adresse e-mail.'
                            : 'après le bon mot de passe, un code à 6 chiffres est envoyé par SMS au numéro enregistré.'}
                        </>
                      )}
                    </p>
                  </div>
                  {/* flex + justify : alignement correct du curseur ; pas de <button> (theme-on-image) */}
                  <div
                    role="switch"
                    tabIndex={savingTwoFactor || !token ? -1 : 0}
                    aria-checked={twoFactorEnabled}
                    aria-disabled={savingTwoFactor || !token}
                    aria-label={twoFactorEnabled ? 'Désactiver la confirmation par code' : 'Activer la confirmation par code'}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (savingTwoFactor || !token) return
                      void saveTwoFactor(!twoFactorEnabled)
                    }}
                    onKeyDown={(e) => {
                      if (savingTwoFactor || !token) return
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        void saveTwoFactor(!twoFactorEnabled)
                      }
                    }}
                    className={cn(
                      'flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border border-border/60 px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      savingTwoFactor || !token ? 'cursor-not-allowed opacity-50' : '',
                      twoFactorEnabled ? 'justify-end bg-primary' : 'justify-start bg-muted',
                    )}
                  >
                    <span className="pointer-events-none size-6 shrink-0 rounded-full bg-white shadow ring-1 ring-black/10 dark:bg-zinc-100 dark:ring-white/20" />
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <h3 className="font-medium">Fond d&apos;écran</h3>
              <p className="text-sm text-muted-foreground">Choisissez un fond personnalisé au lieu du thème clair/sombre.</p>
              <div className="flex flex-col gap-3 pt-2">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={backgroundType === 'default' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setBackgroundType('default')}
                  >
                    Par défaut (thème)
                  </Button>
                  <Button
                    type="button"
                    variant={backgroundType === 'color' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setBackgroundType('color')}
                  >
                    <Palette className="h-4 w-4 mr-1" />
                    Couleur
                  </Button>
                  <Button
                    type="button"
                    variant={backgroundType === 'image' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setBackgroundType('image')}
                  >
                    <ImageIcon className="h-4 w-4 mr-1" />
                    Image
                  </Button>
                </div>
                {backgroundType === 'color' && (
                  <div className="flex items-center gap-2">
                    <Label className="text-sm shrink-0">Couleur</Label>
                    <input
                      type="color"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="h-10 w-14 rounded border cursor-pointer bg-transparent"
                    />
                    <Input
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="max-w-[120px] font-mono text-sm"
                    />
                  </div>
                )}
                {backgroundType === 'image' && (
                  <div className="space-y-1">
                    <Label htmlFor="bg-image" className="text-sm">Choisir une image</Label>
                    <input
                      id="bg-image"
                      type="file"
                      accept="image/*"
                      className="block w-full text-sm text-muted-foreground file:mr-2 file:rounded file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-primary-foreground"
                      onChange={(e) => setBackgroundImageFile(e.target.files?.[0] ?? null)}
                    />
                    {user?.background_preference && !user.background_preference.startsWith('#') && !backgroundImageFile && (
                      <p className="text-xs text-muted-foreground">Image actuelle définie.</p>
                    )}
                  </div>
                )}
                <Button
                  type="button"
                  size="sm"
                  disabled={savingBackground}
                  onClick={async () => {
                    if (!API_PREFIX || !token) return
                    setSavingBackground(true)
                    try {
                      let value: string | null = null
                      if (backgroundType === 'color') {
                        value = backgroundColor
                      } else if (backgroundType === 'image') {
                        if (backgroundImageFile) {
                          const form = new FormData()
                          form.append('image', backgroundImageFile)
                          const up = await fetch(`${API_PREFIX}/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form })
                          if (!up.ok) {
                            const err = await up.json().catch(() => ({}))
                            toast.error(err.error || 'Échec de l\'upload')
                            setSavingBackground(false)
                            return
                          }
                          const data = await up.json()
                          value = data.url ?? null
                          if (!value) {
                            toast.error('L\'upload n\'a pas renvoyé d\'URL')
                            setSavingBackground(false)
                            return
                          }
                        } else if (user?.background_preference && !user.background_preference.startsWith('#')) {
                          value = user.background_preference
                        }
                      }
                      const res = await fetch(`${API_PREFIX}/me`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                        body: JSON.stringify({ background_preference: value }),
                      })
                      if (!res.ok) {
                        const err = await res.json().catch(() => ({}))
                        throw new Error(err.error || 'Erreur')
                      }
                      const data = await res.json()
                      const savedBg = value ?? (data.user && (data.user as { background_preference?: string | null }).background_preference) ?? null
                      if (savedBg) {
                        try { authSession.setItem(BG_PREF_KEY, savedBg) } catch {}
                      } else {
                        try { authSession.removeItem(BG_PREF_KEY) } catch {}
                      }
                      if (data.user) {
                        const u = data.user as Record<string, unknown>
                        updateUser({
                          ...u,
                          avatar: (u.avatar_url ?? u.avatar ?? '') as string,
                          background_preference: (u.background_preference !== undefined ? u.background_preference : savedBg) as string | null,
                        })
                      }
                      toast.success('Fond d\'écran enregistré')
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : 'Erreur')
                    } finally {
                      setSavingBackground(false)
                    }
                  }}
                >
                  {savingBackground ? 'Enregistrement...' : 'Enregistrer le fond d\'écran'}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsSettingsOpen(false)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditProfileOpen} onOpenChange={(o) => { setIsEditProfileOpen(o); if (!o) { setEditAvatarFile(null); setRemoveAvatar(false) } }}>
        <DialogContent className="panel-glass">
          <DialogHeader>
            <DialogTitle>Modifier le profil</DialogTitle>
            <DialogDescription>Modifiez vos informations de profil</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex flex-col items-center gap-2">
              <Avatar className="h-24 w-24">
                {editAvatarFile ? (
                  <AvatarImage src={URL.createObjectURL(editAvatarFile)} alt="" />
                ) : removeAvatar ? null : (
                  <AvatarImage src={getImageFullUrl(user?.avatar)} alt={user?.username} />
                )}
                <AvatarFallback>{user?.username?.charAt(0).toUpperCase() ?? '?'}</AvatarFallback>
              </Avatar>
              <div className="flex items-center gap-2">
                <Label htmlFor="avatar-upload" className="text-xs text-muted-foreground cursor-pointer border rounded-md px-3 py-1.5 hover:bg-muted">
                  Changer la photo
                </Label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*,.gif"
                  className="hidden"
                  onChange={(e) => { setEditAvatarFile(e.target.files?.[0] ?? null); setRemoveAvatar(false) }}
                />
                {(editAvatarFile || user?.avatar) && !removeAvatar && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => { setEditAvatarFile(null); setRemoveAvatar(true) }}>
                    Retirer la photo
                  </Button>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Nom d&apos;utilisateur</Label>
              <Input id="username" value={editUsername} onChange={(e) => setEditUsername(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={user?.email ?? ''} disabled className="opacity-70" />
              <p className="text-xs text-muted-foreground">L&apos;email ne peut pas être modifié ici.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bio">Biographie</Label>
              <Textarea id="bio" placeholder="Parlez-nous de vous..." rows={3} value={editBio} onChange={(e) => setEditBio(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditProfileOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={savingProfile}
              onClick={async () => {
                if (!API_PREFIX || !token) {
                  toast.error('Connexion API requise')
                  return
                }
                setSavingProfile(true)
                try {
                  let avatar_url: string | null | undefined = undefined
                  if (removeAvatar) {
                    avatar_url = null
                  } else if (editAvatarFile) {
                    const isImage = editAvatarFile.type.startsWith('image/') || /\.(gif|jpe?g|png|webp|bmp)$/i.test(editAvatarFile.name || '')
                    if (!isImage) {
                      toast.error('Choisissez une image (JPG, PNG, GIF, WebP, etc.)')
                      setSavingProfile(false)
                      return
                    }
                    const form = new FormData()
                    form.append('image', editAvatarFile)
                    const up = await fetch(`${API_PREFIX}/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form })
                    if (!up.ok) {
                      const err = await up.json().catch(() => ({}))
                      toast.error(err.error || 'Échec de l\'upload de la photo')
                      setSavingProfile(false)
                      return
                    }
                    const data = await up.json()
                    avatar_url = data.url ?? null
                    if (!avatar_url) {
                      toast.error('L\'upload n\'a pas renvoyé d\'URL')
                      setSavingProfile(false)
                      return
                    }
                  }
                  const body: { username?: string; bio?: string; avatar_url?: string | null } = {
                    username: editUsername.trim() || undefined,
                    bio: editBio.trim() || '',
                  }
                  if (avatar_url !== undefined) body.avatar_url = avatar_url
                  const res = await fetch(`${API_PREFIX}/me`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify(body),
                  })
                  if (!res.ok) {
                    const err = await res.json().catch(() => ({}))
                    throw new Error(err.error || 'Erreur')
                  }
                  const data = await res.json()
                  if (data.user) {
                    updateUser({ ...data.user, avatar: data.user.avatar_url ?? data.user.avatar ?? '' })
                  }
                  toast.success('Profil mis à jour')
                  setIsEditProfileOpen(false)
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : 'Erreur')
                } finally {
                  setSavingProfile(false)
                }
              }}
            >
              {savingProfile ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ScrollArea>
  )
}
