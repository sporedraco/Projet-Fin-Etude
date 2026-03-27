import { useState, useRef, useEffect } from 'react'
import { MoreVertical, Pencil, Send, Trash2 } from 'lucide-react'
import type { Channel, Message } from '@/types'
import { cn } from '@/lib/utils'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { VoiceCallView } from '../calls/VoiceCallView'
import { toast } from 'sonner'

interface ChatViewProps {
  channel: Channel | null
  messages: Message[]
  onSendMessage: (content: string) => void
  /** Modération : supprimer les messages des autres */
  canModerate?: boolean
  onEditMessage?: (messageId: number, content: string) => Promise<void>
  onDeleteMessage?: (messageId: number) => Promise<void>
  /** Pour les salons vocaux : token, URL de l'API, userId et username */
  token?: string | null
  apiBase?: string
  currentUserId?: number
  currentUsername?: string
  currentUserAvatar?: string
  /** Compteur participants salon vocal (pour la sidebar) */
  onVoiceChannelParticipantsChange?: (channelId: number, count: number) => void
}

export function ChatView({
  channel,
  messages,
  onSendMessage,
  canModerate = false,
  onEditMessage,
  onDeleteMessage,
  token,
  apiBase,
  currentUserId,
  currentUsername,
  currentUserAvatar,
  onVoiceChannelParticipantsChange,
}: ChatViewProps) {
  const [input, setInput] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = () => {
    const t = input.trim()
    if (!t) return
    onSendMessage(t)
    setInput('')
  }

  if (!channel) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-card">
        <div className="rounded-full bg-muted/50 p-6 mb-4">
          <Send className="size-12 opacity-70" />
        </div>
        <p className="text-title mb-1">Aucun salon sélectionné</p>
        <p className="text-caption">Choisissez un salon dans la liste à gauche.</p>
      </main>
    )
  }

  if (channel.type === 'voice') {
    return (
      <VoiceCallView
        channel={channel}
        token={token ?? null}
        apiBase={apiBase ?? ''}
        currentUserId={currentUserId}
        currentUsername={currentUsername}
        currentUserAvatar={currentUserAvatar}
        onParticipantsCountChange={onVoiceChannelParticipantsChange}
      />
    )
  }

  const isOwn = (m: Message) =>
    currentUserId != null && Number(m.user_id) === Number(currentUserId)

  const canDeleteMessage = (m: Message) =>
    (isOwn(m) && onDeleteMessage) || (canModerate && onDeleteMessage && !isOwn(m))

  const saveEdit = async () => {
    if (editingId == null || !onEditMessage) return
    const t = editDraft.trim()
    if (!t) return
    try {
      await onEditMessage(editingId, t)
      setEditingId(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Modification impossible')
    }
  }

  const runDelete = async (messageId: number) => {
    if (!onDeleteMessage) return
    try {
      await onDeleteMessage(messageId)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Suppression impossible')
    }
  }

  return (
    <main className="flex-1 flex flex-col bg-card">
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-title mb-1">Aucun message</p>
            <p className="text-caption">Envoyez le premier message dans #{channel.name}</p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                'flex gap-1 items-start max-w-[85%] group/msg',
                isOwn(m) ? 'ml-auto flex-row-reverse' : '',
              )}
            >
              <div
                className={cn(
                  'rounded-2xl px-4 py-2.5 border border-border/50 shadow-sm chat-message-bubble min-w-0 flex-1',
                  isOwn(m)
                    ? 'chat-message-bubble-own rounded-br-md'
                    : 'chat-message-bubble-other rounded-bl-md',
                )}
              >
                <p className="text-caption font-medium mb-0.5 opacity-90">
                  {m.user?.username ?? 'Utilisateur'}
                </p>
                {editingId === m.id ? (
                  <div className="space-y-2 mt-1">
                    <Textarea
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      rows={3}
                      className="resize-none text-sm"
                    />
                    <div className="flex gap-2 justify-end">
                      <Button type="button" variant="outline" size="sm" onClick={() => setEditingId(null)}>
                        Annuler
                      </Button>
                      <Button type="button" size="sm" onClick={() => void saveEdit()}>
                        Enregistrer
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-body break-words">{m.content}</p>
                )}
              </div>
              {editingId !== m.id && (isOwn(m) || canDeleteMessage(m)) && (onEditMessage || onDeleteMessage) && (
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
                  <DropdownMenuContent align={isOwn(m) ? 'end' : 'start'}>
                    {isOwn(m) && onEditMessage && (
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingId(m.id)
                          setEditDraft(m.content)
                        }}
                      >
                        <Pencil className="size-4 mr-2" />
                        Modifier
                      </DropdownMenuItem>
                    )}
                    {canDeleteMessage(m) && onDeleteMessage && (
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => void runDelete(m.id)}
                      >
                        <Trash2 className="size-4 mr-2" />
                        Supprimer
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
      <div className="p-4 border-t border-border bg-muted/20">
        <div className="flex gap-2 rounded-xl bg-background/80 border border-border p-1.5">
          <Input
            placeholder={`Message #${channel.name}`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 min-h-9"
          />
          <Button size="icon" className="rounded-lg shrink-0" onClick={handleSend}>
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </main>
  )
}
