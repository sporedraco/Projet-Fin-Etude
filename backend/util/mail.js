/**
 * Envoi d'e-mails (code 2FA) via SMTP optionnel (nodemailer).
 * Sans SMTP configuré : log console uniquement.
 */
import nodemailer from 'nodemailer'
import {
  SMTP_SERVICE,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
  FRONTEND_URL,
  LOGIN_CODE_TTL_MINUTES,
  EMAIL_VERIFICATION_TTL_HOURS,
} from '../config.js'

let transporter = null
let smtpMisconfigLogged = false

/** Erreur fréquente : mettre son adresse Gmail à la place du serveur SMTP */
function isInvalidSmtpHost(host) {
  return typeof host === 'string' && host.includes('@')
}

function getTransporter() {
  if (transporter) return transporter
  if (!SMTP_USER || !SMTP_PASS) return null

  const service = SMTP_SERVICE.toLowerCase()

  // Mode recommandé Gmail : Nodemailer gère host, port et TLS
  if (service === 'gmail') {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
    return transporter
  }

  // Outlook / Hotmail / Office 365 (comptes @outlook.com, @hotmail.com, etc.)
  if (service === 'outlook' || service === 'hotmail' || service === 'office365') {
    transporter = nodemailer.createTransport({
      service: 'hotmail',
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
    return transporter
  }

  // Mode explicite : SMTP_HOST + port (tout fournisseur)
  if (!SMTP_HOST) {
    if (!smtpMisconfigLogged) {
      smtpMisconfigLogged = true
      console.error(
        '[Mail] Définissez SMTP_SERVICE=gmail (recommandé) ou SMTP_HOST=smtp.gmail.com avec SMTP_USER et SMTP_PASS.',
      )
    }
    return null
  }
  if (isInvalidSmtpHost(SMTP_HOST)) {
    if (!smtpMisconfigLogged) {
      smtpMisconfigLogged = true
      console.error(
        '[Mail] SMTP_HOST incorrect : ne mettez pas votre adresse e-mail. Utilisez SMTP_SERVICE=gmail ou SMTP_HOST=smtp.gmail.com',
      )
    }
    return null
  }
  const isSecure = SMTP_PORT === 465
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: isSecure,
    ...(SMTP_PORT === 587 && !isSecure ? { requireTLS: true } : {}),
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })
  return transporter
}

/** Appelé au démarrage du serveur — aide au diagnostic (sans afficher le mot de passe). */
export function logSmtpStartupHint() {
  const hasPass = Boolean(SMTP_PASS)
  const hasUser = Boolean(SMTP_USER)
  const service = SMTP_SERVICE.toLowerCase()

  if (service === 'gmail' && hasUser && hasPass) {
    console.log('[Mail] SMTP Gmail (service intégré) | expéditeur :', SMTP_FROM || SMTP_USER)
    return
  }
  if ((service === 'outlook' || service === 'hotmail' || service === 'office365') && hasUser && hasPass) {
    console.log('[Mail] SMTP Outlook/Hotmail (service intégré) | expéditeur :', SMTP_FROM || SMTP_USER)
    return
  }

  const hasAllHost = Boolean(SMTP_HOST && hasUser && hasPass && !isInvalidSmtpHost(SMTP_HOST))
  if (hasAllHost) {
    console.log('[Mail] SMTP actif →', SMTP_HOST, '| expéditeur :', SMTP_FROM || SMTP_USER)
    return
  }

  if (SMTP_HOST || hasUser || hasPass || service) {
    console.warn(
      '[Mail] SMTP incomplet ou invalide. Gmail : SMTP_SERVICE=gmail + SMTP_USER + SMTP_PASS (mot de passe d’application).',
    )
    if (!hasPass) console.warn('[Mail] SMTP_PASS manquant ou vide.')
    if (service && service !== 'gmail' && service !== 'outlook' && service !== 'hotmail' && service !== 'office365' && !SMTP_HOST) {
      console.warn('[Mail] SMTP_SERVICE inconnu ou ajoutez SMTP_HOST (ex. smtp.gmail.com).')
    }
    if (isInvalidSmtpHost(SMTP_HOST)) console.warn('[Mail] SMTP_HOST ne doit pas contenir @.')
  } else {
    console.log('[Mail] Pas de SMTP : codes 2FA en console / DEV_EXPOSE_2FA_CODE dans l’UI.')
  }
}

