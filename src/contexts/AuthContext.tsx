/**
 * Session utilisateur : login / register / logout, token JWT, préférences (fond d’écran).
 * Stockage : `authStorage` (sessionStorage + clés `socialapp_*`). Ne pas renommer les clés sans migration.
 * Flux multi-étapes (2FA, SMS) : types `LoginOutcome` et appels vers `/api/login`, `/api/login/verify`.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import type { User } from '@/types'
import { parseLoginResponse } from '@/lib/authLoginResult'
import { getNormalizedApiBaseUrl } from '@/lib/apiBase'
import {
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  BG_PREF_KEY,
  authSession,
  clearLegacyAuthFromLocalStorage,
} from '@/lib/authStorage'

const AUTH_MODE: 'api' | 'local' = 'api'

/** Une seule requête /verify-email par jeton (React Strict Mode). */
const verifyEmailByKey = new Map<string, Promise<{ success: boolean; error?: string; message?: string }>>()

const STORAGE_KEYS = { user: AUTH_USER_KEY, token: AUTH_TOKEN_KEY } as const
const TOKEN_KEY = STORAGE_KEYS.token

/** User avec avatar pour affichage (Figma) */
export type AuthUser = User & { avatar?: string }

/** Résultat de la première étape de connexion (API) */
export type LoginOutcome =
  | { kind: 'logged_in' }
  | {
      kind: 'need_code'
      sessionId: string
      devCode?: string
      /** Après e-mail+mdp : code par mail ou par SMS */
      secondFactorChannel?: 'email' | 'sms'
      emailDelivery?: 'smtp' | 'console'
      smsDelivery?: 'sms' | 'console'
    }
  | {
      kind: 'failed'
      /** Présent si l’e-mail existe : nombre de mauvais mots de passe consécutifs (API). */
      failedAttempts?: number
      maxFailedAttempts?: number
      /** True si le compte vient d’être verrouillé (403). */
      accountLocked?: boolean
      /** Mot de passe correct mais e-mail pas encore confirmé (403). */
      emailNotVerified?: boolean
      /** Compte sans numéro alors que le serveur exige un SMS après le mot de passe. */
      phoneRequiredForLogin?: boolean
    }

/** Inscription API : compte créé mais connexion après clic sur le lien e-mail */
export type RegisterResult = 'success' | 'verification_pending' | false

