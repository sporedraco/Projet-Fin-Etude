import { useState, useEffect, useCallback, useRef } from 'react'
import { UserPlus, Loader2, Check, X, MessageCircle, Phone, ArrowLeft, Users, Send, MoreVertical, UserMinus, Pencil, Trash2 } from 'lucide-react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../ui/dialog'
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
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'
import { toast } from 'sonner'
import { getImageFullUrl } from '@/services/upload'
import { cn } from '@/lib/utils'

/** Clé stable pour le cache des DM (l’API peut renvoyer id en nombre ou chaîne). */
function dmKey(id: number | string): number {
  const n = Number(id)
  return Number.isFinite(n) ? n : 0
}

interface Friend {
  id: number
  username: string
  avatar_url: string | null
}

interface DmApiMessage {
  id: number
  sender_id: number
  receiver_id: number
  content: string
  created_at: string
  sender_username: string
  /** Calculé côté serveur (ne dépend pas de user.id côté client) */
  is_from_me?: boolean
}

interface PendingRequest {
  id: number
  username: string
  avatar_url: string | null
  created_at: string
}

interface FriendsPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  apiPrefix: string
  token: string | null
  /** Afficher en pleine page (dans la zone Messages) au lieu d’un dialogue */
  asPage?: boolean
  currentUserId?: number
}