/**
 * @param {string} to
 * @param {string} code
 * @returns {Promise<{ sent: boolean, delivery: 'smtp' | 'console', loggedOnly?: boolean }>}
 */
export async function sendTwoFactorCode(to, code) {
  const subject = 'SauccisApp — Code de connexion'
  const duree =
    LOGIN_CODE_TTL_MINUTES <= 1 ? '1 minute' : `${LOGIN_CODE_TTL_MINUTES} minutes`
  const text = `Votre code de connexion est : ${code}\n\nIl expire dans ${duree}.\nSi vous n'avez pas demandé cette connexion, ignorez ce message.\n\n${FRONTEND_URL}`
  const html = `<p>Votre code de connexion est : <strong>${code}</strong></p><p>Il expire dans ${duree}.</p><p>Si vous n'avez pas demandé cette connexion, ignorez ce message.</p>`

  const transport = getTransporter()
  if (!transport) {
    console.warn('\n[2FA] ⚠ Aucun SMTP utilisable. Configurez SMTP_SERVICE=gmail + SMTP_USER + SMTP_PASS dans backend/.env')
    console.warn('[2FA]    Code pour', to, ':', code, '\n')
    return { sent: false, loggedOnly: true, delivery: 'console' }
  }
  try {
    await transport.sendMail({
      from: SMTP_FROM || SMTP_USER,
      to,
      subject,
      text,
      html,
    })
    return { sent: true, delivery: 'smtp' }
  } catch (e) {
    const err = /** @type {Error & { code?: string; response?: string }} */ (e)
    console.error('[2FA] Échec envoi e-mail:', err.message)
    if (err.code) console.error('[2FA]    code:', err.code)
    if (err.response) console.error('[2FA]    réponse serveur:', String(err.response).slice(0, 200))
    console.error('[2FA] Gmail : SMTP_SERVICE=gmail, SMTP_USER=compte@gmail.com, SMTP_PASS=mot_de_passe_application (Compte Google → Sécurité).')
    console.warn('[2FA] Code pour', to, ':', code)
    return { sent: false, loggedOnly: true, delivery: 'console' }
  }
}

/**
 * E-mail envoyé quand le compte est verrouillé après trop de mauvais mots de passe.
 * @returns {Promise<{ sent: boolean, delivery: 'smtp' | 'console' }>}
 */
