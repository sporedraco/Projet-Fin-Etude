import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import { toast } from 'sonner'
import { LogIn, Shield, Smartphone } from 'lucide-react'
import { validatePassword } from '@/lib/passwordValidation'
import { getNormalizedApiBaseUrl } from '@/lib/apiBase'

interface LoginProps {
  onClose?: () => void
}

export function Login({ onClose }: LoginProps) {
  const { login, signup, verifyLoginCode, requestPhoneLogin, resendLoginCode, resendVerificationEmail } = useAuth()

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginPhone, setLoginPhone] = useState('')
  const [loginMode, setLoginMode] = useState<'email' | 'phone'>('email')
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [twoFactorSessionId, setTwoFactorSessionId] = useState<string | null>(null)
  const [twoFactorDevHint, setTwoFactorDevHint] = useState<string | null>(null)
  /** Origine du code : e-mail (2FA après mdp), SMS après e-mail+mdp, ou SMS (connexion téléphone seul) */
  const [codeChannel, setCodeChannel] = useState<'email' | 'sms' | 'phone' | null>(null)
  const [smsDelivery2fa, setSmsDelivery2fa] = useState<'sms' | 'console' | null>(null)
  /** Serveur : deuxième facteur après e-mail+mdp (pour exiger le téléphone à l’inscription) */
  const [loginSecondFactor, setLoginSecondFactor] = useState<'sms' | 'email' | 'none' | null>(null)
  const [phoneMissingForSms, setPhoneMissingForSms] = useState(false)
  const [signupUsername, setSignupUsername] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPhone, setSignupPhone] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isResending, setIsResending] = useState(false)
  /** smtp = e-mail réel ; console = code seulement dans les logs du backend */
  const [emailDelivery2fa, setEmailDelivery2fa] = useState<'smtp' | 'console' | null>(null)
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login')
  /** Compteur de mauvais mots de passe (e-mail reconnu par l’API) — affiché sous le formulaire */
  const [pwdAttemptHint, setPwdAttemptHint] = useState<{
    current: number
    max: number
    locked: boolean
  } | null>(null)
  /** Inscription : en attente du clic sur le lien dans l’e-mail */
  const [signupPendingEmail, setSignupPendingEmail] = useState<string | null>(null)
  /** Connexion : mot de passe OK mais e-mail pas encore confirmé */
  const [loginNeedsVerification, setLoginNeedsVerification] = useState(false)

  useEffect(() => {
    const base = getNormalizedApiBaseUrl()
    fetch(`${base}/health`)
      .then((r) => r.json())
      .then((d: { loginSecondFactor?: string }) => {
        const v = d.loginSecondFactor
        if (v === 'sms' || v === 'email' || v === 'none') setLoginSecondFactor(v)
        else setLoginSecondFactor('email')
      })
      .catch(() => setLoginSecondFactor('email'))
  }, [])

  const resetTwoFactor = () => {
    setTwoFactorSessionId(null)
    setTwoFactorCode('')
    setTwoFactorDevHint(null)
    setCodeChannel(null)
    setEmailDelivery2fa(null)
    setSmsDelivery2fa(null)
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginEmail || !loginPassword) {
      toast.error('Veuillez remplir tous les champs')
      return
    }
    setIsLoading(true)
    const outcome = await login(loginEmail.trim(), loginPassword)
    setIsLoading(false)
    if (outcome.kind === 'logged_in') {
      setPwdAttemptHint(null)
      setLoginNeedsVerification(false)
      setPhoneMissingForSms(false)
      toast.success('Connexion réussie !')
      onClose?.()
    } else if (outcome.kind === 'need_code') {
      setPwdAttemptHint(null)
      setLoginNeedsVerification(false)
      setPhoneMissingForSms(false)
      setTwoFactorSessionId(outcome.sessionId)
      setTwoFactorDevHint(outcome.devCode ?? null)
      const isSms = outcome.secondFactorChannel === 'sms'
      setCodeChannel(isSms ? 'sms' : 'email')
      setEmailDelivery2fa(isSms ? null : outcome.emailDelivery ?? null)
      setSmsDelivery2fa(isSms ? outcome.smsDelivery ?? null : null)
      if (isSms) {
        if (outcome.smsDelivery === 'console') {
          toast.info('Twilio non configuré : le code SMS est dans le terminal du backend.')
        } else {
          toast.success('Un code a été envoyé par SMS au numéro enregistré sur votre compte.')
        }
      } else if (outcome.emailDelivery === 'console') {
        toast.info('Aucun SMTP configuré : le code apparaît dans le terminal du backend (fenêtre du serveur).')
      } else {
        toast.success('Un code de vérification a été envoyé à votre adresse e-mail.')
      }
    } else if (outcome.kind === 'failed' && outcome.phoneRequiredForLogin) {
      setPwdAttemptHint(null)
      setLoginNeedsVerification(false)
      setPhoneMissingForSms(true)
    } else if (outcome.kind === 'failed' && outcome.emailNotVerified) {
      setPwdAttemptHint(null)
      setLoginNeedsVerification(true)
    } else if (
      outcome.kind === 'failed' &&
      typeof outcome.failedAttempts === 'number' &&
      typeof outcome.maxFailedAttempts === 'number'
    ) {
      setLoginNeedsVerification(false)
      setPwdAttemptHint({
        current: outcome.failedAttempts,
        max: outcome.maxFailedAttempts,
        locked: outcome.accountLocked === true,
      })
      // Message d’erreur déjà affiché par AuthContext (toast)
    } else {
      setPwdAttemptHint(null)
      setLoginNeedsVerification(false)
      // Échec sans détail (ex. e-mail inconnu) : toast déjà affiché par AuthContext
    }
  }

  const handlePhoneRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginPhone.trim()) {
      toast.error('Indiquez votre numéro de téléphone')
      return
    }
    setIsLoading(true)
    const outcome = await requestPhoneLogin(loginPhone)
    setIsLoading(false)
    if (outcome.kind === 'need_code') {
      setTwoFactorSessionId(outcome.sessionId)
      setTwoFactorDevHint(outcome.devCode ?? null)
      setCodeChannel('phone')
      setEmailDelivery2fa(null)
      toast.success('Un code a été envoyé par SMS (ou consultez les logs du serveur).')
    }
    // erreurs déjà toastées dans requestPhoneLogin
  }

  const handleResendCode = async () => {
    if (!twoFactorSessionId) return
    setIsResending(true)
    const r = await resendLoginCode(twoFactorSessionId)
    setIsResending(false)
    if (r.ok) {
      if (r.devCode) setTwoFactorDevHint(r.devCode)
      if (r.emailDelivery) setEmailDelivery2fa(r.emailDelivery)
      if (r.smsDelivery) setSmsDelivery2fa(r.smsDelivery)
    }
  }

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!twoFactorSessionId || !twoFactorCode.trim()) {
      toast.error('Entrez le code à 6 chiffres')
      return
    }
    setIsLoading(true)
    const ok = await verifyLoginCode(twoFactorSessionId, twoFactorCode.trim())
    setIsLoading(false)
    if (ok) {
      resetTwoFactor()
      setLoginMode('email')
      toast.success('Connexion réussie !')
      onClose?.()
    } else {
      toast.error('Code incorrect ou expiré')
    }
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signupUsername || !signupEmail || !signupPassword || !signupConfirmPassword) {
      toast.error('Veuillez remplir tous les champs')
      return
    }
    if (loginSecondFactor === 'sms' && !signupPhone.trim()) {
      toast.error('Le numéro de téléphone est obligatoire : la connexion envoie un code par SMS.')
      return
    }
    if (signupPassword !== signupConfirmPassword) {
      toast.error('Les mots de passe ne correspondent pas')
      return
    }
    const pwdCheck = validatePassword(signupPassword)
    if (!pwdCheck.ok) {
      toast.error(pwdCheck.error)
      return
    }
    setIsLoading(true)
    const phoneOpt = signupPhone.trim() || undefined
    const result = await signup(signupUsername, signupEmail, signupPassword, phoneOpt)
    setIsLoading(false)
    if (result === 'verification_pending') {
      setSignupPendingEmail(signupEmail.trim().toLowerCase())
    } else if (result === 'success') {
      toast.success('Compte créé avec succès !')
      onClose?.()
    }
    // false : erreur déjà toastée par AuthContext
  }

  const showCodeStep = activeTab === 'login' && twoFactorSessionId !== null

  return (
    <div
      className="w-full max-h-[min(85vh,720px)] overflow-y-auto overscroll-contain p-6 bg-card text-card-foreground"
    >
      <div className="space-y-1 mb-6">
        <div className="flex items-center justify-center mb-4">
          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
            <LogIn className="w-6 h-6 text-primary-foreground" />
          </div>
        </div>
        <h2 className="text-center text-title">SauccisApp</h2>
        <p className="text-center text-caption">
          {showCodeStep
            ? codeChannel === 'phone' || codeChannel === 'sms'
              ? 'Saisissez le code reçu par SMS'
              : 'Saisissez le code reçu par e-mail pour terminer la connexion'
            : activeTab === 'signup'
              ? loginSecondFactor === 'sms'
                ? 'Créez votre compte : e-mail, mot de passe et téléphone (obligatoire pour le code SMS à la connexion).'
                : 'Créez votre compte avec un e-mail et un mot de passe. Le téléphone est facultatif.'
              : loginSecondFactor === 'sms'
                ? 'Connexion en trois étapes : e-mail, mot de passe, puis code SMS.'
                : 'Connectez-vous pour accéder à toutes les fonctionnalités'}
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v as 'login' | 'signup')
          resetTwoFactor()
          setLoginMode('email')
          setPwdAttemptHint(null)
          setLoginNeedsVerification(false)
          setSignupPendingEmail(null)
          setPhoneMissingForSms(false)
        }}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2 bg-muted text-foreground">
          <TabsTrigger value="login">
            Connexion
          </TabsTrigger>
          <TabsTrigger value="signup">
            Inscription
          </TabsTrigger>
        </TabsList>

        <TabsContent value="login">
          {showCodeStep ? (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              {codeChannel === 'sms' && smsDelivery2fa === 'console' && (
                <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-foreground space-y-2">
                  <p className="font-medium text-amber-950 dark:text-amber-100">
                    Pas de SMS réel : Twilio n’est pas configuré (normal en local).
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                    <li>
                      Le code apparaît dans le <strong className="text-foreground">terminal du serveur</strong> (fenêtre du backend).
                    </li>
                    <li>
                      Pour de vrais SMS : renseignez <code className="text-xs bg-muted px-1 rounded">TWILIO_ACCOUNT_SID</code>,{' '}
                      <code className="text-xs bg-muted px-1 rounded">TWILIO_AUTH_TOKEN</code>,{' '}
                      <code className="text-xs bg-muted px-1 rounded">TWILIO_FROM_NUMBER</code> dans{' '}
                      <code className="text-xs bg-muted px-1 rounded">backend/.env</code>.
                    </li>
                    {import.meta.env.DEV && (
                      <li>
                        <strong className="text-foreground">Astuce dev :</strong>{' '}
                        <code className="text-xs bg-muted px-1 rounded">DEV_EXPOSE_2FA_CODE=true</code> pour afficher le code ici.
                      </li>
                    )}
                  </ul>
                </div>
              )}
              {codeChannel === 'email' && emailDelivery2fa === 'console' && (
                <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-foreground space-y-2">
                  <p className="font-medium text-amber-950 dark:text-amber-100">
                    Pas d’e-mail : le backend n’envoie pas de message sans SMTP (comportement normal en local).
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                    <li>
                      Le code apparaît dans le <strong className="text-foreground">terminal du serveur</strong> (fenêtre où tourne l’API, ex. <code className="text-xs bg-muted px-1 rounded">npm run dev:all</code>).
                    </li>
                    <li>
                      Pour des vrais e-mails : renseignez <code className="text-xs bg-muted px-1 rounded">SMTP_HOST</code>, <code className="text-xs bg-muted px-1 rounded">SMTP_USER</code>, etc. dans <code className="text-xs bg-muted px-1 rounded">backend/.env</code> (voir <code className="text-xs bg-muted px-1 rounded">backend/.env.example</code>), puis redémarrez l’API.
                    </li>
                    {import.meta.env.DEV && (
                      <li>
                        <strong className="text-foreground">Astuce dev :</strong> dans <code className="text-xs bg-muted px-1 rounded">backend/.env</code>, ajoutez{' '}
                        <code className="text-xs bg-muted px-1 rounded">DEV_EXPOSE_2FA_CODE=true</code> pour afficher le code directement ci-dessous (ne pas activer en production).
                      </li>
                    )}
                  </ul>
                </div>
              )}
              <div className="rounded-lg border border-border p-3 bg-muted/30 flex gap-2 items-start">
                <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="text-sm text-muted-foreground">
                  {codeChannel === 'phone' ? (
                    <>Connexion par téléphone : un code vous a été envoyé par SMS (ou dans les logs si Twilio n’est pas configuré).</>
                  ) : codeChannel === 'sms' ? (
                    <>
                      Après votre e-mail et mot de passe, un code a été envoyé par <strong>SMS</strong> au numéro enregistré sur votre
                      compte.
                    </>
                  ) : emailDelivery2fa === 'console' ? (
                    <>Code généré côté serveur : consultez le <strong>terminal du backend</strong> pour le saisir ci-dessous.</>
                  ) : (
                    <>
                      Double authentification : votre mot de passe a été accepté. Vérifiez votre boîte mail (et le spam).
                    </>
                  )}
                  {twoFactorDevHint && (
                    <span className="block mt-2 font-mono text-foreground">
                      Mode dev — code : {twoFactorDevHint}
                    </span>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-2fa-code" className="text-foreground">Code à 6 chiffres</Label>
                <Input
                  id="login-2fa-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  placeholder="123456"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                  disabled={isLoading}
                  className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      resetTwoFactor()
                      setLoginMode('email')
                    }}
                    disabled={isLoading || isResending}
                  >
                    Retour
                  </Button>
                  <Button type="submit" className="flex-1" disabled={isLoading || isResending}>
                    {isLoading ? 'Vérification...' : 'Valider'}
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  disabled={isLoading || isResending || !twoFactorSessionId}
                  onClick={handleResendCode}
                >
                  {isResending ? 'Envoi...' : 'Renvoyer un code'}
                </Button>
              </div>
            </form>
          ) : loginMode === 'phone' ? (
            <form onSubmit={handlePhoneRequest} className="space-y-4">
              <div className="rounded-lg border border-border p-3 bg-muted/30 flex gap-2 items-start">
                <Smartphone className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  Saisissez le numéro enregistré sur votre compte (ex. 06 12 34 56 78). Vous recevrez un code par SMS.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-phone" className="text-foreground">Téléphone</Label>
                <Input
                  id="login-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="06 12 34 56 78"
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value)}
                  disabled={isLoading}
                  className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Envoi...' : 'Recevoir le code par SMS'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setLoginMode('email')
                  setPwdAttemptHint(null)
                }}
              >
                Connexion avec e-mail et mot de passe
              </Button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email" className="text-foreground">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="votre@email.com"
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value)
                    setPwdAttemptHint(null)
                    setLoginNeedsVerification(false)
                    setPhoneMissingForSms(false)
                  }}
                  disabled={isLoading}
                  autoComplete="email"
                  className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password" className="text-foreground">Mot de passe</Label>
                <Input
                  id="login-password"
                  type="password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  disabled={isLoading}
                  className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
                />
              </div>
              {loginNeedsVerification && (
                <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-3 text-sm text-foreground space-y-3">
                  <p>
                    Cet e-mail n’est pas encore confirmé. Ouvrez le message envoyé à l’inscription ou renvoyez le
                    lien.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    disabled={isResending || !loginEmail.trim()}
                    onClick={async () => {
                      setIsResending(true)
                      await resendVerificationEmail(loginEmail.trim())
                      setIsResending(false)
                    }}
                  >
                    {isResending ? 'Envoi...' : 'Renvoyer le lien de confirmation'}
                  </Button>
                </div>
              )}
              {phoneMissingForSms && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">
                  <p>
                    Ce compte n’a pas de numéro pour recevoir le SMS. Un administrateur peut l’ajouter en base, ou le serveur peut
                    être configuré avec <code className="text-xs bg-muted px-1 rounded">LOGIN_SECOND_FACTOR=email</code> le temps de
                    compléter le profil.
                  </p>
                </div>
              )}
              {pwdAttemptHint && (
                <div
                  className={`rounded-lg border p-3 text-sm ${
                    pwdAttemptHint.locked
                      ? 'border-destructive/50 bg-destructive/10'
                      : 'border-amber-500/50 bg-amber-500/10'
                  }`}
                  role="status"
                >
                  <div className="flex items-center justify-between gap-2 font-medium text-foreground">
                    <span>
                      Tentative {pwdAttemptHint.current} / {pwdAttemptHint.max}
                    </span>
                    {!pwdAttemptHint.locked && (() => {
                      const restants = Math.max(0, pwdAttemptHint.max - pwdAttemptHint.current)
                      const hint =
                        restants <= 0
                          ? 'Dernière tentative'
                          : restants === 1
                            ? 'Dernière tentative avant verrouillage'
                            : `${restants} tentatives incorrectes avant verrouillage`
                      return (
                        <span className="text-xs font-normal text-muted-foreground">{hint}</span>
                      )
                    })()}
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        pwdAttemptHint.locked ? 'bg-destructive' : 'bg-amber-500'
                      }`}
                      style={{
                        width: `${Math.min(100, (pwdAttemptHint.current / pwdAttemptHint.max) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {pwdAttemptHint.locked
                      ? 'Compte verrouillé : consultez l’e-mail envoyé pour réactiver le compte (ou le terminal du serveur si le SMTP n’est pas configuré).'
                      : 'Mot de passe incorrect pour cet e-mail. Encore quelques essais avant blocage temporaire du compte.'}
                  </p>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Connexion...' : 'Se connecter'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                onClick={() => {
                  setLoginMode('phone')
                  setPwdAttemptHint(null)
                }}
              >
                <Smartphone className="h-4 w-4" />
                Connexion par numéro de téléphone
              </Button>
            </form>
          )}
        </TabsContent>

        <TabsContent value="signup">
          {signupPendingEmail ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm space-y-2 text-left">
                <p className="font-medium text-foreground">Vérifiez votre boîte e-mail</p>
                <p className="text-muted-foreground">
                  Un lien de confirmation a été envoyé à{' '}
                  <span className="font-mono text-foreground break-all">{signupPendingEmail}</span>. Ouvrez-le pour
                  prouver que l’adresse est bien la vôtre — vous serez connecté automatiquement.
                </p>
                <p className="text-xs text-muted-foreground">
                  En développement sans SMTP, le lien apparaît aussi dans le terminal du serveur backend.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={isResending}
                onClick={async () => {
                  setIsResending(true)
                  await resendVerificationEmail(signupPendingEmail)
                  setIsResending(false)
                }}
              >
                {isResending ? 'Envoi...' : 'Renvoyer l’e-mail de confirmation'}
              </Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setSignupPendingEmail(null)}>
                Modifier mon inscription
              </Button>
            </div>
          ) : (
          <form onSubmit={handleSignup} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="signup-username" className="text-foreground">Nom d&apos;utilisateur</Label>
              <Input
                id="signup-username"
                type="text"
                placeholder="JohnDoe"
                value={signupUsername}
                onChange={(e) => setSignupUsername(e.target.value)}
                disabled={isLoading}
                className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-email" className="text-foreground">Email</Label>
              <Input
                id="signup-email"
                type="email"
                placeholder="votre@email.com"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                disabled={isLoading}
                className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-phone" className="text-foreground">
                Téléphone {loginSecondFactor === 'sms' ? '(obligatoire)' : '(optionnel)'}
              </Label>
              <Input
                id="signup-phone"
                type="tel"
                inputMode="tel"
                placeholder="Ex. 06 12 34 56 78"
                value={signupPhone}
                onChange={(e) => setSignupPhone(e.target.value)}
                disabled={isLoading}
                required={loginSecondFactor === 'sms'}
                className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground">
                {loginSecondFactor === 'sms'
                  ? 'Ce numéro recevra le code SMS après chaque connexion avec votre e-mail et mot de passe.'
                  : 'Si vous renseignez un numéro, vous pourrez aussi utiliser l’option « Connexion par téléphone » (code SMS), en plus de l’e-mail et du mot de passe.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-password" className="text-foreground">Mot de passe</Label>
              <Input
                id="signup-password"
                type="password"
                placeholder="••••••••"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                disabled={isLoading}
                className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground">Min. 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre, 1 caractère spécial</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-confirm-password" className="text-foreground">Confirmer le mot de passe</Label>
              <Input
                id="signup-confirm-password"
                type="password"
                placeholder="••••••••"
                value={signupConfirmPassword}
                onChange={(e) => setSignupConfirmPassword(e.target.value)}
                disabled={isLoading}
                className="bg-input-background border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Création...' : 'Créer un compte'}
            </Button>
          </form>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
