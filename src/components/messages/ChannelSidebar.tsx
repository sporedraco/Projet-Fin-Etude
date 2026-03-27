import { Hash, Mic, Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import type { Channel } from '@/types'
import { cn } from '@/lib/utils'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

interface ChannelSidebarProps {
  serverName: string
  channels: Channel[]
  selectedChannelId: number | null
  onSelectChannel: (channel: Channel) => void
  onCreateChannel?: () => void
  canManageChannels?: boolean
  onRenameChannel?: (channel: Channel) => void
  onDeleteChannel?: (channel: Channel) => void
  /** Nombre de participants par salon vocal (channelId -> count) */
  voiceChannelCounts?: Record<number, number>
}

export function ChannelSidebar({
  serverName,
  channels,
  selectedChannelId,
  onSelectChannel,
  onCreateChannel,
  canManageChannels,
  onRenameChannel,
  onDeleteChannel,
  voiceChannelCounts = {},
}: ChannelSidebarProps) {
  const textChannels = channels.filter((c) => c.type === 'text')
  const voiceChannels = channels.filter((c) => c.type === 'voice')

  return (
    <aside className="w-52 shrink-0 flex flex-col bg-muted/10 border-r border-border">
      <div className="p-3 border-b border-border flex items-center justify-between gap-2">
        <h2 className="text-title truncate">{serverName}</h2>
        {onCreateChannel && (
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 rounded-lg hover:bg-muted/80" onClick={onCreateChannel} title="Créer un salon">
            <Plus className="size-4" />
          </Button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto py-3">
        {textChannels.length > 0 && (
          <div className="px-2 mb-4">
            <p className="text-caption uppercase tracking-wider px-2 mb-2 font-medium">
              Salons textuels
            </p>
            {textChannels.map((c) => (
              <div
                key={c.id}
                className={cn(
                  'group flex items-center gap-0 rounded-lg text-sm hover:bg-muted/80',
                  selectedChannelId === c.id && 'bg-muted text-foreground',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectChannel(c)}
                  className="flex-1 flex items-center gap-2 px-2.5 py-2 text-left min-w-0"
                >
                  <Hash className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{c.name}</span>
                </button>
                {canManageChannels && (onRenameChannel || onDeleteChannel) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                        title="Options du salon"
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                      {onRenameChannel && (
                        <DropdownMenuItem onClick={() => onRenameChannel(c)}>
                          <Pencil className="size-4 mr-2" />
                          Renommer
                        </DropdownMenuItem>
                      )}
                      {onDeleteChannel && (
                        <DropdownMenuItem variant="destructive" onClick={() => onDeleteChannel(c)}>
                          <Trash2 className="size-4 mr-2" />
                          Supprimer
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            ))}
          </div>
        )}
        {voiceChannels.length > 0 && (
          <div className="px-2">
            <p className="text-caption uppercase tracking-wider px-2 mb-2 font-medium">
              Salons vocaux
            </p>
            {voiceChannels.map((c) => (
              <div
                key={c.id}
                className={cn(
                  'group flex items-center gap-0 rounded-lg text-sm hover:bg-muted/80',
                  selectedChannelId === c.id && 'bg-muted text-foreground',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectChannel(c)}
                  className="flex-1 flex items-center gap-2 px-2.5 py-2 text-left min-w-0"
                >
                  <Mic className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate flex-1 min-w-0">{c.name}</span>
                  <span className="shrink-0 text-[10px] font-medium tabular-nums text-muted-foreground/80 bg-muted/60 px-1.5 py-0.5 rounded" title="Personnes / Limite">
                    {c.user_limit != null && c.user_limit > 0
                      ? `${voiceChannelCounts[c.id] ?? 0}/${c.user_limit}`
                      : `${voiceChannelCounts[c.id] ?? 0}/∞`}
                  </span>
                </button>
                {canManageChannels && (onRenameChannel || onDeleteChannel) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                        title="Options du salon"
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                      {onRenameChannel && (
                        <DropdownMenuItem onClick={() => onRenameChannel(c)}>
                          <Pencil className="size-4 mr-2" />
                          Renommer / Limite
                        </DropdownMenuItem>
                      )}
                      {onDeleteChannel && (
                        <DropdownMenuItem variant="destructive" onClick={() => onDeleteChannel(c)}>
                          <Trash2 className="size-4 mr-2" />
                          Supprimer
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            ))}
          </div>
        )}
        {channels.length === 0 && (
          <p className="text-caption px-4 py-3">Aucun salon</p>
        )}
      </div>
    </aside>
  )
}
