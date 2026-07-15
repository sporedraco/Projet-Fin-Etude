import crypto from 'crypto'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import {
  pool,
  JWT_SECRET,
  JWT_EXPIRES,
  FRONTEND_URL,
  LOGIN_SECOND_FACTOR,
  DEV_EXPOSE_2FA_CODE,
  MAX_FAILED_LOGIN_ATTEMPTS,
  ACCOUNT_LOCK_DURATION_MINUTES,
  UNLOCK_ACCOUNT_TOKEN_TTL_HOURS,
  LOGIN_CODE_TTL_MINUTES,
  EMAIL_VERIFICATION_TTL_HOURS,
  DEV_EXPOSE_EMAIL_VERIFICATION_URL,
} from '../config.js'
import { validatePassword } from '../middleware/auth.js'
import {
  ensureUserBackgroundPreferenceColumn,
  ensureUserPhoneColumn,
  ensureUserTwoFactorEnabledColumn,
  ensureUserLoginLockColumns,
  ensureEmailVerificationColumns,
} from '../bootstrap.js'
import { createChallenge, verifyChallenge, resendChallengeCode } from '../util/loginChallenge.js'
import { sendTwoFactorCode, sendAccountUnlockEmail, sendEmailVerificationEmail } from '../util/mail.js'
import { normalizePhone } from '../util/phoneNormalize.js'
import { sendSmsOtp } from '../util/sms.js'

/**
 * Hash bcrypt factice : sert à exécuter une comparaison même quand l'e-mail
 * n'existe pas, afin d'égaliser le temps de réponse (anti-énumération par timing).
 */
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-timing', 10)

function userPayload(row) {
  const ev = row.email_verified
  const emailVerified =
    ev === undefined || ev === null ? true : Number(ev) === 1
  let createdAt = null
  if (row.created_at != null) {
    const d = row.created_at
    createdAt = d instanceof Date ? d.toISOString() : String(d)
  }
  const twoFactorEnabled =
    row.two_factor_enabled === undefined || row.two_factor_enabled === null
      ? false
      : Number(row.two_factor_enabled) === 1
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    avatar: row.avatar_url || '',
    bio: row.bio || '',
    role: row.role || 'user',
    background_preference: row.background_preference || null,
    phone: row.phone || null,
    email_verified: emailVerified,
    created_at: createdAt,
    two_factor_enabled: twoFactorEnabled,
  }
}

const USER_SELECT_LOGIN =
  'SELECT id, username, email, password_hash, avatar_url, bio, role, background_preference, phone, failed_login_attempts, locked_until, email_verified, created_at, two_factor_enabled FROM user WHERE email = ?'

async function selectUserByEmail(email) {
  try {
    const [rows] = await pool.execute(USER_SELECT_LOGIN, [email])
    return rows
  } catch (e) {
    if (e.code === 'ER_BAD_FIELD_ERROR') {
      if (e.message && e.message.includes('phone')) {
        await ensureUserPhoneColumn()
        const [ret] = await pool.execute(USER_SELECT_LOGIN, [email])
        return ret
      }
      if (e.message && e.message.includes('background_preference')) {
        await ensureUserBackgroundPreferenceColumn()
        const [ret] = await pool.execute(USER_SELECT_LOGIN, [email])
        return ret
      }
      if (e.message && (e.message.includes('failed_login') || e.message.includes('locked_until'))) {
        await ensureUserLoginLockColumns()
        const [ret] = await pool.execute(USER_SELECT_LOGIN, [email])
        return ret
      }
      if (e.message && e.message.includes('email_verified')) {
        await ensureEmailVerificationColumns()
        const [ret] = await pool.execute(USER_SELECT_LOGIN, [email])
        return ret
      }
      if (e.message && e.message.includes('two_factor_enabled')) {
        await ensureUserTwoFactorEnabledColumn()
        const [ret] = await pool.execute(USER_SELECT_LOGIN, [email])
        return ret
      }
    }
    throw e
  }
}

