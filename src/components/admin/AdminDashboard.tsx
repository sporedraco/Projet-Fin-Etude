import { useState, useEffect } from 'react'
import { Button } from '../ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import {
  Users,
  FileImage,
  MessageSquare,
  MessageCircle,
  Trash2,
  Loader2,
  Pencil,
  Shield,
  ChevronDown,
  Activity,
  Copy,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table'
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
  DialogFooter,
} from '../ui/dialog'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const API_PREFIX = API_BASE.endsWith('/api') ? API_BASE : `${API_BASE}/api`

interface AdminUser {
  id: number
  username: string
  email: string
  bio?: string | null
  role: string
  created_at: string
  posts_count: number
  messages_count: number
}

interface AdminPost {
  id: number
  user_id: number
  author: string
  caption: string
  image_url: string
  likes_count: number
  comments_count: number
  created_at: string
}

interface AdminMessage {
  id: number
  channel_id: number
  user_id: number
  author: string
  content: string
  created_at: string
  channel_name: string
  server_name: string
}

interface AdminComment {
  id: number
  post_id: number
  user_id: number
  author: string
  content: string
  created_at: string
  post_caption: string
}

/** Réponse complète du diagnostic admin (structure évolutive). */
type AdminSystemInfo = Record<string, unknown>

interface HttpLogEntry {
  ts: string
  method: string
  path: string
  status: number
  ms: number
  ip: string | null
  ua: string | null
}

