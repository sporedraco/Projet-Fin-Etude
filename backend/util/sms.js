/**
 * Envoi SMS (OTP) — Twilio si configuré, sinon log console (comme l’e-mail sans SMTP).
 */
import {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_FROM_NUMBER,
} from '../config.js'

/**
 * @param {string} e164Like — chiffres (ex. 33612345678), préfixe + pour Twilio international
 * @param {string} message
 */
export async function sendSmsOtp(e164Like, message) {
  const to = e164Like.startsWith('+') ? e164Like : `+${e164Like}`
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER) {
    console.warn('[SMS] Twilio non configuré — OTP pour', to, ':', message)
    return { sent: false, loggedOnly: true }
  }
  const sid = TWILIO_ACCOUNT_SID
  const token = TWILIO_AUTH_TOKEN
  const auth = Buffer.from(`${sid}:${token}`).toString('base64')
  const body = new URLSearchParams({
    To: to,
    From: TWILIO_FROM_NUMBER,
    Body: message,
  })
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    })
    if (!res.ok) {
      const t = await res.text()
      console.error('[SMS] Twilio erreur:', res.status, t)
      try {
        const j = JSON.parse(t)
        if (j.code === 21266) {
          console.warn(
            '[SMS] Le numéro destinataire (compte utilisateur) est le même que TWILIO_FROM_NUMBER. Twilio interdit d’envoyer un SMS d’un numéro vers lui-même. Utilisez comme From le numéro Twilio acheté dans la console, et comme téléphone du compte un autre numéro (ex. votre mobile personnel pour les tests).',
          )
        }
        if (j.code === 21608) {
          console.warn(
            '[SMS] Compte Twilio Trial : le destinataire doit être un numéro « vérifié ». Console → Account → Phone numbers → Verified caller IDs (ou https://console.twilio.com/us1/develop/phone-numbers/manage/verified ) → ajoutez le numéro qui reçoit le SMS (ex. +336…). Ou passez un compte payant pour envoyer à n’importe quel numéro.',
          )
        }
      } catch {
        /* corps non JSON */
      }
      console.warn('[SMS] OTP pour', to, ':', message)
      return { sent: false, loggedOnly: true }
    }
    return { sent: true }
  } catch (e) {
    console.error('[SMS]', e.message)
    console.warn('[SMS] OTP pour', to, ':', message)
    return { sent: false, loggedOnly: true }
  }
}