export function FriendsPanel({ open, onOpenChange, apiPrefix, token, asPage = false, currentUserId }: FriendsPanelProps) {
  const [friends, setFriends] = useState<Friend[]>([])
  const [pending, setPending] = useState<PendingRequest[]>([])
  const [addUsername, setAddUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)
  const [acceptingId, setAcceptingId] = useState<number | null>(null)
  const [messageFriend, setMessageFriend] = useState<Friend | null>(null)
  const [messageText, setMessageText] = useState('')
  const [callFriend, setCallFriend] = useState<Friend | null>(null)
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null)
  const [dmMessages, setDmMessages] = useState<
    Record<number, Array<{ id: string; numericId: number; content: string; fromMe: boolean; author: string }>>
  >({})
  const [dmInput, setDmInput] = useState('')
  const [sendingDm, setSendingDm] = useState(false)
  const [editingDmNumericId, setEditingDmNumericId] = useState<number | null>(null)
  const [editDmDraft, setEditDmDraft] = useState('')
  const [dmDeleteTarget, setDmDeleteTarget] = useState<{ numericId: number } | null>(null)
  const dmBottomRef = useRef<HTMLDivElement>(null)

  const fetchFriends = useCallback(async () => {
    if (!apiPrefix || !token) return
    setLoading(true)
    try {
      const [friendsRes, pendingRes] = await Promise.all([
        fetch(`${apiPrefix}/friends`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${apiPrefix}/friends/pending`, { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (friendsRes.ok) {
        const data = await friendsRes.json()
        setFriends(Array.isArray(data) ? data : [])
      }
      if (pendingRes.ok) {
        const data = await pendingRes.json()
        setPending(Array.isArray(data) ? data : [])
      }
    } catch (_) {
      toast.error('Impossible de charger la liste')
    } finally {
      setLoading(false)
    }
  }, [apiPrefix, token])

  useEffect(() => {
    if (open) fetchFriends()
  }, [open, fetchFriends])

  useEffect(() => {
    dmBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [selectedFriend?.id, dmMessages])

  const fetchDmMessages = useCallback(
    async (friend: Friend, options?: { silent?: boolean }) => {
      if (!apiPrefix || !token) return
      const k = dmKey(friend.id)
      if (!k) return
      const silent = options?.silent === true
      try {
        const res = await fetch(`${apiPrefix}/friends/${friend.id}/messages?limit=150`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string }
          if (!silent) {
            toast.error(err.error || 'Impossible de charger les messages', { id: 'dm-fetch-error' })
          }
          return
        }
        const data = (await res.json().catch(() => [])) as DmApiMessage[]
        if (!Array.isArray(data)) return
        setDmMessages((prev) => ({
          ...prev,
          [k]: data.map((m) => ({
            id: `dm-${m.id}`,
            numericId: Number(m.id),
            content: m.content,
            fromMe:
              m.is_from_me === true
                ? true
                : m.is_from_me === false
                  ? false
                  : currentUserId != null && Number(m.sender_id) === Number(currentUserId),
            author: m.sender_username,
          })),
        }))
      } catch (_) {
        if (!silent) {
          toast.error('Impossible de charger les messages', { id: 'dm-fetch-error' })
        }
      }
    },
    [apiPrefix, token, currentUserId],
  )

  useEffect(() => {
    if (!selectedFriend) return
    fetchDmMessages(selectedFriend)
  }, [selectedFriend?.id, fetchDmMessages])

  useEffect(() => {
    if (!selectedFriend) return
    const t = setInterval(() => {
      void fetchDmMessages(selectedFriend, { silent: true })
    }, 2500)
    return () => clearInterval(t)
  }, [selectedFriend?.id, fetchDmMessages])

  const handleAddFriend = async () => {
    const username = addUsername.trim()
    if (!username || !apiPrefix || !token) return
    setAdding(true)
    try {
      const res = await fetch(`${apiPrefix}/friends/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ username }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Erreur')
      toast.success('Demande envoyée')
      setAddUsername('')
      fetchFriends()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setAdding(false)
    }
  }

  const handleAccept = async (fromUserId: number) => {
    if (!apiPrefix || !token) return
    setAcceptingId(fromUserId)
    try {
      const res = await fetch(`${apiPrefix}/friends/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ userId: fromUserId }),
      })
      if (!res.ok) throw new Error('Erreur')
      toast.success('Demande acceptée')
      fetchFriends()
    } catch (_) {
      toast.error('Erreur')
    } finally {
      setAcceptingId(null)
    }
  }

  const handleRemove = async (friendId: number) => {
    if (!apiPrefix || !token) return
    try {
      const res = await fetch(`${apiPrefix}/friends/${friendId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Erreur')
      setFriends((prev) => prev.filter((f) => f.id !== friendId))
      if (selectedFriend?.id === friendId) setSelectedFriend(null)
      toast.success('Ami retiré')
    } catch (_) {
      toast.error('Erreur')
    }
  }

  const handleSendMessage = () => {
    const text = messageText.trim()
    if (!text || !messageFriend) return
    toast.success(`Message envoyé à ${messageFriend.username}`)
    setMessageText('')
    setMessageFriend(null)
  }

  const handleSendDm = async () => {
    const text = dmInput.trim()
    if (!text || !selectedFriend || !apiPrefix || !token) return
    setSendingDm(true)
    try {
      const res = await fetch(`${apiPrefix}/friends/${selectedFriend.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: text }),
      })
      const data = (await res.json().catch(() => ({}))) as Partial<DmApiMessage> & { error?: string }
      if (!res.ok) throw new Error(data.error || 'Impossible d\'envoyer le message')
      setDmInput('')
      const k = dmKey(selectedFriend.id)
      setDmMessages((prev) => {
        const list = prev[k] ?? []
        const nextMsg = {
          id: `dm-${data.id ?? Date.now()}`,
          numericId: Number(data.id) || 0,
          content: data.content ?? text,
          fromMe: true,
          author: data.sender_username ?? 'Vous',
        }
        if (list.some((x) => x.id === nextMsg.id)) return { ...prev, [k]: list }
        return { ...prev, [k]: [...list, nextMsg] }
      })
      await fetchDmMessages(selectedFriend, { silent: true })
      setTimeout(() => dmBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 0)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setSendingDm(false)
    }
  }

  const saveDmEdit = async () => {
    const text = editDmDraft.trim()
    if (!selectedFriend || !apiPrefix || !token || editingDmNumericId == null || !text) return
    try {
      const res = await fetch(
        `${apiPrefix}/friends/${selectedFriend.id}/messages/${editingDmNumericId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ content: text }),
        },
      )
      if (!res.ok) {
        const raw = await res.text()
        let detail = raw
        try {
          const j = JSON.parse(raw) as { error?: string }
          detail = j.error || raw
        } catch {
          /* ignore */
        }
        throw new Error(detail.trim() || `Erreur HTTP ${res.status}`)
      }
      setEditingDmNumericId(null)
      await fetchDmMessages(selectedFriend, { silent: true })
      toast.success('Message modifié')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    }
  }

  const confirmDeleteDm = async () => {
    if (!selectedFriend || !apiPrefix || !token || !dmDeleteTarget) return
    try {
      const res = await fetch(
        `${apiPrefix}/friends/${selectedFriend.id}/messages/${dmDeleteTarget.numericId}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
      )
      if (!res.ok) {
        const raw = await res.text()
        let detail = raw
        try {
          const j = JSON.parse(raw) as { error?: string }
          detail = j.error || raw
        } catch {
          /* ignore */
        }
        throw new Error(detail.trim() || `Erreur HTTP ${res.status}`)
      }
      setDmDeleteTarget(null)
      await fetchDmMessages(selectedFriend, { silent: true })
      toast.success('Message supprimé')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    }
  }

  const content = (
    <>
      <div className="space-y-5">
        <div className="flex gap-2 rounded-xl bg-muted/20 border border-border p-1.5">
          <div className="flex-1">
            <Label htmlFor="add-friend-username" className="sr-only">Nom d&apos;utilisateur</Label>
            <Input
              id="add-friend-username"
              placeholder="Nom d'utilisateur"
              value={addUsername}
              onChange={(e) => setAddUsername(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddFriend()}
              disabled={adding}
              className="border-0 bg-transparent focus-visible:ring-0"
            />
          </div>
          <Button onClick={handleAddFriend} disabled={adding || !addUsername.trim()} size="icon" className="rounded-lg shrink-0" title="Ajouter un ami">
            {adding ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
          </Button>
        </div>

        {pending.length > 0 && (
          <div>
            <p className="text-caption font-medium mb-2">Demandes reçues</p>
            <ul className="space-y-2">
              {pending.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-muted/40 border border-border/50">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar className="size-8">
                      <AvatarImage src={getImageFullUrl(p.avatar_url ?? undefined)} />
                      <AvatarFallback>{p.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="truncate">{p.username}</span>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button size="sm" variant="default" onClick={() => handleAccept(p.id)} disabled={acceptingId === p.id}>
                      {acceptingId === p.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleRemove(p.id)}>
                      <X className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <p className="text-caption font-medium mb-2">Mes amis ({friends.length})</p>
          {loading ? (
            <p className="flex items-center gap-2 text-caption"><Loader2 className="size-4 animate-spin" /> Chargement...</p>
          ) : friends.length === 0 ? (
            <p className="text-caption">Aucun ami. Ajoutez quelqu’un par son nom d’utilisateur.</p>
          ) : (
            <ul className="space-y-2">
              {friends.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-muted/30 border border-transparent hover:bg-muted/50 hover:border-border/50 transition-colors">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar className="size-8">
                      <AvatarImage src={getImageFullUrl(f.avatar_url ?? undefined)} />
                      <AvatarFallback>{f.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="truncate">{f.username}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="sm" variant="ghost" className="gap-1" onClick={() => setMessageFriend(f)} title="Envoyer un message">
                      <MessageCircle className="size-4" />
                    </Button>
                    <Button size="sm" variant="ghost" className="gap-1" onClick={() => setCallFriend(f)} title="Appeler">
                      <Phone className="size-4" />
                    </Button>
                    <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => handleRemove(f.id)}>
                      Retirer
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )

  if (asPage) {
    if (!open) return null
    return (
      <>
        <aside className="w-52 shrink-0 flex flex-col bg-muted/10 border-r border-border">
          <div className="p-3 border-b border-border flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 -ml-1 rounded-lg" onClick={() => onOpenChange(false)} title="Retour">
              <ArrowLeft className="size-4" />
            </Button>
            <h2 className="text-title truncate flex-1 min-w-0">Amis</h2>
          </div>
          <div className="p-2">
            <div className="flex gap-1.5 rounded-lg bg-background/60 border border-border p-1.5">
              <Input
                placeholder="Nom d'utilisateur"
                value={addUsername}
                onChange={(e) => setAddUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddFriend()}
                disabled={adding}
                className="h-8 text-sm flex-1 min-w-0 border-0 bg-transparent focus-visible:ring-0"
              />
              <Button onClick={handleAddFriend} disabled={adding || !addUsername.trim()} size="icon" className="h-8 w-8 shrink-0 rounded-md" title="Ajouter un ami">
                {adding ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-3">
            {pending.length > 0 && (
              <div className="px-2 mb-4">
                <p className="text-caption uppercase tracking-wider px-2 mb-2 font-medium">
                  Demandes reçues
                </p>
                {pending.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 rounded-lg text-sm hover:bg-muted/80 px-2.5 py-2">
                    <Avatar className="size-6 shrink-0">
                      <AvatarImage src={getImageFullUrl(p.avatar_url ?? undefined)} />
                      <AvatarFallback className="text-xs">{p.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="truncate flex-1 min-w-0">{p.username}</span>
                    <Button size="sm" variant="default" className="h-6 w-6 p-0 shrink-0" onClick={() => handleAccept(p.id)} disabled={acceptingId === p.id}>
                      {acceptingId === p.id ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 shrink-0" onClick={() => handleRemove(p.id)}>
                      <X className="size-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="px-2">
              <p className="text-caption uppercase tracking-wider px-2 mb-2 font-medium">
                Mes amis ({friends.length})
              </p>
              {loading ? (
                <p className="px-2.5 py-2 text-caption flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Chargement...</p>
              ) : friends.length === 0 ? (
                <p className="px-2.5 py-2 text-caption">Aucun ami</p>
              ) : (
                friends.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setSelectedFriend(f)
                      fetchDmMessages(f)
                    }}
                    className={cn(
                      'w-full flex items-center gap-2 rounded-lg text-sm hover:bg-muted/80 px-2.5 py-2 text-left min-w-0 transition-colors',
                      selectedFriend?.id === f.id && 'bg-muted text-foreground',
                    )}
                  >
                    <Avatar className="size-6 shrink-0">
                      <AvatarImage src={getImageFullUrl(f.avatar_url ?? undefined)} />
                      <AvatarFallback className="text-xs">{f.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="truncate">{f.username}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </aside>
        <main className="flex-1 flex flex-col min-w-0 bg-card overflow-hidden">
          {selectedFriend ? (
            <>
              <div className="border-b border-border px-4 py-3 flex items-center justify-between gap-2 shrink-0 bg-muted/10">
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar className="size-8 shrink-0">
                    <AvatarImage src={getImageFullUrl(selectedFriend.avatar_url ?? undefined)} />
                    <AvatarFallback className="text-sm">{selectedFriend.username.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="text-title truncate">{selectedFriend.username}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => setCallFriend(selectedFriend)} title="Appeler">
                    <Phone className="size-4" />
                    Appeler
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8" title="Options">
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleRemove(selectedFriend.id)}
                      >
                        <UserMinus className="size-4 mr-2" />
                        Retirer des amis
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
                {(dmMessages[dmKey(selectedFriend.id)] ?? []).length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <p className="text-title mb-1">Aucun message</p>
                    <p className="text-caption">Envoyez le premier message à {selectedFriend.username}</p>
                  </div>
                ) : (
                  (dmMessages[dmKey(selectedFriend.id)] ?? []).map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        'flex gap-1 items-start max-w-[90%] group/msg',
                        m.fromMe ? 'ml-auto flex-row-reverse' : '',
                      )}
                    >
                      <div
                        className={cn(
                          'rounded-2xl px-4 py-2.5 shadow-sm border border-border/50 chat-message-bubble min-w-0 flex-1',
                          m.fromMe
                            ? 'chat-message-bubble-own rounded-br-md'
                            : 'chat-message-bubble-other rounded-bl-md',
                        )}
                      >
                        <p className="text-caption font-medium mb-0.5 opacity-90">
                          {m.fromMe ? 'Vous' : m.author}
                        </p>
                        {m.fromMe && editingDmNumericId === m.numericId ? (
                          <div className="space-y-2 mt-1">
                            <Textarea
                              value={editDmDraft}
                              onChange={(e) => setEditDmDraft(e.target.value)}
                              rows={3}
                              className="resize-none text-sm"
                            />
                            <div className="flex gap-2 justify-end">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setEditingDmNumericId(null)
                                }}
                              >
                                Annuler
                              </Button>
                              <Button type="button" size="sm" onClick={saveDmEdit} disabled={!editDmDraft.trim()}>
                                Enregistrer
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-body break-words">{m.content}</p>
                        )}
                      </div>
                      {m.fromMe && editingDmNumericId !== m.numericId && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 shrink-0 opacity-0 group-hover/msg:opacity-100 transition-opacity"
                              title="Actions"
                            >
                              <MoreVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setEditingDmNumericId(m.numericId)
                                setEditDmDraft(m.content)
                              }}
                            >
                              <Pencil className="size-4 mr-2" />
                              Modifier
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDmDeleteTarget({ numericId: m.numericId })}
                            >
                              <Trash2 className="size-4 mr-2" />
                              Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  ))
                )}
                <div ref={dmBottomRef} />
              </div>
              <div className="p-4 border-t border-border bg-muted/20 shrink-0">
                <div className="flex gap-2 rounded-xl bg-background/80 border border-border p-1.5">
                  <Input
                    placeholder={`Message à ${selectedFriend.username}`}
                    value={dmInput}
                    onChange={(e) => setDmInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendDm()}
                    disabled={sendingDm}
                    className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 min-h-9"
                  />
                  <Button size="icon" className="rounded-lg shrink-0" onClick={handleSendDm} disabled={sendingDm || !dmInput.trim()}>
                    {sendingDm ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
              <div className="rounded-full bg-muted/50 p-6 mb-4">
                <Users className="size-12 opacity-70" />
              </div>
              <p className="text-title mb-1">Sélectionnez un ami</p>
              <p className="text-caption text-center">Choisissez un ami dans la liste pour voir la conversation.</p>
            </div>
          )}
        </main>
        {/* Sous-dialogs Message / Appel */}
        <Dialog open={!!messageFriend} onOpenChange={(o) => !o && setMessageFriend(null)}>
          <DialogContent onPointerDownOutside={() => setMessageFriend(null)}>
            <DialogHeader>
              <DialogTitle>Message à {messageFriend?.username}</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="dm-text">Votre message</Label>
              <Textarea
                id="dm-text"
                placeholder="Écrivez votre message..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setMessageFriend(null); setMessageText('') }}>
                Annuler
              </Button>
              <Button onClick={handleSendMessage} disabled={!messageText.trim()}>
                Envoyer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog open={!!callFriend} onOpenChange={(o) => !o && setCallFriend(null)}>
          <DialogContent onPointerDownOutside={() => setCallFriend(null)}>
            <DialogHeader>
              <DialogTitle>Appeler {callFriend?.username}</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Les appels directs entre amis seront disponibles dans une prochaine version. En attendant, créez un salon vocal sur un serveur et invitez votre ami à le rejoindre.
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCallFriend(null)}>
                Fermer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <AlertDialog open={!!dmDeleteTarget} onOpenChange={(o) => !o && setDmDeleteTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Supprimer ce message ?</AlertDialogTitle>
              <AlertDialogDescription>Cette action est définitive.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDeleteDm}>
                Supprimer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-title">Amis</DialogTitle>
        </DialogHeader>
        {content}
      </DialogContent>

      <Dialog open={!!messageFriend} onOpenChange={(o) => !o && setMessageFriend(null)}>
        <DialogContent onPointerDownOutside={() => setMessageFriend(null)}>
          <DialogHeader>
            <DialogTitle>Message à {messageFriend?.username}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="dm-text">Votre message</Label>
            <Textarea
              id="dm-text"
              placeholder="Écrivez votre message..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setMessageFriend(null); setMessageText('') }}>
              Annuler
            </Button>
            <Button onClick={handleSendMessage} disabled={!messageText.trim()}>
              Envoyer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!callFriend} onOpenChange={(o) => !o && setCallFriend(null)}>
        <DialogContent onPointerDownOutside={() => setCallFriend(null)}>
          <DialogHeader>
            <DialogTitle>Appeler {callFriend?.username}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Les appels directs entre amis seront disponibles dans une prochaine version. En attendant, créez un salon vocal sur un serveur et invitez votre ami à le rejoindre.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCallFriend(null)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
