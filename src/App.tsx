/**
 * Point d’entrée des routes React Router.
 *
 * - Routes « plein écran » (hors layout principal) : `/unlock-account`, `/verify-email`
 * - Sous `AppLayout` (barre latérale + contenu) : `/feed`, `/messages`, `/profile`, `/admin`
 * - Le fil d’actualité est alimenté ici (`useFeedPosts`) et passé aux pages qui en ont besoin.
 * - La boîte de dialogue de connexion est globale (`showLoginDialog`) pour pouvoir l’ouvrir depuis le feed ou le layout.
 */
import { useState, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { FeedPage, MessagesPage, ProfilePage, AdminPage, UnlockAccountPage, VerifyEmailPage } from '@/pages'
import { Login } from '@/components/auth/Login'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { Toaster } from '@/components/ui/sonner'
import { getImageFullUrl } from '@/services/upload'
import { getBackgroundLuminance } from '@/lib/backgroundLuminance'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { VisuallyHidden } from '@/components/ui/visually-hidden'
import { useFeedPosts } from '@/hooks/useFeedPosts'
import { API_BASE } from '@/config/api'
import { BG_PREF_KEY, authSession } from '@/lib/authStorage'

const FEED_POLL_INTERVAL_MS = 20000

function AppContent() {
  const { user, token } = useAuth()
  const [showLoginDialog, setShowLoginDialog] = useState(false)
  const { posts, setPosts } = useFeedPosts(token, { pollIntervalMs: FEED_POLL_INTERVAL_MS })

  const backgroundValue = typeof window !== 'undefined'
    ? (user?.background_preference ?? authSession.getItem(BG_PREF_KEY))
    : user?.background_preference

  const backgroundStyle = (() => {
    const bg = backgroundValue
    if (!bg || !String(bg).trim()) return undefined
    const v = String(bg).trim()
    if (v.startsWith('#')) return { backgroundColor: v }
    const url = v.startsWith('http') ? v : getImageFullUrl(v)
    return { backgroundImage: `url(${url})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed' }
  })()

  useEffect(() => {
    const bg = backgroundValue
    if (!bg || !String(bg).trim()) {
      document.body.style.backgroundColor = ''
      document.body.style.backgroundImage = ''
      document.body.style.backgroundSize = ''
      document.body.style.backgroundPosition = ''
      document.body.style.backgroundAttachment = ''
      document.body.style.backgroundRepeat = ''
      document.documentElement.classList.remove('theme-on-image')
      document.documentElement.removeAttribute('data-luminance')
      return
    }
    document.documentElement.classList.add('theme-on-image')
    getBackgroundLuminance(String(bg).trim(), getImageFullUrl).then((luminance) => {
      document.documentElement.setAttribute('data-luminance', luminance)
    })
    const v = String(bg).trim()
    if (v.startsWith('#')) {
      document.body.style.backgroundColor = v
      document.body.style.backgroundImage = ''
      document.body.style.backgroundSize = ''
      document.body.style.backgroundPosition = ''
      document.body.style.backgroundAttachment = ''
      document.body.style.backgroundRepeat = ''
    } else {
      const url = v.startsWith('http') ? v : getImageFullUrl(v)
      document.body.style.backgroundColor = ''
      document.body.style.backgroundImage = `url(${url})`
      document.body.style.backgroundSize = 'cover'
      document.body.style.backgroundPosition = 'center'
      document.body.style.backgroundAttachment = 'fixed'
      document.body.style.backgroundRepeat = 'no-repeat'
    }
    return () => {
      document.body.style.backgroundColor = ''
      document.body.style.backgroundImage = ''
      document.body.style.backgroundSize = ''
      document.body.style.backgroundPosition = ''
      document.body.style.backgroundAttachment = ''
      document.body.style.backgroundRepeat = ''
      document.documentElement.classList.remove('theme-on-image')
      document.documentElement.removeAttribute('data-luminance')
    }
  }, [backgroundValue])

  return (
    <div
      className={`flex flex-col flex-1 min-h-0 w-full ${backgroundStyle ? '' : 'bg-background'}`}
      style={backgroundStyle}
    >
      <Routes>
        <Route path="/unlock-account" element={<UnlockAccountPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/" element={<AppLayout onOpenLogin={() => setShowLoginDialog(true)} />}>
          <Route index element={<Navigate to="/feed" replace />} />
          <Route
            path="feed"
            element={
              <FeedPage
                posts={posts}
                setPosts={setPosts}
                onLoginRequired={() => setShowLoginDialog(true)}
                apiBase={API_BASE}
                token={token}
              />
            }
          />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="profile" element={<ProfilePage posts={posts} setPosts={setPosts} />} />
          <Route path="profile/:username" element={<ProfilePage posts={posts} setPosts={setPosts} />} />
          <Route path="admin" element={<AdminPage token={token} />} />
        </Route>
      </Routes>

      <Dialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <DialogContent className="max-w-md p-0 gap-0 panel-glass border-border" aria-describedby={undefined}>
          <VisuallyHidden>
            <DialogTitle>Connexion</DialogTitle>
          </VisuallyHidden>
          <div className="panel-glass rounded-lg overflow-hidden">
            <Login onClose={() => setShowLoginDialog(false)} />
          </div>
        </DialogContent>
      </Dialog>

      <Toaster />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