export async function sendAccountUnlockEmail(to, unlockUrl) {
  const subject = 'SauccisApp — Réactiver votre compte'
  const text = `Bonjour,

Votre compte SauccisApp a été temporairement verrouillé après plusieurs tentatives de connexion avec un mot de passe incorrect.

Pour réactiver votre compte et pouvoir vous reconnecter, ouvrez le lien suivant dans votre navigateur (valide plusieurs jours) :
${unlockUrl}

Si vous n'êtes pas à l'origine de ces tentatives, nous vous recommandons de changer votre mot de passe après vous être reconnecté.

— SauccisApp
${FRONTEND_URL}`
  const html = `<p>Bonjour,</p>
<p>Votre compte <strong>SauccisApp</strong> a été temporairement <strong>verrouillé</strong> après plusieurs tentatives de connexion avec un mot de passe incorrect.</p>
<p>Pour <strong>réactiver votre compte</strong> et vous connecter, cliquez sur le bouton ci-dessous :</p>
<p style="margin:24px 0"><a href="${unlockUrl.replace(/"/g, '&quot;')}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">Réactiver mon compte</a></p>
<p style="font-size:13px;color:#666">Si le bouton ne fonctionne pas, copiez-collez ce lien dans votre navigateur :<br/><span style="word-break:break-all">${unlockUrl.replace(/</g, '&lt;')}</span></p>
<p style="font-size:13px;color:#666">Si vous n'êtes pas à l'origine de ces tentatives, changez votre mot de passe après connexion.</p>
<p>— SauccisApp</p>`

  const transport = getTransporter()
  if (!transport) {
    console.warn('\n[Mail] Compte verrouillé — lien de réactivation pour', to, ':', unlockUrl, '\n')
    return { sent: false, delivery: 'console' }
  }
  try {
    await transport.sendMail({
      from: SMTP_FROM || SMTP_USER,
      to,
      subject,
      text,
      html,
    })
    return { sent: true, delivery: 'smtp' }
  } catch (e) {
    const err = /** @type {Error & { code?: string; response?: string }} */ (e)
    console.error('[Mail] Échec envoi e-mail réactivation:', err.message)
    console.warn('[Mail] Lien de réactivation pour', to, ':', unlockUrl)
    return { sent: false, delivery: 'console' }
  }
}

/**
 * Lien de confirmation d’adresse e-mail après inscription.
 * @returns {Promise<{ sent: boolean, delivery: 'smtp' | 'console' }>}
 */
export async function sendEmailVerificationEmail(to, verifyUrl) {
  const duree =
    EMAIL_VERIFICATION_TTL_HOURS <= 1
      ? '1 heure'
      : EMAIL_VERIFICATION_TTL_HOURS < 48
        ? `${EMAIL_VERIFICATION_TTL_HOURS} heures`
        : `${Math.round(EMAIL_VERIFICATION_TTL_HOURS / 24)} jour(s)`
  const subject = 'SauccisApp — Confirmez votre adresse e-mail'
  const text = `Bonjour,

Merci de vous être inscrit sur SauccisApp.

Pour activer votre compte et vérifier que cette adresse e-mail est bien la vôtre, ouvrez le lien suivant dans votre navigateur (valide ${duree}) :
${verifyUrl}

Si vous n'avez pas créé de compte, ignorez ce message.

— SauccisApp
${FRONTEND_URL}`
  const html = `<p>Bonjour,</p>
<p>Merci de vous être inscrit sur <strong>SauccisApp</strong>.</p>
<p>Pour <strong>activer votre compte</strong> et confirmer votre adresse e-mail, cliquez sur le bouton ci-dessous :</p>
<p style="margin:24px 0"><a href="${verifyUrl.replace(/"/g, '&quot;')}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">Confirmer mon e-mail</a></p>
<p style="font-size:13px;color:#666">Si le bouton ne fonctionne pas, copiez-collez ce lien :<br/><span style="word-break:break-all">${verifyUrl.replace(/</g, '&lt;')}</span></p>
<p style="font-size:13px;color:#666">Le lien est valide ${duree}. Si vous n'avez pas créé de compte, ignorez ce message.</p>
<p>— SauccisApp</p>`

  const transport = getTransporter()
  if (!transport) {
    console.warn('\n[Mail] Inscription — lien de vérification pour', to, ':', verifyUrl, '\n')
    return { sent: false, delivery: 'console' }
  }
  try {
    await transport.sendMail({
      from: SMTP_FROM || SMTP_USER,
      to,
      subject,
      text,
      html,
    })
    return { sent: true, delivery: 'smtp' }
  } catch (e) {
    const err = /** @type {Error & { code?: string; response?: string }} */ (e)
    console.error('[Mail] Échec envoi e-mail de vérification:', err.message)
    console.warn('[Mail] Lien de vérification pour', to, ':', verifyUrl)
    return { sent: false, delivery: 'console' }
  }
}

