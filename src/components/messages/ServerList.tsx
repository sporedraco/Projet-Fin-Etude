import { MessageCircle, Plus, Settings, LogIn, Hash, Users } from 'lucide-react'
import type { Server } from '@/types'
import { Button } from '../ui/button'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

interface ServerListProps {
  servers: Server[]
  selectedId: number | null
  /** True quand le panneau Amis est affiché (contour sur Amis, pas sur un serveur) */
  friendsSelected?: boolean
  onSelect: (server: Server) => void
  onCreateServer: () => void
  /** Ouvrir le dialogue pour rejoindre un serveur par ID */
  onJoinServer: () => void
  /** Ouvrir le panneau Amis */
  onOpenFriends?: () => void
  /** Base URL pour résoudre les chemins d'images (ex. /upload/xxx) */
  uploadBaseUrl?: string
  /** Ouvrir les paramètres du serveur (affiché seulement pour les propriétaires) */
  onEditServer?: (server: Server) => void
}

export function ServerList({
  servers,
  selectedId,
  friendsSelected = false,
  onSelect,
  onCreateServer,
  onJoinServer,
  onOpenFriends,
  uploadBaseUrl = '',
  onEditServer,
}: ServerListProps) {
  const iconSrc = (s: Server) => (s.icon_url && uploadBaseUrl ? `${uploadBaseUrl.replace(/\/$/, '')}${s.icon_url.startsWith('/') ? '' : '/'}${s.icon_url}` : null)
  return (
    <aside className="w-14 shrink-0 flex flex-col items-center py-3 gap-2 bg-muted/20 border-r border-border">
      {onOpenFriends && (
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'rounded-full size-10 shrink-0 transition-all duration-200 hover:rounded-xl',
            friendsSelected && 'bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/30 ring-offset-1 ring-offset-background',
          )}
          onClick={onOpenFriends}
          title="Voir mes amis"
        >
          <Users className="size-5" />
        </Button>
      )}
      {servers.map((s) => {
        const src = iconSrc(s)
        const isOwner = s.my_role === 'owner'
        return (
          <div key={s.id} className="relative group">
            <button
              type="button"
              onClick={() => onSelect(s)}
              className={cn(
                'rounded-full size-10 flex items-center justify-center text-base font-medium transition-all duration-200 overflow-hidden hover:rounded-xl',
                selectedId === s.id ? 'ring-2 ring-primary ring-offset-1 ring-offset-background shadow-sm' : 'hover:bg-muted',
              )}
              title={s.name}
            >
              {src ? (
                <img src={src} alt="" className="w-full h-full object-cover" />
              ) : s.name ? (
                <span className="truncate">{s.name.charAt(0).toUpperCase()}</span>
              ) : (
                <MessageCircle className="size-5" />
              )}
            </button>
            {isOwner && onEditServer && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full opacity-0 group-hover:opacity-100 shadow border-0"
                    onClick={(e) => e.stopPropagation()}
                    title="Paramètres du serveur"
                  >
                    <Settings className="size-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" side="right" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenuItem onClick={() => onEditServer(s)}>
                    <Settings className="size-4 mr-2" />
                    Paramètres du serveur
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        )
      })}
      <div className="flex-1 min-h-2" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              'rounded-full size-10 shrink-0 transition-all duration-200 hover:rounded-xl',
              !selectedId && 'bg-primary text-primary-foreground shadow-sm',
            )}
            title="Rejoindre ou créer un serveur"
          >
            <Plus className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="right" className="min-w-[200px]">
          <DropdownMenuItem onClick={onJoinServer} className="gap-2 cursor-pointer">
            <LogIn className="size-4" />
            Rejoindre un serveur
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onCreateServer} className="gap-2 cursor-pointer">
            <Hash className="size-4" />
            Créer un serveur
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </aside>
  )
}
