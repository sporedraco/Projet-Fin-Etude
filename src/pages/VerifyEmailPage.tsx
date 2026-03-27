import { useEffect, useState } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'

/**
 * Page appelée depuis le lien e-mail « Confirmer mon e-mail » après inscription.
 */
export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { verifyEmailToken } = useAuth()
  const token = params.get('token') ?? ''
  const [status, setStatus] = useState<'loading' | 'ok' | 'err'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus('err')
      setMessage('Lien incomplet. Utilisez le lien reçu par e-mail après inscription.')
      return
    }
    let cancelled = false
    verifyEmailToken(token).then((r) => {
      if (cancelled) return
      if (r.success) {
        setStatus('ok')
        setMessage(r.message ?? 'Adresse e-mail confirmée.')
        toast.success('Vous êtes connecté.')
        navigate('/feed', { replace: true })
      } else {
        setStatus('err')
        setMessage(r.error ?? 'Confirmation impossible.')
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, navigate, verifyEmailToken])

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
      <div className="max-w-md w-full rounded-xl border border-border bg-card p-8 text-center space-y-4">
        {status === 'loading' && (
          <>
            <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary" />
            <p>Confirmation de votre adresse e-mail…</p>
          </>
        )}
        {status === 'ok' && (
          <>
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-500" />
            <h1 className="text-xl font-semibold">E-mail confirmé</h1>
            <p className="text-muted-foreground text-sm">{message}</p>
            <Button asChild className="w-full">
              <Link to="/feed">Retour au fil</Link>
            </Button>
          </>
        )}
        {status === 'err' && (
          <>
            <XCircle className="h-12 w-12 mx-auto text-destructive" />
            <h1 className="text-xl font-semibold">Confirmation impossible</h1>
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
