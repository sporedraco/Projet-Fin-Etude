/**
 * Sessions de connexion en deux étapes : après validation du mot de passe,
 * un code à 6 chiffres est envoyé par e-mail et vérifié ici (stockage en mémoire).
 */
import crypto from 'crypto'
import bcrypt from 'bcrypt'
import { LOGIN_CODE_MAX_ATTEMPTS, LOGIN_CODE_TTL_MINUTES } from '../config.js'

const TTL_MS = LOGIN_CODE_TTL_MINUTES * 60 * 1000
/** Alias config — utilisé par les tests et la vérification du code */
export const MAX_ATTEMPTS = LOGIN_CODE_MAX_ATTEMPTS

/**
 * deliveryChannel: 'email' (2FA après login) | 'sms' (connexion téléphone)
 * smsTo : numéro normalisé si channel sms
 * lastResendAt : horodatage du dernier renvoi (cooldown entre renvois ; le 1er renvoi est toujours autorisé)
 * @type {Map<string, { userId: number, email: string, codeHash: string, expiresAt: number, attempts: number, lastResendAt?: number, deliveryChannel?: 'email' | 'sms', smsTo?: string | null }>}
 */
const challengeStore = new Map()

/** Délai minimum entre deux envois (création ou renvoi), en ms */
export const RESEND_COOLDOWN_MS = 60 * 1000

let purgeInterval = null

export function startChallengePurgeInterval() {
  if (purgeInterval) return
  purgeInterval = setInterval(() => {
    purgeExpiredChallenges()
  }, 60 * 1000)
}

export function purgeExpiredChallenges() {
  const now = Date.now()
  for (const [id, row] of challengeStore) {
    if (now > row.expiresAt) challengeStore.delete(id)
  }
}

/**
 * @param {{ deliveryChannel?: 'email' | 'sms', smsTo?: string | null }} [opts]
 * @returns {Promise<{ sessionId: string, plainCode: string }>}
 */
export async function createChallenge(userId, email, opts = {}) {
  purgeExpiredChallenges()
  const sessionId = crypto.randomBytes(32).toString('hex')
  const plainCode = String(crypto.randomInt(100000, 1000000))
  const codeHash = await bcrypt.hash(plainCode, 10)
  const deliveryChannel = opts.deliveryChannel ?? 'email'
  const smsTo = opts.smsTo ?? null
  challengeStore.set(sessionId, {
    userId,
    email,
    codeHash,
    expiresAt: Date.now() + TTL_MS,
    attempts: 0,
    deliveryChannel,
    smsTo: deliveryChannel === 'sms' ? smsTo : null,
  })
  return { sessionId, plainCode }
}

/**
 * Régénère un code pour une session existante (renvoi e-mail / SMS).
 * @returns {Promise<{ ok: true, plainCode: string, email: string } | { ok: false, error: string, waitSeconds?: number }>}
 */
export async function resendChallengeCode(sessionId) {
  purgeExpiredChallenges()
  const row = challengeStore.get(sessionId)
  if (!row) return { ok: false, error: 'invalid_session' }
  if (Date.now() > row.expiresAt) {
    challengeStore.delete(sessionId)
    return { ok: false, error: 'expired' }
  }
  const last = row.lastResendAt
  if (last != null && Date.now() - last < RESEND_COOLDOWN_MS) {
    const elapsed = Date.now() - last
    const waitSeconds = Math.max(1, Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000))
    return { ok: false, error: 'rate_limit', waitSeconds }
  }
  const plainCode = String(crypto.randomInt(100000, 1000000))
  row.codeHash = await bcrypt.hash(plainCode, 10)
  row.expiresAt = Date.now() + TTL_MS
  row.attempts = 0
  row.lastResendAt = Date.now()
  challengeStore.set(sessionId, row)
  return {
    ok: true,
    plainCode,
    email: row.email,
    deliveryChannel: row.deliveryChannel ?? 'email',
    smsTo: row.smsTo ?? null,
  }
}

/**
 * @returns {Promise<{ ok: true, userId: number } | { ok: false, error: string }>}
 */
export async function verifyChallenge(sessionId, codePlain) {
  purgeExpiredChallenges()
  const row = challengeStore.get(sessionId)
  if (!row) return { ok: false, error: 'invalid_session' }
  if (Date.now() > row.expiresAt) {
    challengeStore.delete(sessionId)
    return { ok: false, error: 'expired' }
  }
  const match = await bcrypt.compare(String(codePlain).trim(), row.codeHash)
  if (match) {
    challengeStore.delete(sessionId)
    return { ok: true, userId: row.userId }
  }
  row.attempts += 1
  if (row.attempts >= MAX_ATTEMPTS) {
    challengeStore.delete(sessionId)
    return { ok: false, error: 'too_many_attempts' }
  }
  challengeStore.set(sessionId, row)
  return { ok: false, error: 'wrong_code' }
}

/** Pour les tests uniquement : réinitialise le store */
export function __resetChallengeStoreForTests() {
  challengeStore.clear()
}
