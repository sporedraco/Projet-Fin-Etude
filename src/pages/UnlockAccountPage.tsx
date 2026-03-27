import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { getNormalizedApiBaseUrl } from '@/lib/apiBase'
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'

type UnlockJson = { error?: string; message?: string }

/**
 * Cache de promesses : une seule POST `/auth/unlock-account` par couple (apiBase, token).
 * Évite un double appel (Strict Mode / effet relancé) alors que le jeton serveur est à usage unique.
 */
const unlockByKey = new Map<string, Promise<{ ok: boolean; json: UnlockJson }>>()

function postUnlockOnce(apiBase: string, token: string) {
  const key = `${apiBase}\0${token}`
  let p = unlockByKey.get(key)
  if (!p) {
    p = fetch(`${apiBase}/auth/unlock-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    }).then(async (res) => {
      const json = (await res.json().catch(() => ({}))) as UnlockJson
      return { ok: res.ok, json }
    })
    unlockByKey.set(key, p)
  }
  return p
}

/**
 * Page appelée depuis le lien e-mail « Réactiver mon compte » après verrouillage du compte.
 */
export function UnlockAccountPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [status, setStatus] = useState<'loading' | 'ok' | 'err'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus('err')
      setMessage('Lien incomplet. Utilisez le lien reçu par e-mail après verrouillage du compte.')
      return
    }
    const apiUrl = getNormalizedApiBaseUrl()
    let cancelled = false
    postUnlockOnce(apiUrl, token)
      .then(({ ok, json: j }) => {
        if (cancelled) return
        if (!ok) {
          setStatus('err')
          setMessage(j.error ?? 'Réactivation impossible.')
          return
        }
        setStatus('ok')
        setMessage(j.message ?? 'Compte réactivé.')
        toast.success('Vous pouvez vous connecter.')
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('err')
          setMessage('Impossible de joindre le serveur.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
      <div className="max-w-md w-full rounded-xl border border-border bg-card p-8 text-center space-y-4">
        {status === 'loading' && (
          <>
            <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary" />
            <p>Réactivation de votre compte en cours…</p>
          </>
        )}
        {status === 'ok' && (
          <>
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-500" />
            <h1 className="text-xl font-semibold">Compte réactivé</h1>
            <p className="text-muted-foreground text-sm">{message}</p>
            <p className="text-sm text-muted-foreground">
              Ouvrez le menu pour vous connecter avec votre e-mail et votre mot de passe.
            </p>
            <Button asChild className="w-full">
              <Link to="/feed">Retour à l’accueil</Link>
            </Button>
          </>
        )}
        {status === 'err' && (
          <>
            <XCircle className="h-12 w-12 mx-auto text-destructive" />
            <h1 className="text-xl font-semibold">Réactivation impossible</h1>
            <p className="text-muted-foreground text-sm">{message}</p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/feed">Retour à l’accueil</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