export function mountAuth(app) {
  app.post('/api/register', async (req, res) => {
    try {
      const username = (req.body.username ?? '').toString().trim()
      const email = (req.body.email ?? '').toString().trim().toLowerCase()
      const password = req.body.password
      if (!username || !email || !password) return res.status(400).json({ error: 'Champs manquants' })
      const pwdCheck = validatePassword(password)
      if (!pwdCheck.ok) return res.status(400).json({ error: pwdCheck.error })
      await ensureUserPhoneColumn()
      await ensureEmailVerificationColumns()
      const rawPhone = (req.body.phone ?? '').toString().trim()
      let normalizedPhone = null
      if (rawPhone) {
        normalizedPhone = normalizePhone(rawPhone)
        if (!normalizedPhone) return res.status(400).json({ error: 'Numéro de téléphone invalide' })
      }
      if (LOGIN_SECOND_FACTOR === 'sms' && !normalizedPhone) {
        return res.status(400).json({
          error:
            'Un numéro de téléphone est obligatoire : la connexion exige un code envoyé par SMS sur ce numéro.',
        })
      }
      const rawToken = crypto.randomBytes(32).toString('hex')
      const base = FRONTEND_URL.replace(/\/$/, '')
      const verifyUrl = `${base}/verify-email?token=${encodeURIComponent(rawToken)}`
      const hash = await bcrypt.hash(password, 10)

      const runInsert = () =>
        normalizedPhone
          ? pool.execute(
              `INSERT INTO user (username, email, password_hash, phone, email_verified, email_verification_token, email_verification_expires) VALUES (?, ?, ?, ?, 0, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))`,
              [username, email, hash, normalizedPhone, rawToken, EMAIL_VERIFICATION_TTL_HOURS],
            )
          : pool.execute(
              `INSERT INTO user (username, email, password_hash, email_verified, email_verification_token, email_verification_expires) VALUES (?, ?, ?, 0, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))`,
              [username, email, hash, rawToken, EMAIL_VERIFICATION_TTL_HOURS],
            )

      try {
        await runInsert()
      } catch (ins) {
        if (ins.code === 'ER_BAD_FIELD_ERROR') {
          await ensureEmailVerificationColumns()
          await runInsert()
        } else {
          throw ins
        }
      }

      const mailResult = await sendEmailVerificationEmail(email, verifyUrl)
      const payload = {
        verificationRequired: true,
        email,
        emailDelivery: mailResult.delivery,
        message:
          mailResult.delivery === 'smtp'
            ? 'Un e-mail de confirmation vous a été envoyé. Cliquez sur le lien pour activer votre compte.'
            : 'Aucun SMTP configuré : le lien de confirmation est affiché dans le terminal du serveur (fenêtre du backend).',
        verificationEmailSent: mailResult.sent,
      }
      if (DEV_EXPOSE_EMAIL_VERIFICATION_URL) {
        payload.devVerificationUrl = verifyUrl
      }
      return res.status(201).json(payload)
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') {
        const msg = e.message && e.message.includes('phone')
          ? 'Ce numéro de téléphone est déjà associé à un compte'
          : 'Email ou nom d\'utilisateur déjà utilisé'
        return res.status(400).json({ error: msg })
      }
      if (e.code === 'ECONNREFUSED') {
        console.error('MySQL non démarré ou inaccessible. Démarrez MySQL puis redémarrez le backend.')
        return res.status(503).json({ error: 'Base de données indisponible' })
      }
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  /** Confirme l’adresse e-mail (lien reçu après inscription) ; renvoie JWT + user. */
  app.post('/api/verify-email', async (req, res) => {
    try {
      const token = (req.body.token ?? '').toString().trim()
      if (!token || token.length < 32) return res.status(400).json({ error: 'Lien invalide.' })
      await ensureEmailVerificationColumns()
      const [rows] = await pool.execute(
        'SELECT id, email_verification_expires, email_verified FROM user WHERE email_verification_token = ?',
        [token],
      )
      const u = rows[0]
      if (!u) return res.status(400).json({ error: 'Lien invalide ou déjà utilisé.' })
      if (u.email_verification_expires && new Date(u.email_verification_expires).getTime() < Date.now()) {
        return res.status(400).json({
          error: 'Ce lien a expiré. Utilisez « Renvoyer le lien de confirmation » depuis la connexion.',
        })
      }
      await pool.execute(
        'UPDATE user SET email_verified = 1, email_verification_token = NULL, email_verification_expires = NULL WHERE id = ?',
        [u.id],
      )
      await ensureUserTwoFactorEnabledColumn()
      let users
      try {
        ;[users] = await pool.execute(
          'SELECT id, username, email, avatar_url, bio, role, background_preference, phone, email_verified, created_at, two_factor_enabled FROM user WHERE id = ?',
          [u.id],
        )
      } catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR' && err.message && err.message.includes('email_verified')) {
          ;[users] = await pool.execute(
            'SELECT id, username, email, avatar_url, bio, role, background_preference, phone, created_at, two_factor_enabled FROM user WHERE id = ?',
            [u.id],
          )
        } else if (err.code === 'ER_BAD_FIELD_ERROR' && err.message && err.message.includes('two_factor_enabled')) {
          ;[users] = await pool.execute(
            'SELECT id, username, email, avatar_url, bio, role, background_preference, phone, email_verified, created_at FROM user WHERE id = ?',
            [u.id],
          )
        } else throw err
      }
      const user = users[0]
      if (user) user.email_verified = 1
      const jwtToken = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES })
      res.json({
        ok: true,
        user: userPayload(user),
        token: jwtToken,
        message: 'Adresse e-mail confirmée. Vous êtes connecté.',
      })
    } catch (e) {
      if (e.code === 'ECONNREFUSED') {
        return res.status(503).json({ error: 'Base de données indisponible' })
      }
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  /** Renvoie un lien de confirmation (compte non encore vérifié). */
  app.post('/api/resend-verification-email', async (req, res) => {
    try {
      const email = (req.body.email ?? '').toString().trim().toLowerCase()
      if (!email) return res.status(400).json({ error: 'E-mail requis' })
      await ensureEmailVerificationColumns()
      const [rows] = await pool.execute('SELECT id, email, email_verified FROM user WHERE email = ?', [email])
      const row = rows[0]
      if (!row) {
        return res.json({
          ok: true,
          message: 'Si un compte existe pour cette adresse, un e-mail de confirmation vous a été envoyé.',
        })
      }
      if (Number(row.email_verified) === 1) {
        return res.status(400).json({
          error: 'Cette adresse e-mail est déjà confirmée. Vous pouvez vous connecter.',
        })
      }
      const rawToken = crypto.randomBytes(32).toString('hex')
      const base = FRONTEND_URL.replace(/\/$/, '')
      const verifyUrl = `${base}/verify-email?token=${encodeURIComponent(rawToken)}`
      await pool.execute(
        'UPDATE user SET email_verification_token = ?, email_verification_expires = DATE_ADD(NOW(), INTERVAL ? HOUR) WHERE id = ?',
        [rawToken, EMAIL_VERIFICATION_TTL_HOURS, row.id],
      )
      const mailResult = await sendEmailVerificationEmail(row.email, verifyUrl)
      const out = {
        ok: true,
        message:
          mailResult.delivery === 'smtp'
            ? 'Un nouvel e-mail de confirmation vous a été envoyé.'
            : 'Consultez le terminal du serveur pour le nouveau lien de confirmation.',
        emailDelivery: mailResult.delivery,
      }
      if (DEV_EXPOSE_EMAIL_VERIFICATION_URL) {
        out.devVerificationUrl = verifyUrl
      }
      return res.json(out)
    } catch (e) {
      if (e.code === 'ECONNREFUSED') {
        return res.status(503).json({ error: 'Base de données indisponible' })
      }
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  /**
   * Étape 1 : e-mail + mot de passe.
   * - LOGIN_SECOND_FACTOR=sms|email : sessionId + code (SMS ou mail), puis POST /api/login/verify.
   * - none : JWT + user.
   */
  app.post('/api/login', async (req, res) => {
    try {
      const email = (req.body.email ?? '').toString().trim().toLowerCase()
      const password = req.body.password
      if (!email || !password) return res.status(400).json({ error: 'Champs manquants' })
      await ensureUserLoginLockColumns()
      await ensureUserTwoFactorEnabledColumn()
      const rows = await selectUserByEmail(email)
      const row = rows[0]

      if (row && row.locked_until) {
        const until = new Date(row.locked_until).getTime()
        if (until <= Date.now()) {
          await pool.execute(
            'UPDATE user SET failed_login_attempts = 0, locked_until = NULL, unlock_token = NULL, unlock_token_expires = NULL WHERE id = ?',
            [row.id],
          )
          row.failed_login_attempts = 0
          row.locked_until = null
        }
      }
      if (row && row.locked_until) {
        return res.status(403).json({
          error:
            'Compte temporairement verrouillé après trop de tentatives de connexion. Réessayez plus tard ou contactez un administrateur.',
          lockedUntil: row.locked_until,
          accountLocked: true,
        })
      }

      // E-mail inconnu : comparaison factice pour égaliser le temps de réponse (anti-énumération par timing), même message 401
      if (!row) {
        await bcrypt.compare(String(password), DUMMY_PASSWORD_HASH)
        return res.status(401).json({ error: 'Email ou mot de passe incorrect' })
      }
      const passwordOk = await bcrypt.compare(String(password), row.password_hash)
      if (!passwordOk) {
        // Incrément atomique en base (ne pas se fier au SELECT initial — évite compteur bloqué à 0)
        try {
          await pool.execute(
            'UPDATE user SET failed_login_attempts = IFNULL(failed_login_attempts, 0) + 1 WHERE id = ?',
            [row.id],
          )
        } catch (e) {
          if (e.code === 'ER_BAD_FIELD_ERROR') {
            await ensureUserLoginLockColumns()
            await pool.execute(
              'UPDATE user SET failed_login_attempts = IFNULL(failed_login_attempts, 0) + 1 WHERE id = ?',
              [row.id],
            )
          } else {
            throw e
          }
        }
        const [freshRows] = await pool.execute('SELECT failed_login_attempts, email FROM user WHERE id = ?', [row.id])
        const next = Number(freshRows[0]?.failed_login_attempts ?? 0)
        const emailForMail = freshRows[0]?.email ?? row.email

        if (next >= MAX_FAILED_LOGIN_ATTEMPTS) {
          const rawToken = crypto.randomBytes(32).toString('hex')
          const base = FRONTEND_URL.replace(/\/$/, '')
          const unlockUrl = `${base}/unlock-account?token=${encodeURIComponent(rawToken)}`
          try {
            await pool.execute(
              `UPDATE user SET locked_until = DATE_ADD(NOW(), INTERVAL ? MINUTE), unlock_token = ?, unlock_token_expires = DATE_ADD(NOW(), INTERVAL ? HOUR) WHERE id = ?`,
              [ACCOUNT_LOCK_DURATION_MINUTES, rawToken, UNLOCK_ACCOUNT_TOKEN_TTL_HOURS, row.id],
            )
          } catch (e) {
            if (e.code === 'ER_BAD_FIELD_ERROR') {
              await ensureUserLoginLockColumns()
              await pool.execute(
                `UPDATE user SET locked_until = DATE_ADD(NOW(), INTERVAL ? MINUTE), unlock_token = ?, unlock_token_expires = DATE_ADD(NOW(), INTERVAL ? HOUR) WHERE id = ?`,
                [ACCOUNT_LOCK_DURATION_MINUTES, rawToken, UNLOCK_ACCOUNT_TOKEN_TTL_HOURS, row.id],
              )
            } else {
              throw e
            }
          }
          const mailResult = await sendAccountUnlockEmail(emailForMail, unlockUrl)
          return res.status(403).json({
            error:
              mailResult.delivery === 'smtp'
                ? `Compte verrouillé après ${MAX_FAILED_LOGIN_ATTEMPTS} tentatives infructueuses. Un e-mail avec un lien pour réactiver votre compte vous a été envoyé.`
                : `Compte verrouillé après ${MAX_FAILED_LOGIN_ATTEMPTS} tentatives infructueuses. Consultez le terminal du serveur pour le lien de réactivation (aucun SMTP configuré) ou contactez un administrateur.`,
            accountLocked: true,
            failedAttempts: next,
            maxFailedAttempts: MAX_FAILED_LOGIN_ATTEMPTS,
            unlockEmailSent: mailResult.sent,
            unlockEmailDelivery: mailResult.delivery,
          })
        }

        // Réponse identique à celle d'un e-mail inconnu (pas de fuite du compteur → anti-énumération).
        // Le compteur reste géré côté serveur pour le verrouillage, mais n'est pas exposé au client.
        return res.status(401).json({ error: 'Email ou mot de passe incorrect' })
      }

      const emailVerified =
        row.email_verified === undefined || row.email_verified === null
          ? true
          : Number(row.email_verified) === 1
      if (!emailVerified) {
        return res.status(403).json({
          error:
            'Veuillez confirmer votre adresse e-mail avant de vous connecter. Vérifiez votre boîte de réception ou renvoyez le lien de confirmation.',
          emailNotVerified: true,
        })
      }

      await pool.execute(
        'UPDATE user SET failed_login_attempts = 0, locked_until = NULL, unlock_token = NULL, unlock_token_expires = NULL WHERE id = ?',
        [row.id],
      )

      const twoFactorEnabled =
        row.two_factor_enabled === undefined || row.two_factor_enabled === null
          ? false
          : Number(row.two_factor_enabled) === 1

      if (LOGIN_SECOND_FACTOR === 'sms' && twoFactorEnabled) {
        await ensureUserPhoneColumn()
        const normalized = normalizePhone((row.phone ?? '').toString())
        if (!normalized) {
          return res.status(403).json({
            error:
              'Aucun numéro mobile enregistré sur ce compte : impossible d’envoyer le code par SMS. Un administrateur peut en ajouter un en base ou passer LOGIN_SECOND_FACTOR=email sur le serveur.',
            phoneRequiredForLogin: true,
          })
        }
        const { sessionId, plainCode } = await createChallenge(row.id, email, {
          deliveryChannel: 'sms',
          smsTo: normalized,
        })
        const smsResult = await sendSmsOtp(
          normalized,
          `SauccisApp : votre code de connexion est ${plainCode} (valide ${LOGIN_CODE_TTL_MINUTES} min).`,
        )
        const payload = {
          twoFactorRequired: true,
          sessionId,
          secondFactorChannel: 'sms',
          smsSent: smsResult.sent === true,
          smsDelivery: smsResult.loggedOnly ? 'console' : 'sms',
          message: smsResult.sent
            ? 'Un code a été envoyé par SMS au numéro associé à votre compte.'
            : 'Twilio non configuré : le code SMS est affiché dans le terminal du serveur (fenêtre du backend).',
        }
        if (DEV_EXPOSE_2FA_CODE) payload.devCode = plainCode
        return res.json(payload)
      }

      if (LOGIN_SECOND_FACTOR === 'email' && twoFactorEnabled) {
        const { sessionId, plainCode } = await createChallenge(row.id, email, { deliveryChannel: 'email' })
        const mailResult = await sendTwoFactorCode(email, plainCode)
        const payload = {
          twoFactorRequired: true,
          sessionId,
          secondFactorChannel: 'email',
          emailDelivery: mailResult.delivery,
          emailSent: mailResult.sent,
          message:
            mailResult.delivery === 'smtp'
              ? 'Un code a été envoyé à votre adresse e-mail.'
              : 'Aucun SMTP configuré : le code est affiché dans le terminal du serveur (voir la fenêtre du backend).',
        }
        if (DEV_EXPOSE_2FA_CODE) payload.devCode = plainCode
        return res.json(payload)
      }

      const token = jwt.sign({ userId: row.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES })
      res.json({
        user: userPayload(row),
        token,
      })
    } catch (e) {
      if (e.code === 'ECONNREFUSED') {
        console.error('MySQL non démarré ou inaccessible. Démarrez MySQL puis redémarrez le backend.')
        return res.status(503).json({ error: 'Base de données indisponible' })
      }
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  /**
   * Renvoyer un code 2FA (e-mail ou SMS selon la session).
   * Cooldown côté serveur (voir loginChallenge.RESEND_COOLDOWN_MS).
   * Alias : POST /api/resend-login-code (même handler) pour proxies / anciens clients.
   */
  async function handleLoginResend(req, res) {
    try {
      const sessionId = (req.body.sessionId ?? '').toString().trim()
      if (!sessionId) return res.status(400).json({ error: 'sessionId requis' })
      const result = await resendChallengeCode(sessionId)
      if (!result.ok) {
        if (result.error === 'rate_limit') {
          return res.status(429).json({
            error: `Attendez ${result.waitSeconds} s avant de redemander un code.`,
            waitSeconds: result.waitSeconds,
          })
        }
        if (result.error === 'expired') return res.status(401).json({ error: 'Session expirée. Reconnectez-vous.' })
        return res.status(401).json({ error: 'Session invalide. Reconnectez-vous.' })
      }
      const channel = result.deliveryChannel ?? 'email'
      if (channel === 'sms' && result.smsTo) {
        const smsRes = await sendSmsOtp(
          result.smsTo,
          `SauccisApp : votre code de connexion est ${result.plainCode} (valide ${LOGIN_CODE_TTL_MINUTES} min).`,
        )
        const payload = {
          ok: true,
          message: smsRes.sent
            ? 'Un nouveau code a été envoyé par SMS.'
            : 'Twilio non configuré : le nouveau code est dans le terminal du serveur.',
          smsDelivery: smsRes.loggedOnly ? 'console' : 'sms',
        }
        if (DEV_EXPOSE_2FA_CODE) payload.devCode = result.plainCode
        return res.json(payload)
      }
      const mailResult = await sendTwoFactorCode(result.email, result.plainCode)
      const payload = {
        ok: true,
        emailDelivery: mailResult.delivery,
        emailSent: mailResult.sent,
        message:
          mailResult.delivery === 'smtp'
            ? 'Un nouveau code a été envoyé à votre adresse e-mail.'
            : 'Pas de SMTP : le nouveau code est dans le terminal du backend.',
      }
      if (DEV_EXPOSE_2FA_CODE) payload.devCode = result.plainCode
      res.json(payload)
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  }
  app.post('/api/login/resend', handleLoginResend)
  app.post('/api/resend-login-code', handleLoginResend)

  /** Étape 2 : code reçu par e-mail ou SMS (selon la session) */
  app.post('/api/login/verify', async (req, res) => {
    try {
      const sessionId = (req.body.sessionId ?? '').toString().trim()
      const code = req.body.code
      if (!sessionId || code === undefined || code === null) {
        return res.status(400).json({ error: 'sessionId et code requis' })
      }
      const result = await verifyChallenge(sessionId, String(code))
      if (!result.ok) {
        const status = result.error === 'too_many_attempts' ? 429 : 401
        const msg =
          result.error === 'expired'
            ? 'Code expiré. Reconnectez-vous.'
            : result.error === 'too_many_attempts'
              ? 'Trop de tentatives. Reconnectez-vous.'
              : result.error === 'invalid_session'
                ? 'Session invalide. Reconnectez-vous.'
                : 'Code incorrect'
        return res.status(status).json({ error: msg })
      }
      await ensureUserTwoFactorEnabledColumn()
      let rows
      try {
        ;[rows] = await pool.execute(
          'SELECT id, username, email, avatar_url, bio, role, background_preference, phone, created_at, two_factor_enabled FROM user WHERE id = ?',
          [result.userId],
        )
      } catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR' && err.message && err.message.includes('two_factor_enabled')) {
          ;[rows] = await pool.execute(
            'SELECT id, username, email, avatar_url, bio, role, background_preference, phone, created_at FROM user WHERE id = ?',
            [result.userId],
          )
        } else throw err
      }
      const row = rows[0]
      if (!row) return res.status(404).json({ error: 'Utilisateur introuvable' })
      const token = jwt.sign({ userId: row.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES })
      res.json({
        user: userPayload(row),
        token,
      })
    } catch (e) {
      if (e.code === 'ECONNREFUSED') {
        return res.status(503).json({ error: 'Base de données indisponible' })
      }
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  /**
   * Réactive un compte verrouillé (trop de mauvais mots de passe) via le lien reçu par e-mail.
   */
  app.post('/api/auth/unlock-account', async (req, res) => {
    try {
      const token = (req.body.token ?? '').toString().trim()
      if (!token || token.length < 32) return res.status(400).json({ error: 'Lien invalide.' })
      await ensureUserLoginLockColumns()
      const [rows] = await pool.execute(
        'SELECT id, unlock_token_expires FROM user WHERE unlock_token = ?',
        [token],
      )
      const u = rows[0]
      if (!u) return res.status(400).json({ error: 'Lien invalide ou déjà utilisé.' })
      if (u.unlock_token_expires && new Date(u.unlock_token_expires).getTime() < Date.now()) {
        return res.status(400).json({
          error: 'Ce lien a expiré. Contactez un administrateur si vous ne pouvez toujours pas vous connecter.',
        })
      }
      await pool.execute(
        'UPDATE user SET failed_login_attempts = 0, locked_until = NULL, unlock_token = NULL, unlock_token_expires = NULL WHERE id = ?',
        [u.id],
      )
      res.json({ ok: true, message: 'Compte réactivé. Vous pouvez vous connecter avec votre e-mail et mot de passe.' })
    } catch (e) {
      if (e.code === 'ER_BAD_FIELD_ERROR') {
        await ensureUserLoginLockColumns()
        return res.status(503).json({ error: 'Base de données en cours de mise à jour. Réessayez dans quelques secondes.' })
      }
      if (e.code === 'ECONNREFUSED') {
        return res.status(503).json({ error: 'Base de données indisponible' })
      }
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  /**
   * Connexion uniquement par téléphone : envoie un SMS (ou log console) avec le même mécanisme de session que la 2FA e-mail.
   * Le compte doit avoir un numéro enregistré (inscription ou profil).
   */
  app.post('/api/auth/phone/request', async (req, res) => {
    try {
      await ensureUserPhoneColumn()
      const normalized = normalizePhone((req.body.phone ?? '').toString())
      if (!normalized) return res.status(400).json({ error: 'Numéro de téléphone invalide' })
      const [rows] = await pool.execute(
        'SELECT id, username, email, avatar_url, bio, role, background_preference, phone, created_at FROM user WHERE phone = ?',
        [normalized]
      )
      const row = rows[0]
      if (!row) {
        return res.status(404).json({
          error:
            'Aucun compte associé à ce numéro. Inscrivez-vous avec ce numéro ou ajoutez-le dans votre profil après connexion par e-mail.',
        })
      }
      const { sessionId, plainCode } = await createChallenge(row.id, row.email, {
        deliveryChannel: 'sms',
        smsTo: normalized,
      })
      await sendSmsOtp(
        normalized,
        `SauccisApp : votre code de connexion est ${plainCode} (valide ${LOGIN_CODE_TTL_MINUTES} min).`,
      )
      const payload = {
        twoFactorRequired: true,
        sessionId,
        message: 'Un code a été envoyé par SMS (ou consultez les logs du serveur si Twilio n’est pas configuré).',
      }
      if (DEV_EXPOSE_2FA_CODE) payload.devCode = plainCode
      res.json(payload)
    } catch (e) {
      if (e.code === 'ECONNREFUSED') {
        return res.status(503).json({ error: 'Base de données indisponible' })
      }
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })
}