export function AdminDashboard({ token }: { token: string | null }) {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [posts, setPosts] = useState<AdminPost[]>([])
  const [messages, setMessages] = useState<AdminMessage[]>([])
  const [comments, setComments] = useState<AdminComment[]>([])
  const [loading, setLoading] = useState({ users: false, posts: false, messages: false, comments: false })
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'post' | 'message' | 'comment' | 'user'; id: number } | null>(null)
  const [editUser, setEditUser] = useState<AdminUser | null>(null)
  const [editUsername, setEditUsername] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editRole, setEditRole] = useState<'user' | 'admin'>('user')
  const [savingUser, setSavingUser] = useState(false)
  const [systemInfo, setSystemInfo] = useState<AdminSystemInfo | null>(null)
  const [httpLogs, setHttpLogs] = useState<{
    stats: { maxEntries: number; current: number }
    entries: HttpLogEntry[]
  } | null>(null)
  const [loadingSystem, setLoadingSystem] = useState(false)
  const [httpLogDetail, setHttpLogDetail] = useState<HttpLogEntry | null>(null)

  const fetchUsers = () => {
    if (!API_PREFIX || !token) return
    setLoading((l) => ({ ...l, users: true }))
    fetch(`${API_PREFIX}/admin/users`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => { setUsers(Array.isArray(data) ? data : []); setLoading((l) => ({ ...l, users: false })) })
      .catch(() => setLoading((l) => ({ ...l, users: false })))
  }
  const fetchPosts = () => {
    if (!API_PREFIX || !token) return
    setLoading((l) => ({ ...l, posts: true }))
    fetch(`${API_PREFIX}/admin/posts`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => { setPosts(Array.isArray(data) ? data : []); setLoading((l) => ({ ...l, posts: false })) })
      .catch(() => setLoading((l) => ({ ...l, posts: false })))
  }
  const fetchMessages = () => {
    if (!API_PREFIX || !token) return
    setLoading((l) => ({ ...l, messages: true }))
    fetch(`${API_PREFIX}/admin/messages`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => { setMessages(Array.isArray(data) ? data : []); setLoading((l) => ({ ...l, messages: false })) })
      .catch(() => setLoading((l) => ({ ...l, messages: false })))
  }
  const fetchComments = () => {
    if (!API_PREFIX || !token) return
    setLoading((l) => ({ ...l, comments: true }))
    fetch(`${API_PREFIX}/admin/comments`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => { setComments(Array.isArray(data) ? data : []); setLoading((l) => ({ ...l, comments: false })) })
      .catch(() => setLoading((l) => ({ ...l, comments: false })))
  }

  const loadSystemTab = () => {
    if (!API_PREFIX || !token) return
    setLoadingSystem(true)
    const headers = { Authorization: `Bearer ${token}` }
    Promise.all([
      fetch(`${API_PREFIX}/admin/system-info`, { headers: { ...headers } }).then(async (r) => {
        if (!r.ok) {
          const err = await r.json().catch(() => ({}))
          throw new Error((err as { error?: string }).error || 'Diagnostic indisponible')
        }
        return r.json() as Promise<AdminSystemInfo>
      }),
      fetch(`${API_PREFIX}/admin/http-logs?limit=300`, { headers: { ...headers } }).then(async (r) => {
        if (!r.ok) {
          const err = await r.json().catch(() => ({}))
          throw new Error((err as { error?: string }).error || 'Logs HTTP indisponibles')
        }
        return r.json() as Promise<{ stats: { maxEntries: number; current: number }; entries: HttpLogEntry[] }>
      }),
    ])
      .then(([sys, logs]) => {
        setSystemInfo(sys)
        setHttpLogs(logs)
      })
      .catch((e) => {
        toast.error(e instanceof Error ? e.message : 'Erreur chargement')
        setSystemInfo(null)
        setHttpLogs(null)
      })
      .finally(() => setLoadingSystem(false))
  }

  useEffect(() => { fetchUsers() }, [token])
  useEffect(() => { if (token) fetchPosts() }, [token])
  useEffect(() => { if (token) fetchMessages() }, [token])
  useEffect(() => { if (token) fetchComments() }, [token])
  useEffect(() => { if (token) loadSystemTab() }, [token])

  const handleDelete = async () => {
    if (!deleteTarget || !API_PREFIX || !token) return
    const { type, id } = deleteTarget
    setDeleteTarget(null)
    const path = type === 'user' ? `admin/users/${id}` : type === 'post' ? `admin/posts/${id}` : type === 'message' ? `admin/messages/${id}` : `admin/comments/${id}`
    try {
      const res = await fetch(`${API_PREFIX}/${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Suppression échouée')
      }
      toast.success('Supprimé')
      if (type === 'user') fetchUsers()
      if (type === 'post') fetchPosts()
      if (type === 'message') fetchMessages()
      if (type === 'comment') fetchComments()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Impossible de supprimer')
    }
  }

  const openEditUser = (u: AdminUser) => {
    setEditUser(u)
    setEditUsername(u.username)
    setEditBio(u.bio ?? '')
    setEditRole((u.role === 'admin' ? 'admin' : 'user') as 'user' | 'admin')
  }

  const handleSaveUser = async () => {
    if (!editUser || !API_PREFIX || !token) return
    setSavingUser(true)
    try {
      const res = await fetch(`${API_PREFIX}/admin/users/${editUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ username: editUsername.trim(), bio: editBio.trim(), role: editRole }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur')
      }
      toast.success('Utilisateur mis à jour')
      setEditUser(null)
      fetchUsers()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Impossible de modifier')
    } finally {
      setSavingUser(false)
    }
  }

  const formatDate = (s: string) => (s ? new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '-')
  const formatLogTs = (iso: string) =>
    iso ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' }) : '-'
  const statusClass = (status: number) =>
    status >= 500 ? 'text-destructive font-medium' : status >= 400 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'

  if (!API_PREFIX || !token) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center min-h-[200px]">
        <Shield className="size-12 text-muted-foreground/60 mb-4" />
        <p className="text-title mb-1">Administration</p>
        <p className="text-caption">Configurez VITE_API_URL et connectez-vous en tant qu’admin.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 px-6 py-5 bg-muted/10 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <Shield className="size-6 text-primary" />
          </div>
          <div>
            <h1 className="text-title">Administration</h1>
            <p className="text-caption mt-0.5">Utilisateurs, publications, messages, commentaires, diagnostic et journal des requêtes API.</p>
          </div>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <Tabs defaultValue="users" className="w-full min-w-0 p-6 pb-10">
          <TabsList className="flex h-auto min-h-11 w-full flex-nowrap items-center justify-start gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain bg-muted/30 p-1.5 rounded-xl border border-border/50 [scrollbar-width:thin]">
            <TabsTrigger value="users" className="shrink-0 gap-2 rounded-lg px-3 py-2">
              <Users className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Utilisateurs</span>
            </TabsTrigger>
            <TabsTrigger value="posts" className="shrink-0 gap-2 rounded-lg px-3 py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <FileImage className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Publications</span>
            </TabsTrigger>
            <TabsTrigger value="messages" className="shrink-0 gap-2 rounded-lg px-3 py-2">
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Messages</span>
            </TabsTrigger>
            <TabsTrigger value="comments" className="shrink-0 gap-2 rounded-lg px-3 py-2">
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Commentaires</span>
            </TabsTrigger>
            <TabsTrigger value="system" className="shrink-0 gap-2 rounded-lg px-3 py-2">
              <Activity className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Infos système</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-6">
            {loading.users ? (
              <div className="flex items-center gap-2 text-caption py-8">
                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                Chargement...
              </div>
            ) : users.length === 0 ? (
              <div className="rounded-xl border border-border bg-muted/20 py-12 text-center">
                <Users className="size-10 text-muted-foreground/60 mx-auto mb-3" />
                <p className="text-title mb-1">Aucun utilisateur</p>
                <p className="text-caption">Les utilisateurs apparaîtront ici.</p>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-caption">ID</TableHead>
                      <TableHead className="text-caption">Nom</TableHead>
                      <TableHead className="text-caption">Email</TableHead>
                      <TableHead className="text-caption">Rôle</TableHead>
                      <TableHead className="text-caption">Publications</TableHead>
                      <TableHead className="text-caption">Messages</TableHead>
                      <TableHead className="text-caption">Inscription</TableHead>
                      <TableHead className="w-24"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id} className="text-body">
                        <TableCell>{u.id}</TableCell>
                        <TableCell className="font-medium">{u.username}</TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>
                          <span className={u.role === 'admin' ? 'text-amber-600 dark:text-amber-400 font-medium' : ''}>{u.role}</span>
                        </TableCell>
                        <TableCell>{u.posts_count}</TableCell>
                        <TableCell>{u.messages_count}</TableCell>
                        <TableCell className="text-caption">{formatDate(u.created_at)}</TableCell>
                        <TableCell className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="rounded-lg h-8 w-8" onClick={() => openEditUser(u)} title="Modifier">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="rounded-lg h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'user', id: u.id })} title="Supprimer">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="posts" className="mt-6">
            {loading.posts ? (
              <div className="flex items-center gap-2 text-caption py-8">
                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                Chargement...
              </div>
            ) : posts.length === 0 ? (
              <div className="rounded-xl border border-border bg-muted/20 py-12 text-center">
                <FileImage className="size-10 text-muted-foreground/60 mx-auto mb-3" />
                <p className="text-title mb-1">Aucune publication</p>
                <p className="text-caption">Les publications apparaîtront ici.</p>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-caption">ID</TableHead>
                      <TableHead className="text-caption">Auteur</TableHead>
                      <TableHead className="text-caption">Légende</TableHead>
                      <TableHead className="text-caption">Likes</TableHead>
                      <TableHead className="text-caption">Commentaires</TableHead>
                      <TableHead className="text-caption">Date</TableHead>
                      <TableHead className="w-20"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {posts.map((p) => (
                      <TableRow key={p.id} className="text-body">
                        <TableCell>{p.id}</TableCell>
                        <TableCell className="font-medium">{p.author}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{p.caption || '-'}</TableCell>
                        <TableCell>{p.likes_count}</TableCell>
                        <TableCell>{p.comments_count}</TableCell>
                        <TableCell className="text-caption">{formatDate(p.created_at)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="rounded-lg h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'post', id: p.id })} title="Supprimer">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="messages" className="mt-6">
            {loading.messages ? (
              <div className="flex items-center gap-2 text-caption py-8">
                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                Chargement...
              </div>
            ) : messages.length === 0 ? (
              <div className="rounded-xl border border-border bg-muted/20 py-12 text-center">
                <MessageSquare className="size-10 text-muted-foreground/60 mx-auto mb-3" />
                <p className="text-title mb-1">Aucun message</p>
                <p className="text-caption">Les messages apparaîtront ici.</p>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-caption">ID</TableHead>
                      <TableHead className="text-caption">Serveur / Salon</TableHead>
                      <TableHead className="text-caption">Auteur</TableHead>
                      <TableHead className="text-caption">Contenu</TableHead>
                      <TableHead className="text-caption">Date</TableHead>
                      <TableHead className="w-20"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {messages.map((m) => (
                      <TableRow key={m.id} className="text-body">
                        <TableCell>{m.id}</TableCell>
                        <TableCell>{m.server_name} / {m.channel_name}</TableCell>
                        <TableCell className="font-medium">{m.author}</TableCell>
                        <TableCell className="max-w-[250px] truncate">{m.content || '-'}</TableCell>
                        <TableCell className="text-caption">{formatDate(m.created_at)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="rounded-lg h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'message', id: m.id })} title="Supprimer">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="comments" className="mt-6">
            {loading.comments ? (
              <div className="flex items-center gap-2 text-caption py-8">
                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                Chargement...
              </div>
            ) : comments.length === 0 ? (
              <div className="rounded-xl border border-border bg-muted/20 py-12 text-center">
                <MessageCircle className="size-10 text-muted-foreground/60 mx-auto mb-3" />
                <p className="text-title mb-1">Aucun commentaire</p>
                <p className="text-caption">Les commentaires apparaîtront ici.</p>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-caption">ID</TableHead>
                      <TableHead className="text-caption">Post</TableHead>
                      <TableHead className="text-caption">Auteur</TableHead>
                      <TableHead className="text-caption">Contenu</TableHead>
                      <TableHead className="text-caption">Date</TableHead>
                      <TableHead className="w-20"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {comments.map((c) => (
                      <TableRow key={c.id} className="text-body">
                        <TableCell>{c.id}</TableCell>
                        <TableCell className="max-w-[120px] truncate text-caption" title={c.post_caption}>#{c.post_id}</TableCell>
                        <TableCell className="font-medium">{c.author}</TableCell>
                        <TableCell className="max-w-[250px] truncate">{c.content}</TableCell>
                        <TableCell className="text-caption">{formatDate(c.created_at)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="rounded-lg h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'comment', id: c.id })} title="Supprimer">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="system" className="mt-6 min-h-[min(320px,50vh)] space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-lg"
                onClick={() => loadSystemTab()}
                disabled={loadingSystem}
              >
                {loadingSystem ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Actualiser tout
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-lg"
                disabled={!systemInfo}
                onClick={() => {
                  if (!systemInfo) return
                  void navigator.clipboard.writeText(JSON.stringify(systemInfo, null, 2)).then(() => toast.success('Diagnostic copié'))
                }}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copier diagnostic JSON
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-lg"
                disabled={!httpLogs?.entries?.length}
                onClick={() => {
                  if (!httpLogs?.entries?.length) return
                  void navigator.clipboard.writeText(JSON.stringify(httpLogs, null, 2)).then(() => toast.success('Logs HTTP copiés'))
                }}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copier logs API
              </Button>
            </div>

            {loadingSystem && !systemInfo && !httpLogs ? (
              <div className="flex items-center gap-2 text-caption py-8">
                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                Chargement...
              </div>
            ) : null}

            <div>
              <h2 className="text-title mb-1">Requêtes HTTP récentes</h2>
              <p className="text-caption mb-3">
                Mémoire serveur uniquement (redémarrage du backend = journal vide). Les fichiers statiques sous{' '}
                <code className="text-xs">/upload</code> ne sont pas journalisés. Cliquez sur une ligne pour le détail.
              </p>
              {httpLogs ? (
                <p className="text-caption mb-2">
                  Tampon : {httpLogs.stats.current} / {httpLogs.stats.maxEntries} entrées
                </p>
              ) : null}
              {httpLogs && httpLogs.entries.length === 0 ? (
                <div className="rounded-xl border border-border bg-muted/20 py-8 text-center text-caption">
                  Aucune requête enregistrée pour l’instant.
                </div>
              ) : httpLogs && httpLogs.entries.length > 0 ? (
                <div className="rounded-xl border border-border bg-card overflow-hidden max-h-[min(55vh,480px)] overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-caption w-[140px] shrink-0">Heure</TableHead>
                        <TableHead className="text-caption w-16">Méth.</TableHead>
                        <TableHead className="text-caption min-w-[120px]">Chemin</TableHead>
                        <TableHead className="text-caption w-14">Statut</TableHead>
                        <TableHead className="text-caption w-14">ms</TableHead>
                        <TableHead className="text-caption max-w-[100px]">IP</TableHead>
                        <TableHead className="text-caption min-w-[120px]">User-Agent</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {httpLogs.entries.map((row, i) => (
                        <TableRow
                          key={`${row.ts}-${i}-${row.path}`}
                          className="text-body cursor-pointer hover:bg-muted/60 border-border/50"
                          title="Cliquer pour voir le détail"
                          onClick={() => setHttpLogDetail(row)}
                          tabIndex={0}
                          aria-label={`Détail : ${row.method} ${row.path}`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              setHttpLogDetail(row)
                            }
                          }}
                        >
                          <TableCell className="text-caption align-top whitespace-nowrap">{formatLogTs(row.ts)}</TableCell>
                          <TableCell className="font-mono text-xs align-top">{row.method}</TableCell>
                          <TableCell className="font-mono text-xs align-top break-all max-w-[min(40vw,320px)]">{row.path}</TableCell>
                          <TableCell className={`align-top font-mono text-xs ${statusClass(row.status)}`}>{row.status}</TableCell>
                          <TableCell className="text-caption align-top">{row.ms}</TableCell>
                          <TableCell className="text-caption align-top truncate max-w-[100px]" title={row.ip ?? ''}>
                            {row.ip ?? '—'}
                          </TableCell>
                          <TableCell className="text-caption align-top max-w-[200px] truncate" title={row.ua ?? ''}>
                            {row.ua ?? '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : !loadingSystem ? (
                <div className="rounded-xl border border-border bg-muted/20 py-8 text-center text-caption">Logs indisponibles.</div>
              ) : null}
            </div>

            <div>
              <h2 className="text-title mb-1">Diagnostic système (JSON)</h2>
              {systemInfo ? (
                <div className="rounded-xl border border-border bg-muted/30 min-h-[200px] max-h-[calc(100vh-14rem)] overflow-hidden flex flex-col">
                  <pre className="text-xs font-mono p-4 text-foreground whitespace-pre-wrap break-words overflow-auto flex-1 min-h-0">
                    {JSON.stringify(systemInfo, null, 2)}
                  </pre>
                </div>
              ) : !loadingSystem ? (
                <div className="rounded-xl border border-border bg-muted/20 py-12 text-center">
                  <Activity className="size-10 text-muted-foreground/60 mx-auto mb-3" />
                  <p className="text-title mb-1">Aucune donnée</p>
                  <p className="text-caption">Cliquez sur Actualiser tout.</p>
                </div>
              ) : null}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={!!httpLogDetail} onOpenChange={(o) => !o && setHttpLogDetail(null)}>
        <DialogContent className="sm:max-w-lg max-h-[min(90vh,560px)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-title">Détail de la requête HTTP</DialogTitle>
          </DialogHeader>
          {httpLogDetail && (
            <div className="space-y-4 py-2">
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-caption mb-1">Horodatage</dt>
                  <dd className="font-mono text-body break-all">{formatLogTs(httpLogDetail.ts)}</dd>
                  <dd className="font-mono text-caption break-all mt-1 opacity-80">{httpLogDetail.ts}</dd>
                </div>
                <div>
                  <dt className="text-caption mb-1">Méthode</dt>
                  <dd className="font-mono text-body">{httpLogDetail.method}</dd>
                </div>
                <div>
                  <dt className="text-caption mb-1">Chemin complet</dt>
                  <dd className="font-mono text-body break-all whitespace-pre-wrap">{httpLogDetail.path}</dd>
                </div>
                <div className="flex flex-wrap gap-6">
                  <div>
                    <dt className="text-caption mb-1">Statut HTTP</dt>
                    <dd className={`font-mono font-medium ${statusClass(httpLogDetail.status)}`}>{httpLogDetail.status}</dd>
                  </div>
                  <div>
                    <dt className="text-caption mb-1">Durée</dt>
                    <dd className="font-mono text-body">{httpLogDetail.ms} ms</dd>
                  </div>
                </div>
                <div>
                  <dt className="text-caption mb-1">Adresse IP</dt>
                  <dd className="font-mono text-body break-all">{httpLogDetail.ip ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-caption mb-1">User-Agent</dt>
                  <dd className="font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">{httpLogDetail.ua ?? '—'}</dd>
                </div>
              </dl>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto rounded-lg"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(JSON.stringify(httpLogDetail, null, 2))
                    .then(() => toast.success('Entrée copiée'))
                }}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copier cette entrée (JSON)
              </Button>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setHttpLogDetail(null)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editUser} onOpenChange={(o) => !o && setEditUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-title">Modifier l'utilisateur</DialogTitle>
          </DialogHeader>
          {editUser && (
            <div className="space-y-4 py-4">
              <p className="text-caption">Email (non modifiable) : {editUser.email}</p>
              <div className="space-y-2">
                <Label htmlFor="edit-username">Nom d&apos;utilisateur</Label>
                <Input
                  id="edit-username"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  placeholder="Nom"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-bio">Biographie</Label>
                <Textarea
                  id="edit-bio"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Bio..."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role">Rôle</Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      id="edit-role"
                      className="w-full justify-between font-normal text-foreground bg-input-background hover:bg-accent/80"
                    >
                      {editRole === 'admin' ? 'Administrateur' : 'Utilisateur'}
                      <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    className="min-w-[var(--radix-dropdown-menu-trigger-width)] border-border bg-popover text-popover-foreground"
                  >
                    <DropdownMenuItem
                      className={editRole === 'user' ? 'bg-accent' : ''}
                      onClick={() => setEditRole('user')}
                    >
                      Utilisateur
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className={editRole === 'admin' ? 'bg-accent' : ''}
                      onClick={() => setEditRole('admin')}
                    >
                      Administrateur
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>Annuler</Button>
            <Button onClick={handleSaveUser} disabled={savingUser || !editUsername.trim()}>
              {savingUser ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-title">Supprimer ?</AlertDialogTitle>
            <AlertDialogDescription className="text-body">
              {deleteTarget?.type === 'user'
                ? "L'utilisateur et toutes ses données (publications, messages, etc.) seront supprimés. Cette action est irréversible."
                : 'Cette action est irréversible. Confirmer la suppression ?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
