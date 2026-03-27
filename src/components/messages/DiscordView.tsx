import { useState, useEffect, useCallback } from 'react'
import { MessageCircle, Hash, Mic, MessageSquare } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '../ui/button'
import { ServerList } from './ServerList'
import { ChannelSidebar } from './ChannelSidebar'
import { ChatView } from './ChatView'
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
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { toast } from 'sonner'
import type { Server, Channel, Message } from '@/types'
import { FriendsPanel } from './FriendsPanel'

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const API_PREFIX = API_BASE.endsWith('/api') ? API_BASE : `${API_BASE}/api`
/** Base URL pour les fichiers statiques (backend sert /upload à la racine, pas sous /api) */
const UPLOAD_BASE = API_BASE.replace(/\/api\/?$/, '')

export function DiscordView() {
  const { isAuthenticated, token, user } = useAuth()
  const [servers, setServers] = useState<Server[]>([])
  const [selectedServer, setSelectedServer] = useState<Server | null>(null)
  const [channels, setChannels] = useState<Channel[]>([])
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [createServerOpen, setCreateServerOpen] = useState(false)
  const [joinServerOpen, setJoinServerOpen] = useState(false)
  const [joinServerId, setJoinServerId] = useState('')
  const [joiningServer, setJoiningServer] = useState(false)
  const [createChannelOpen, setCreateChannelOpen] = useState(false)
  const [newServerName, setNewServerName] = useState('')
  const [newServerIconFile, setNewServerIconFile] = useState<File | null>(null)
  const [newChannelName, setNewChannelName] = useState('')
  const [newChannelType, setNewChannelType] = useState<'text' | 'voice'>('text')
  const [newChannelUserLimit, setNewChannelUserLimit] = useState(0)
  const [creatingServer, setCreatingServer] = useState(false)
  const [creatingChannel, setCreatingChannel] = useState(false)
  const [editChannel, setEditChannel] = useState<Channel | null>(null)
  const [editChannelName, setEditChannelName] = useState('')
  const [editChannelUserLimit, setEditChannelUserLimit] = useState(0)
  const [channelToDelete, setChannelToDelete] = useState<Channel | null>(null)
  const [renamingChannel, setRenamingChannel] = useState(false)
  const [editServer, setEditServer] = useState<Server | null>(null)
  const [editServerName, setEditServerName] = useState('')
  const [editServerIconFile, setEditServerIconFile] = useState<File | null>(null)
  const [removeServerIcon, setRemoveServerIcon] = useState(false)
  const [serverToDelete, setServerToDelete] = useState<Server | null>(null)
  const [savingServer, setSavingServer] = useState(false)
  const [friendsOpen, setFriendsOpen] = useState(false)
  const [voiceChannelCounts, setVoiceChannelCounts] = useState<Record<number, number>>({})

  const fetchServers = useCallback(async () => {
    if (!API_PREFIX || !token) return
    const res = await fetch(`${API_PREFIX}/servers`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
    if (!res?.ok) {
      if (res?.status === 404) toast.error('Route /api/servers introuvable. Vérifiez que le backend est démarré (port 8001) puis lancez "npm run dev:all".')
      return
    }
    const data = await res.json().catch(() => [])
    setServers(Array.isArray(data) ? data : [])
  }, [token])

  const fetchChannels = useCallback(async () => {
    if (!selectedServer || !API_PREFIX || !token) return
    const res = await fetch(`${API_PREFIX}/servers/${selectedServer.id}/channels`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) return
    const data = await res.json().catch(() => [])
    setChannels(Array.isArray(data) ? data : [])
  }, [selectedServer, API_PREFIX, token])

  const fetchMessages = useCallback(async () => {
    if (!selectedChannel || selectedChannel.type !== 'text' || !API_PREFIX || !token) return
    const res = await fetch(`${API_PREFIX}/channels/${selectedChannel.id}/messages`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) return
    const data = await res.json().catch(() => [])
    setMessages(Array.isArray(data) ? data : [])
  }, [selectedChannel, API_PREFIX, token])

  useEffect(() => {
    if (isAuthenticated && API_PREFIX && token) fetchServers()
    else setServers([])
  }, [isAuthenticated, API_PREFIX, token, fetchServers])

  useEffect(() => {
    if (!selectedServer || !API_PREFIX || !token) {
      setChannels([])
      setSelectedChannel(null)
      return
    }
    let cancelled = false
    fetch(`${API_PREFIX}/servers/${selectedServer.id}/channels`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => { if (!cancelled) setChannels(Array.isArray(data) ? data : []) })
      .catch(() => { if (!cancelled) setChannels([]) })
    return () => { cancelled = true }
  }, [selectedServer, API_PREFIX, token])

  useEffect(() => {
    setVoiceChannelCounts({})
  }, [selectedServer?.id])

  /** Compteurs vocaux pour tous les comptes (le WS ne met à jour que le client dans l’appel) */
  useEffect(() => {
    if (!selectedServer || !API_PREFIX || !token) return
    let cancelled = false
    const fetchOccupancy = async () => {
      const res = await fetch(`${API_PREFIX}/servers/${selectedServer.id}/voice-occupancy`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null)
      if (!res?.ok || cancelled) return
      const data = await res.json().catch(() => ({}))
      const c = data.counts as Record<string, number> | undefined
      if (!c || cancelled) return
      setVoiceChannelCounts((prev) => {
        const next = { ...prev }
        for (const [k, v] of Object.entries(c)) next[Number(k)] = Number(v)
        return next
      })
    }
    void fetchOccupancy()
    const t = setInterval(fetchOccupancy, 2500)
    return () => {
      cancelled = true
      clearInterval(t)
    }
  }, [selectedServer, API_PREFIX, token])

  useEffect(() => {
    if (!selectedServer || !API_PREFIX || !token) return
    if (selectedChannel?.type !== 'voice') return
    let cancelled = false
    fetch(`${API_PREFIX}/servers/${selectedServer.id}/voice-occupancy`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { counts?: Record<string, number> } | null) => {
        const c = data?.counts
        if (!c || cancelled) return
        setVoiceChannelCounts((prev) => {
          const next = { ...prev }
          for (const [k, v] of Object.entries(c)) next[Number(k)] = Number(v)
          return next
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [selectedChannel?.id, selectedChannel?.type, selectedServer, API_PREFIX, token])

  useEffect(() => {
    if (!selectedChannel || selectedChannel.type !== 'text' || !API_PREFIX || !token) {
      setMessages([])
      return
    }
    let cancelled = false
    fetch(`${API_PREFIX}/channels/${selectedChannel.id}/messages`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => { if (!cancelled) setMessages(Array.isArray(data) ? data : []) })
      .catch(() => { if (!cancelled) setMessages([]) })
    return () => { cancelled = true }
  }, [selectedChannel, API_PREFIX, token])

  // Rafraîchir serveurs, salons et messages quand on revient sur l’onglet
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return
      if (API_PREFIX && token) {
        fetchServers()
        if (selectedServer) fetchChannels()
        if (selectedChannel && selectedChannel.type === 'text') fetchMessages()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [API_PREFIX, token, selectedServer, selectedChannel, fetchServers, fetchChannels, fetchMessages])

  // Polling : rafraîchir les messages du salon toutes les 5 s
  const MESSAGES_POLL_MS = 5000
  useEffect(() => {
    if (!selectedChannel || selectedChannel.type !== 'text' || !API_PREFIX || !token) return
    const t = setInterval(fetchMessages, MESSAGES_POLL_MS)
    return () => clearInterval(t)
  }, [selectedChannel, API_PREFIX, token, fetchMessages])

  // Polling : rafraîchir la liste des salons toutes les 15 s
  const CHANNELS_POLL_MS = 15000
  useEffect(() => {
    if (!selectedServer || !API_PREFIX || !token) return
    const t = setInterval(fetchChannels, CHANNELS_POLL_MS)
    return () => clearInterval(t)
  }, [selectedServer, API_PREFIX, token, fetchChannels])

  const handleCreateServer = async () => {
    const name = newServerName.trim()
    if (!name) {
      toast.error('Nom du serveur requis')
      return
    }
    if (!API_PREFIX || !token) return
    setCreatingServer(true)
    try {
      let icon_url: string | null = null
      if (newServerIconFile && newServerIconFile.type.startsWith('image/')) {
        const form = new FormData()
        form.append('image', newServerIconFile)
        const up = await fetch(`${API_PREFIX}/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form })
        if (up.ok) {
          const data = await up.json()
          icon_url = data.url ?? null
          if (import.meta.env.DEV) console.log('[Upload icône] réponse:', data, '→ icon_url:', icon_url)
        }
      }
      const createBody = { name, icon_url }
      if (import.meta.env.DEV) console.log('[Création serveur] body envoyé:', createBody)
      const res = await fetch(`${API_PREFIX}/servers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(createBody),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur')
      }
      const server = await res.json()
      const serverWithRole = { ...server, my_role: 'owner' as const }
      setServers((prev) => [...prev, serverWithRole])
      setSelectedServer(serverWithRole)
      setChannels([])
      setSelectedChannel(null)
      setNewServerName('')
      setNewServerIconFile(null)
      setCreateServerOpen(false)
      toast.success('Serveur créé')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setCreatingServer(false)
    }
  }

  const handleJoinServer = async () => {
    const id = parseInt(joinServerId.trim(), 10)
    if (!id || id < 1) {
      toast.error('Entrez un ID de serveur valide (nombre positif)')
      return
    }
    if (!API_PREFIX || !token) return
    setJoiningServer(true)
    try {
      const res = await fetch(`${API_PREFIX}/servers/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ serverId: id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Erreur')
      }
      const serverWithRole = { ...data, my_role: data.my_role || 'member' as const }
      setServers((prev) => [...prev, serverWithRole])
      setSelectedServer(serverWithRole)
      setChannels([])
      setSelectedChannel(null)
      setJoinServerId('')
      setJoinServerOpen(false)
      toast.success(`Vous avez rejoint « ${serverWithRole.name} »`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setJoiningServer(false)
    }
  }

  const handleCreateChannel = async () => {
    const name = newChannelName.trim()
    if (!name) {
      toast.error('Nom du salon requis')
      return
    }
    if (!selectedServer || !API_PREFIX || !token) return
    setCreatingChannel(true)
    try {
      const body: { name: string; type: 'text' | 'voice'; user_limit?: number } = { name, type: newChannelType }
      if (newChannelType === 'voice') body.user_limit = newChannelUserLimit <= 0 ? 0 : Math.min(99, newChannelUserLimit)
      const res = await fetch(`${API_PREFIX}/servers/${selectedServer.id}/channels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Droits insuffisants')
      }
      const channel = await res.json()
      setChannels((prev) => [...prev, channel])
      setNewChannelName('')
      setNewChannelUserLimit(0)
      setCreateChannelOpen(false)
      toast.success('Salon créé')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setCreatingChannel(false)
    }
  }

  const handleEditServer = (server: Server) => {
    setEditServer(server)
    setEditServerName(server.name)
    setEditServerIconFile(null)
    setRemoveServerIcon(false)
  }

  const handleSaveServer = async () => {
    if (!editServer || !API_PREFIX || !token) return
    const name = editServerName.trim()
    if (!name) {
      toast.error('Nom du serveur requis')
      return
    }
    setSavingServer(true)
    try {
      let icon_url: string | null = removeServerIcon ? null : (editServer.icon_url ?? null)
      if (editServerIconFile && editServerIconFile.type.startsWith('image/')) {
        const form = new FormData()
        form.append('image', editServerIconFile)
        const up = await fetch(`${API_PREFIX}/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form })
        if (up.ok) {
          const data = await up.json()
          icon_url = data.url ?? null
          if (import.meta.env.DEV) console.log('[Upload icône] réponse:', data, '→ icon_url:', icon_url)
        }
      }
      const updateBody = { name, icon_url }
      if (import.meta.env.DEV) console.log('[Mise à jour serveur] body envoyé:', updateBody)
      const res = await fetch(`${API_PREFIX}/servers/${editServer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(updateBody),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur')
      }
      const updated = await res.json()
      setServers((prev) => prev.map((s) => (s.id === editServer.id ? { ...s, ...updated, my_role: s.my_role } : s)))
      if (selectedServer?.id === editServer.id) setSelectedServer((prev) => (prev && prev.id === editServer.id ? { ...prev, ...updated, my_role: prev.my_role } : prev))
      setEditServer(null)
      setEditServerName('')
      setEditServerIconFile(null)
      setRemoveServerIcon(false)
      toast.success('Serveur mis à jour')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setSavingServer(false)
    }
  }

  const handleDeleteServerConfirm = async () => {
    if (!serverToDelete || !API_PREFIX || !token) return
    try {
      const res = await fetch(`${API_PREFIX}/servers/${serverToDelete.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur')
      }
      setServers((prev) => prev.filter((s) => s.id !== serverToDelete.id))
      if (selectedServer?.id === serverToDelete.id) {
        setSelectedServer(null)
        setSelectedChannel(null)
      }
      setServerToDelete(null)
      setEditServer(null)
      toast.success('Serveur supprimé')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    }
  }

  const handleRenameChannel = (channel: Channel) => {
    setEditChannel(channel)
    setEditChannelName(channel.name)
    setEditChannelUserLimit(channel.type === 'voice' ? (channel.user_limit ?? 0) : 0)
  }

  const handleRenameSubmit = async () => {
    const name = editChannelName.trim()
    if (!name || !editChannel || !API_PREFIX || !token) return
    setRenamingChannel(true)
    try {
      const putBody: { name: string; user_limit?: number | null } = { name }
      if (editChannel.type === 'voice') {
        putBody.user_limit = editChannelUserLimit <= 0 ? null : Math.min(99, editChannelUserLimit)
      }
      const res = await fetch(`${API_PREFIX}/channels/${editChannel.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(putBody),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur')
      }
      const updatedChannel = { ...editChannel, name }
      if (editChannel.type === 'voice') {
        updatedChannel.user_limit = editChannelUserLimit <= 0 ? null : Math.min(99, editChannelUserLimit)
      }
      setChannels((prev) => prev.map((c) => (c.id === editChannel.id ? { ...c, ...updatedChannel } : c)))
      if (selectedChannel?.id === editChannel.id) setSelectedChannel((prev) => (prev ? { ...prev, ...updatedChannel } : null))
      setEditChannel(null)
      setEditChannelName('')
      setEditChannelUserLimit(0)
      toast.success('Salon mis à jour')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setRenamingChannel(false)
    }
  }

  const handleDeleteChannel = (channel: Channel) => {
    setChannelToDelete(channel)
  }

  const handleDeleteConfirm = async () => {
    if (!channelToDelete || !API_PREFIX || !token) return
    try {
      const res = await fetch(`${API_PREFIX}/channels/${channelToDelete.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur')
      }
      setChannels((prev) => prev.filter((c) => c.id !== channelToDelete.id))
      if (selectedChannel?.id === channelToDelete.id) setSelectedChannel(null)
      setChannelToDelete(null)
      toast.success('Salon supprimé')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur')
    }
  }

  const handleSendMessage = async (content: string) => {
    if (!selectedChannel || selectedChannel.type !== 'text' || !API_PREFIX || !token) return
    try {
      const res = await fetch(`${API_PREFIX}/channels/${selectedChannel.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content }),
      })
      if (!res.ok) throw new Error('Envoi échoué')
      const msg = await res.json()
      setMessages((prev) => [...prev, msg])
    } catch {
      toast.error('Impossible d\'envoyer le message')
    }
  }

  const handleEditChannelMessage = useCallback(
    async (messageId: number, content: string) => {
      if (!API_PREFIX || !token) return
      const res = await fetch(`${API_PREFIX}/messages/${messageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content }),
      })
      if (!res.ok) {
        const raw = await res.text()
        let detail = raw
        try {
          const j = JSON.parse(raw) as { error?: string }
          detail = j.error || raw
        } catch {
          /* réponse non-JSON */
        }
        throw new Error(detail.trim() || `Erreur HTTP ${res.status}`)
      }
      toast.success('Message modifié')
      await fetchMessages()
    },
    [API_PREFIX, token, fetchMessages],
  )

  const handleDeleteChannelMessage = useCallback(
    async (messageId: number) => {
      if (!API_PREFIX || !token) return
      const res = await fetch(`${API_PREFIX}/messages/${messageId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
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
      toast.success('Message supprimé')
      await fetchMessages()
    },
    [API_PREFIX, token, fetchMessages],
  )

  const canManageChannels = selectedServer && (selectedServer.my_role === 'owner' || selectedServer.my_role === 'admin')

  if (!isAuthenticated) {
    return (
      <div className="py-12 text-center">
        <p className="text-caption">Connectez-vous pour accéder aux messages.</p>
      </div>
    )
  }

  if (!API_BASE) {
  return (
<div className="flex flex-1 min-h-0 rounded-none border border-border border-t-0 border-b-0 bg-card/95 backdrop-blur-sm shadow-lg overflow-hidden">
    <aside className="w-60 border-r border-border flex flex-col bg-muted/20 p-4">
          <h2 className="text-title flex items-center gap-2">
            <MessageCircle className="size-5" /> Messages
          </h2>
          <p className="text-caption mt-4">
            Démarrez le backend (port 8001 par défaut) pour créer des serveurs et salons.
          </p>
      </aside>
      <main className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
        <Hash className="size-16 mb-4 opacity-50" />
          <p className="text-center text-body">Vue Messages : configurez VITE_API_URL pour utiliser les serveurs.</p>
        </main>
      </div>
    )
  }

  return (
    <div className="flex flex-1 min-h-0 rounded-none border border-border border-t-0 border-b-0 bg-card/95 backdrop-blur-sm shadow-lg overflow-hidden">
      <ServerList
        servers={servers}
        selectedId={friendsOpen ? null : selectedServer?.id ?? null}
        friendsSelected={friendsOpen}
        onSelect={(server) => {
          setFriendsOpen(false)
          setSelectedServer(server)
        }}
        onCreateServer={() => setCreateServerOpen(true)}
        onJoinServer={() => setJoinServerOpen(true)}
        onOpenFriends={() => {
          setFriendsOpen(true)
          setSelectedChannel(null)
        }}
        uploadBaseUrl={UPLOAD_BASE}
        onEditServer={(s) => s.my_role === 'owner' && handleEditServer(s)}
      />
      {friendsOpen ? (
        <FriendsPanel
          open={true}
          onOpenChange={setFriendsOpen}
          apiPrefix={API_PREFIX}
          token={token}
          asPage
          currentUserId={user?.id}
        />
      ) : selectedServer ? (
        <>
          <ChannelSidebar
            serverName={selectedServer.name}
            channels={channels}
            selectedChannelId={selectedChannel?.id ?? null}
            onSelectChannel={setSelectedChannel}
            onCreateChannel={canManageChannels ? () => setCreateChannelOpen(true) : undefined}
            canManageChannels={!!canManageChannels}
            onRenameChannel={canManageChannels ? handleRenameChannel : undefined}
            onDeleteChannel={canManageChannels ? handleDeleteChannel : undefined}
            voiceChannelCounts={voiceChannelCounts}
          />
          <ChatView
            channel={selectedChannel}
            messages={messages}
            onSendMessage={handleSendMessage}
            canModerate={!!canManageChannels}
            onEditMessage={handleEditChannelMessage}
            onDeleteMessage={handleDeleteChannelMessage}
            token={token}
            apiBase={API_BASE}
            currentUserId={user?.id}
            currentUsername={user?.username}
            currentUserAvatar={user?.avatar_url ?? user?.avatar ?? ''}
            onVoiceChannelParticipantsChange={(channelId, count) => setVoiceChannelCounts((prev) => ({ ...prev, [channelId]: count }))}
          />
        </>
      ) : null}
      {!friendsOpen && !selectedServer && (
        <main className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
          <div className="rounded-full bg-muted/50 p-6 mb-4">
            <Hash className="size-12 opacity-70" />
          </div>
          <p className="text-title mb-1">Bienvenue dans Messages</p>
          <p className="text-caption text-center max-w-xs">Sélectionnez un serveur à gauche ou créez-en un avec le bouton +.</p>
      </main>
      )}

      <Dialog open={createServerOpen} onOpenChange={(o) => { setCreateServerOpen(o); if (!o) { setNewServerName(''); setNewServerIconFile(null) } }}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Créer un serveur</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Icône</Label>
              <div className="flex items-center gap-3">
                <label className="flex flex-col items-center gap-1 cursor-pointer">
                  <span className="rounded-full size-14 flex items-center justify-center bg-muted border border-border overflow-hidden">
                    {newServerIconFile ? (
                      <img src={URL.createObjectURL(newServerIconFile)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <MessageCircle className="size-7 text-muted-foreground" />
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">Choisir une image</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setNewServerIconFile(e.target.files?.[0] ?? null)} />
                </label>
                {newServerIconFile && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setNewServerIconFile(null)}>Retirer</Button>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="server-name">Nom du serveur</Label>
              <Input
                id="server-name"
                placeholder="Mon serveur"
                value={newServerName}
                onChange={(e) => setNewServerName(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateServerOpen(false)}>Annuler</Button>
            <Button onClick={handleCreateServer} disabled={creatingServer || !newServerName.trim()}>
              {creatingServer ? 'Création...' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={joinServerOpen} onOpenChange={(o) => { setJoinServerOpen(o); if (!o) setJoinServerId('') }}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Rejoindre un serveur</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Entrez l&apos;ID du serveur (partagé par un ami ou l&apos;administrateur du serveur).</p>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="join-server-id">ID du serveur</Label>
              <Input
                id="join-server-id"
                type="text"
                inputMode="numeric"
                placeholder="Ex. 1"
                value={joinServerId}
                onChange={(e) => setJoinServerId(e.target.value.replace(/\D/g, ''))}
                disabled={joiningServer}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setJoinServerOpen(false); setJoinServerId('') }}>Annuler</Button>
            <Button onClick={handleJoinServer} disabled={joiningServer || !joinServerId.trim()}>
              {joiningServer ? 'Connexion...' : 'Rejoindre'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editServer} onOpenChange={(o) => { if (!o) { setEditServer(null); setEditServerName(''); setEditServerIconFile(null); setRemoveServerIcon(false) } }}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Paramètres du serveur</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Icône</Label>
              <div className="flex items-center gap-3">
                <label className="flex flex-col items-center gap-1 cursor-pointer">
                  <span className="rounded-full size-14 flex items-center justify-center bg-muted border border-border overflow-hidden">
                    {editServerIconFile ? (
                      <img src={URL.createObjectURL(editServerIconFile)} alt="" className="w-full h-full object-cover" />
                    ) : editServer?.icon_url && UPLOAD_BASE && !removeServerIcon ? (
                      <img src={`${UPLOAD_BASE}${editServer.icon_url.startsWith('/') ? '' : '/'}${editServer.icon_url}`} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <MessageCircle className="size-7 text-muted-foreground" />
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">Changer l&apos;image</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setEditServerIconFile(e.target.files?.[0] ?? null)} />
                </label>
                {(editServerIconFile || editServer?.icon_url) && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => { setEditServerIconFile(null); setRemoveServerIcon(true) }}>Retirer l&apos;icône</Button>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-server-name">Nom du serveur</Label>
              <Input
                id="edit-server-name"
                placeholder="Mon serveur"
                value={editServerName}
                onChange={(e) => setEditServerName(e.target.value)}
              />
            </div>
            <div className="pt-2 border-t">
              <Button variant="destructive" onClick={() => { setServerToDelete(editServer ?? null); setEditServer(null); setEditServerName(''); setEditServerIconFile(null) }} className="w-full">
                Supprimer le serveur
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditServer(null); setEditServerName(''); setEditServerIconFile(null); setRemoveServerIcon(false) }}>Annuler</Button>
            <Button onClick={handleSaveServer} disabled={savingServer || !editServerName.trim()}>
              {savingServer ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!serverToDelete} onOpenChange={(o) => { if (!o) setServerToDelete(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le serveur ?</AlertDialogTitle>
            <AlertDialogDescription>
              {serverToDelete ? `« ${serverToDelete.name} » sera supprimé définitivement avec tous ses salons et messages. Cette action est irréversible.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteServerConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={createChannelOpen} onOpenChange={(o) => { setCreateChannelOpen(o); if (!o) { setNewChannelName(''); setNewChannelType('text'); setNewChannelUserLimit(0) } }}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Créer un salon</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="channel-name">Nom du salon</Label>
              <Input
                id="channel-name"
                placeholder="général"
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Type de salon</Label>
              <div className="grid grid-cols-2 gap-3">
                <label
                  onClick={() => setNewChannelType('text')}
                  className={`flex flex-col gap-1 p-3 rounded-lg border-2 cursor-pointer transition-all duration-200 ease-out ${
                    newChannelType === 'text'
                      ? 'border-primary bg-primary/10 scale-105 shadow-md ring-2 ring-primary/20'
                      : 'border-border hover:border-muted-foreground/50 scale-100'
                  }`}
                >
                  <input type="radio" name="channelType" checked={newChannelType === 'text'} onChange={() => setNewChannelType('text')} className="sr-only" />
                  <span className="flex items-center gap-2 font-medium">
                    <MessageSquare className="size-5" />
                    Messagerie (texte)
                  </span>
                  <span className="text-xs text-muted-foreground">Écrire et partager des messages</span>
                </label>
                <label
                  onClick={() => setNewChannelType('voice')}
                  className={`flex flex-col gap-1 p-3 rounded-lg border-2 cursor-pointer transition-all duration-200 ease-out ${
                    newChannelType === 'voice'
                      ? 'border-primary bg-primary/10 scale-105 shadow-md ring-2 ring-primary/20'
                      : 'border-border hover:border-muted-foreground/50 scale-100'
                  }`}
                >
                  <input type="radio" name="channelType" checked={newChannelType === 'voice'} onChange={() => setNewChannelType('voice')} className="sr-only" />
                  <span className="flex items-center gap-2 font-medium">
                    <Mic className="size-5" />
                    Vocal
                  </span>
                  <span className="text-xs text-muted-foreground">Discuter à la voix (à venir)</span>
                </label>
              </div>
            </div>
            {newChannelType === 'voice' && (
              <div className="space-y-2">
                <Label htmlFor="channel-user-limit">Limite de personnes</Label>
                <Input
                  id="channel-user-limit"
                  type="number"
                  min={0}
                  max={99}
                  placeholder="0 = illimité"
                  value={newChannelUserLimit || ''}
                  onChange={(e) => setNewChannelUserLimit(Math.min(99, parseInt(e.target.value, 10) || 0))}
                />
                <p className="text-xs text-muted-foreground">0 = illimité. Vous pourrez modifier cette limite plus tard.</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateChannelOpen(false)}>Annuler</Button>
            <Button onClick={handleCreateChannel} disabled={creatingChannel || !newChannelName.trim()}>
              {creatingChannel ? 'Création...' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editChannel} onOpenChange={(o) => { if (!o) { setEditChannel(null); setEditChannelName(''); setEditChannelUserLimit(0) } }}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{editChannel?.type === 'voice' ? 'Modifier le salon vocal' : 'Renommer le salon'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-channel-name">Nom du salon</Label>
              <Input
                id="edit-channel-name"
                placeholder="général"
                value={editChannelName}
                onChange={(e) => setEditChannelName(e.target.value)}
              />
            </div>
            {editChannel?.type === 'voice' && (
              <div className="space-y-2">
                <Label htmlFor="edit-channel-user-limit">Limite de personnes</Label>
                <Input
                  id="edit-channel-user-limit"
                  type="number"
                  min={0}
                  max={99}
                  placeholder="0 = illimité"
                  value={editChannelUserLimit || ''}
                  onChange={(e) => setEditChannelUserLimit(Math.min(99, parseInt(e.target.value, 10) || 0))}
                />
                <p className="text-xs text-muted-foreground">0 = illimité.</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditChannel(null); setEditChannelName(''); setEditChannelUserLimit(0) }}>Annuler</Button>
            <Button onClick={handleRenameSubmit} disabled={renamingChannel || !editChannelName.trim()}>
              {renamingChannel ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!channelToDelete} onOpenChange={(o) => { if (!o) setChannelToDelete(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le salon ?</AlertDialogTitle>
            <AlertDialogDescription>
              {channelToDelete ? `« ${channelToDelete.name} » sera supprimé définitivement. Cette action est irréversible.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
