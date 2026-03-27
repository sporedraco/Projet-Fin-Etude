/**
 * Layout principal de l’application : en-tête (onglets + avatar), zone de contenu (Outlet), barre mobile.
 * Utilisé avec React Router (Routes / Route) pour afficher les pages dans la zone principale.
 */

import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Home, MessageSquare, User, LogOut, Shield } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { getImageFullUrl } from '@/services/upload'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import type { View } from '@/types'
import { pathToView, viewToPath } from '@/config/routes'
import { ThemeToggle } from '@/components/layout/ThemeToggle'

interface AppLayoutProps {
  onOpenLogin: () => void
}

export function AppLayout({ onOpenLogin }: AppLayoutProps) {
  const { user, logout, isAuthenticated, authReady } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const currentView = pathToView(location.pathname)
  const pathname = location.pathname

  // Redirections selon l’auth : messages/profil sans compte → feed + ouvrir login ; admin sans droit → feed
  useEffect(() => {
    if (!authReady) return
    if (!isAuthenticated && (pathname === '/messages' || pathname === '/profile')) {
      navigate('/feed')
      onOpenLogin()
    }
    if (pathname === '/admin' && (!isAuthenticated || user?.role !== 'admin')) {
      navigate('/feed')
    }
  }, [authReady, isAuthenticated, user?.role, pathname, navigate, onOpenLogin])

  const handleLogout = () => {
    logout()
    navigate('/feed')
  }

  const handleTabChange = (view: View) => {
    if (!isAuthenticated && (view === 'chat' || view === 'profile')) {
      onOpenLogin()
      return
    }
    if (view === 'admin' && user?.role !== 'admin') return
    navigate(viewToPath(view))
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full bg-transparent">
      {/* En-tête desktop avec onglets */}
      <div className="hidden md:block border-b bg-background">
        <div className="flex items-center justify-between px-6 py-3">
          <h1 className="text-display mr-8 tracking-tight">SauccisApp</h1>
          <Tabs value={currentView} onValueChange={(v) => handleTabChange(v as View)} className="flex-1">
            <TabsList className="app-header-tabs">
              <TabsTrigger value="feed" className="gap-2">
                <Home className="h-4 w-4" />
                Fil d&apos;actualité
              </TabsTrigger>
              <TabsTrigger value="chat" className="gap-2">
                <MessageSquare className="h-4 w-4" />
                Messages
              </TabsTrigger>
              <TabsTrigger value="profile" className="gap-2">
                <User className="h-4 w-4" />
                Profil
              </TabsTrigger>
              {user?.role === 'admin' && (
                <TabsTrigger value="admin" className="gap-2">
                  <Shield className="h-4 w-4" />
                  Administration
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-1 ml-4">
            <ThemeToggle />
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={getImageFullUrl(user?.avatar)} alt={user?.username} />
                      <AvatarFallback>{user?.username?.charAt(0).toUpperCase() ?? '?'}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p>{user?.username}</p>
                      <p className="text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button onClick={onOpenLogin}>
                <LogOut className="mr-2 h-4 w-4" />
                Connexion
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* En-tête mobile */}
      <div className="md:hidden border-b bg-background pl-4 pr-6 py-3 flex items-center justify-between">
        <h1 className="text-display text-xl">SauccisApp</h1>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={getImageFullUrl(user?.avatar)} alt={user?.username} />
                    <AvatarFallback>{user?.username?.charAt(0).toUpperCase() ?? '?'}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p>{user?.username}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Déconnexion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button size="sm" onClick={onOpenLogin}>
              Connexion
            </Button>
          )}
        </div>
      </div>

      {/* Contenu principal : les routes s’affichent ici */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden overflow-x-hidden mb-0 pb-28 md:pb-0">
        <Outlet />
      </main>

      {/* Barre de navigation mobile */}
      <div
        data-app-mobile-nav
        className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border z-40 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-center justify-around px-2 py-3">
          <Button
            variant={currentView === 'feed' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => handleTabChange('feed')}
            className="flex-col h-auto py-2 px-4"
          >
            <Home className="h-5 w-5" />
            <span className="text-xs mt-1">Accueil</span>
          </Button>
          <Button
            variant={currentView === 'chat' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => handleTabChange('chat')}
            className="flex-col h-auto py-2 px-4"
          >
            <MessageSquare className="h-5 w-5" />
            <span className="text-xs mt-1">Messages</span>
          </Button>
          <Button
            variant={currentView === 'profile' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => handleTabChange('profile')}
            className="flex-col h-auto py-2 px-4"
          >
            <User className="h-5 w-5" />
            <span className="text-xs mt-1">Profil</span>
          </Button>
          {user?.role === 'admin' && (
            <Button
              variant={currentView === 'admin' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => handleTabChange('admin')}
              className="flex-col h-auto py-2 px-4"
            >
              <Shield className="h-5 w-5" />
              <span className="text-xs mt-1">Admin</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