function applyUserAndToken(data: { user: Record<string, unknown>; token: string }) {
  const u = data.user
  const uWithAvatar = {
    ...u,
    avatar: (u.avatar_url as string | undefined) ?? (u.avatar as string | undefined) ?? '',
    role: ((u.role as string) ?? 'user') as 'user' | 'admin',
    background_preference: (u.background_preference as string | null | undefined) ?? null,
    phone: (u.phone as string | null | undefined) ?? null,
    email_verified:
      u.email_verified === undefined ? true : Boolean(u.email_verified as boolean | number),
    two_factor_enabled: u.two_factor_enabled === true || u.two_factor_enabled === 1,
  } as AuthUser
  return { uWithAvatar, token: data.token }
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  /** True une fois la session restaurée depuis le sessionStorage (évite redirection avant hydratation) */
  authReady: boolean
  /**
   * Connexion : mot de passe (+ éventuellement code e-mail si 2FA activé côté API).
   * En mode local : uniquement email + mot de passe (pas de 2FA).
   */
  login: (email: string, password: string) => Promise<LoginOutcome>
  /** Deuxième étape après `need_code` : valider le code (e-mail ou SMS) */
  verifyLoginCode: (sessionId: string, code: string) => Promise<boolean>
  /** Lien « confirmer l’e-mail » après inscription */
  verifyEmailToken: (token: string) => Promise<{ success: boolean; error?: string; message?: string }>
  /** Connexion uniquement par téléphone : envoie un SMS avec un code (étape 1) */
  requestPhoneLogin: (phone: string) => Promise<LoginOutcome>
  /** Renvoyer un code 2FA (e-mail ou SMS selon la session) */
  resendLoginCode: (sessionId: string) => Promise<{
    ok: boolean
    waitSeconds?: number
    devCode?: string
    emailDelivery?: 'smtp' | 'console'
    smsDelivery?: 'sms' | 'console'
  }>
  /** Renvoyer le lien de confirmation d’adresse e-mail */
  resendVerificationEmail: (email: string) => Promise<{ ok: boolean; message?: string }>
  register: (username: string, email: string, password: string, phone?: string | null) => Promise<RegisterResult>
  /** Alias pour register (compatibilité Figma) */
  signup: (username: string, email: string, password: string, phone?: string | null) => Promise<RegisterResult>
  logout: () => void
  /** Met à jour l'utilisateur (ex. après modification du profil) et la session */
  updateUser: (partial: Partial<AuthUser>) => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    clearLegacyAuthFromLocalStorage()
    try {
      const raw = authSession.getItem(STORAGE_KEYS.user)
      const t = authSession.getItem(TOKEN_KEY)
      if (raw && t) {
        const u = JSON.parse(raw) as User & { avatar?: string; role?: string; background_preference?: string | null }
        const bg = u.background_preference ?? null
        if (bg) try { authSession.setItem(BG_PREF_KEY, bg) } catch {}
        setUser({
          ...u,
          avatar: u.avatar_url ?? u.avatar ?? '',
          role: (u.role as 'user' | 'admin') ?? 'user',
          background_preference: bg,
          phone: (u as User & { phone?: string | null }).phone ?? null,
          two_factor_enabled:
            (u as User & { two_factor_enabled?: boolean }).two_factor_enabled === true,
        })
        setToken(t)
      }
    } catch {
      setUser(null)
      setToken(null)
    }
    setAuthReady(true)
  }, [])

  const persistSession = useCallback((uWithAvatar: AuthUser, t: string) => {
    setUser(uWithAvatar)
    setToken(t)
    authSession.setItem(STORAGE_KEYS.user, JSON.stringify(uWithAvatar))
    authSession.setItem(TOKEN_KEY, t)
    if (uWithAvatar.background_preference) {
      try {
        authSession.setItem(BG_PREF_KEY, uWithAvatar.background_preference)
      } catch {}
    }
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<LoginOutcome> => {
    if (AUTH_MODE === 'api') {
      const apiUrl = getNormalizedApiBaseUrl()
      const res = await fetch(`${apiUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      }).catch(() => null)
      if (!res || !res.ok) {
        if (!res) {
          toast.error('Impossible de joindre le serveur. Vérifiez que le backend est démarré (port 8001 par défaut).')
          return { kind: 'failed' }
        }
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string
          failedAttempts?: number
          maxFailedAttempts?: number
          accountLocked?: boolean
          emailNotVerified?: boolean
          phoneRequiredForLogin?: boolean
        }
        toast.error(errJson.error ?? 'Connexion impossible')
        if (errJson.phoneRequiredForLogin === true) {
          return { kind: 'failed', phoneRequiredForLogin: true }
        }
        if (errJson.emailNotVerified === true) {
          return { kind: 'failed', emailNotVerified: true }
        }
        const fa = errJson.failedAttempts
        const mx = errJson.maxFailedAttempts
        if (typeof fa === 'number' && typeof mx === 'number' && mx > 0) {
          return {
            kind: 'failed',
            failedAttempts: fa,
            maxFailedAttempts: mx,
            accountLocked: res.status === 403 || errJson.accountLocked === true,
          }
        }
        return { kind: 'failed' }
      }
      const data = (await res.json()) as unknown
      const parsed = parseLoginResponse(data)
      if (parsed.kind === 'twoFactor') {
        return {
          kind: 'need_code',
          sessionId: parsed.sessionId,
          devCode: parsed.devCode,
          secondFactorChannel: parsed.secondFactorChannel,
          emailDelivery: parsed.emailDelivery,
          smsDelivery: parsed.smsDelivery,
        }
      }
      if (parsed.kind === 'jwt' && data && typeof data === 'object' && 'token' in data && 'user' in data) {
        const d = data as { user: Record<string, unknown>; token: string }
        const { uWithAvatar, token: t } = applyUserAndToken(d)
        persistSession(uWithAvatar, t)
        return { kind: 'logged_in' }
      }
      return { kind: 'failed' }
    }
    const raw = localStorage.getItem('socialapp_users')
    const users: { email: string; password: string; user: User }[] = raw ? JSON.parse(raw) : []
    const found = users.find((u) => u.email === email && u.password === password)
    if (!found) return { kind: 'failed' }
    const uWithAvatar = {
      ...found.user,
      avatar: found.user.avatar_url ?? (found.user as AuthUser).avatar ?? '',
    } as AuthUser
    persistSession(uWithAvatar, 'local-' + found.user.id)
    return { kind: 'logged_in' }
  }, [persistSession])

  const requestPhoneLogin = useCallback(async (phone: string): Promise<LoginOutcome> => {
    if (AUTH_MODE !== 'api') return { kind: 'failed' }
    const apiUrl = getNormalizedApiBaseUrl()
    const res = await fetch(`${apiUrl}/auth/phone/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: phone.trim() }),
    }).catch(() => null)
    if (!res || !res.ok) {
      if (!res) toast.error('Impossible de joindre le serveur.')
      else if (res.status === 404) {
        toast.error(
          'Aucun compte avec ce numéro. Inscrivez-vous en indiquant le téléphone ou ajoutez-le dans votre profil.',
        )
      } else if (res.status === 400) {
        const j = await res.json().catch(() => ({}))
        toast.error((j as { error?: string }).error ?? 'Numéro invalide')
      } else {
        toast.error('Impossible d’envoyer le code. Réessayez plus tard.')
      }
      return { kind: 'failed' }
    }
    const data = (await res.json()) as unknown
    const parsed = parseLoginResponse(data)
    if (parsed.kind === 'twoFactor') {
      return {
        kind: 'need_code',
        sessionId: parsed.sessionId,
        devCode: parsed.devCode,
      }
    }
    return { kind: 'failed' }
  }, [])

  const verifyLoginCode = useCallback(async (sessionId: string, code: string): Promise<boolean> => {
    if (AUTH_MODE !== 'api') return false
    const apiUrl = getNormalizedApiBaseUrl()
    const res = await fetch(`${apiUrl}/login/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, code: code.trim() }),
    }).catch(() => null)
    if (!res || !res.ok) return false
    const data = (await res.json()) as { user?: Record<string, unknown>; token?: string }
    if (!data.token || !data.user) return false
    const { uWithAvatar, token: t } = applyUserAndToken({ user: data.user, token: data.token })
    persistSession(uWithAvatar, t)
    return true
  }, [persistSession])

  const resendLoginCode = useCallback(async (sessionId: string) => {
    if (AUTH_MODE !== 'api') return { ok: false }
    const apiUrl = getNormalizedApiBaseUrl()
    const body = JSON.stringify({ sessionId })
    const opts = { method: 'POST' as const, headers: { 'Content-Type': 'application/json' }, body }
    let res = await fetch(`${apiUrl}/login/resend`, opts).catch(() => null)
    if (res?.status === 404) {
      res = await fetch(`${apiUrl}/resend-login-code`, opts).catch(() => null)
    }
    if (!res) {
      toast.error('Impossible de joindre le serveur.')
      return { ok: false }
    }
    if (res.status === 429) {
      const j = (await res.json().catch(() => ({}))) as { waitSeconds?: number; error?: string }
      toast.error(j.error ?? `Attendez ${j.waitSeconds ?? 60} s.`)
      return { ok: false, waitSeconds: j.waitSeconds }
    }
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      toast.error(j.error ?? 'Impossible de renvoyer le code')
      return { ok: false }
    }
    const data = (await res.json()) as {
      message?: string
      devCode?: string
      emailDelivery?: 'smtp' | 'console'
      smsDelivery?: 'sms' | 'console'
    }
    if (data.message) toast.success(data.message)
    return {
      ok: true,
      devCode: data.devCode,
      emailDelivery: data.emailDelivery,
      smsDelivery: data.smsDelivery,
    }
  }, [])

  const verifyEmailToken = useCallback(async (token: string) => {
    if (AUTH_MODE !== 'api') return { success: false, error: 'Mode hors ligne non supporté.' }
    const apiUrl = getNormalizedApiBaseUrl()
    const key = `${apiUrl}\0${token}`
    let p = verifyEmailByKey.get(key)
    if (!p) {
      p = (async () => {
        const res = await fetch(`${apiUrl}/verify-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        }).catch(() => null)
        if (!res) return { success: false, error: 'Impossible de joindre le serveur.' }
        const data = (await res.json().catch(() => ({}))) as {
          user?: Record<string, unknown>
          token?: string
          error?: string
          message?: string
        }
        if (!res.ok) {
          return { success: false, error: data.error ?? 'Confirmation impossible.' }
        }
        if (!data.token || !data.user) {
          return { success: false, error: 'Réponse serveur invalide.' }
        }
        const { uWithAvatar, token: t } = applyUserAndToken({ user: data.user, token: data.token })
        persistSession(uWithAvatar, t)
        return { success: true, message: data.message }
      })()
      verifyEmailByKey.set(key, p)
    }
    return p
  }, [persistSession])

  const resendVerificationEmail = useCallback(async (email: string) => {
    if (AUTH_MODE !== 'api') return { ok: false }
    const apiUrl = getNormalizedApiBaseUrl()
    const res = await fetch(`${apiUrl}/resend-verification-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    }).catch(() => null)
    if (!res) {
      toast.error('Impossible de joindre le serveur.')
      return { ok: false }
    }
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean
      message?: string
      error?: string
      devVerificationUrl?: string
    }
    if (!res.ok) {
      toast.error(data.error ?? 'Impossible d’envoyer l’e-mail')
      return { ok: false }
    }
    if (data.message) toast.success(data.message)
    if (data.devVerificationUrl) {
      console.info('[Dev] Lien de vérification :', data.devVerificationUrl)
    }
    return { ok: true, message: data.message }
  }, [])

  const register = useCallback(async (username: string, email: string, password: string, phone?: string | null) => {
    if (AUTH_MODE === 'api') {
      const apiUrl = getNormalizedApiBaseUrl()
      const body: Record<string, string> = { username, email, password }
      if (phone != null && String(phone).trim()) body.phone = String(phone).trim()
      const res = await fetch(`${apiUrl}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).catch(() => null)
      if (!res || !res.ok) {
        if (!res) {
          toast.error('Impossible de joindre le serveur. Vérifiez que le backend est démarré (port 8001 par défaut).')
        } else {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string }
          toast.error(errJson.error ?? `Inscription impossible (${res.status})`)
        }
        return false
      }
      const data = (await res.json()) as {
        verificationRequired?: boolean
        message?: string
        devVerificationUrl?: string
        user?: Record<string, unknown>
        token?: string
      }
      if (data.verificationRequired === true) {
        if (data.message) toast.success(data.message)
        if (data.devVerificationUrl) {
          console.info('[Dev] Lien de vérification d’e-mail :', data.devVerificationUrl)
        }
        return 'verification_pending'
      }
      if (data.token && data.user) {
        const u = data.user as Record<string, unknown>
        const uWithAvatar = {
          ...u,
          avatar: (u.avatar_url ?? u.avatar ?? '') as string,
          role: (u.role ?? 'user') as 'user' | 'admin',
          background_preference: (u as { background_preference?: string | null }).background_preference ?? null,
          phone: (u as { phone?: string | null }).phone ?? null,
        }
        setUser(uWithAvatar as AuthUser)
        setToken(data.token)
        authSession.setItem(STORAGE_KEYS.user, JSON.stringify(uWithAvatar))
        authSession.setItem(TOKEN_KEY, data.token)
        return 'success'
      }
      return false
    }
    const raw = localStorage.getItem('socialapp_users')
    const users: { email: string; user: AuthUser; password: string }[] = raw ? JSON.parse(raw) : []
    if (users.some((u) => u.email === email || u.user.username === username)) return false
    const newUser: AuthUser = {
      id: users.length + 1,
      username,
      email,
      avatar: '',
    }
    users.push({ email, password, user: newUser })
    localStorage.setItem('socialapp_users', JSON.stringify(users))
    setUser(newUser)
    setToken('local-' + newUser.id)
    authSession.setItem(STORAGE_KEYS.user, JSON.stringify(newUser))
    authSession.setItem(TOKEN_KEY, 'local-' + newUser.id)
    return 'success'
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
    try {
      authSession.removeItem(STORAGE_KEYS.user)
      authSession.removeItem(TOKEN_KEY)
      authSession.removeItem(BG_PREF_KEY)
    } catch {}
  }, [])

  const updateUser = useCallback((partial: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev
      const next = { ...prev, ...partial }
      try {
        authSession.setItem(STORAGE_KEYS.user, JSON.stringify(next))
      } catch {}
      return next
    })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: user ? { ...user, avatar: user.avatar_url ?? user.avatar ?? '', background_preference: (user as AuthUser & { background_preference?: string | null }).background_preference ?? null } : null,
      token,
      authReady,
      login,
      verifyLoginCode,
      verifyEmailToken,
      requestPhoneLogin,
      resendLoginCode,
      resendVerificationEmail,
      register,
      signup: register,
      logout,
      updateUser,
      isAuthenticated: !!user && !!token,
    }),
    [
      user,
      token,
      authReady,
      login,
      verifyLoginCode,
      verifyEmailToken,
      requestPhoneLogin,
      resendLoginCode,
      resendVerificationEmail,
      register,
      logout,
      updateUser,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
