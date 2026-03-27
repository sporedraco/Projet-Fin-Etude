/**
 * Configuration centrale du backend : base de données, JWT, ports.
 * En production, JWT_SECRET et mots de passe doivent être définis dans .env (jamais commités).
 */
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '.env') })
dotenv.config()

import mysql from 'mysql2/promise'

const isProduction = process.env.NODE_ENV === 'production'

/** parseInt sécurisé (évite NaN si .env contient une valeur non numérique). */
function safeIntEnv(name, defaultVal, min, max) {
  const raw = process.env[name]
  const str = raw !== undefined && String(raw).trim() !== '' ? String(raw).trim() : String(defaultVal)
  const n = parseInt(str, 10)
  if (!Number.isFinite(n)) return defaultVal
  return Math.min(max, Math.max(min, n))
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (isProduction) {
    if (!secret || secret.length < 32) {
      console.error('En production, JWT_SECRET doit être défini dans .env avec au moins 32 caractères.')
      process.exit(1)
    }
    return secret
  }
  return secret || 'socialapp-dev-secret-ne-pas-utiliser-en-production'
}

export const PORT = parseInt(process.env.PORT || '8001', 10)
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4004'
export const JWT_SECRET = getJwtSecret()
export const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '7d'

/**
 * Après e-mail + mot de passe valides :
 * - `sms` : code par SMS sur le numéro enregistré (Twilio ou log console)
 * - `email` : code par e-mail (SMTP ou log console)
 * - `none` : JWT immédiat
 * Priorité : LOGIN_SECOND_FACTOR explicite, sinon USE_EMAIL_2FA=false → none, sinon email.
 */
const _login2f = (process.env.LOGIN_SECOND_FACTOR || '').trim().toLowerCase()
export const LOGIN_SECOND_FACTOR =
  _login2f === 'sms' || _login2f === 'email' || _login2f === 'none'
    ? _login2f
    : process.env.USE_EMAIL_2FA === 'false'
      ? 'none'
      : 'email'

/** @deprecated préférer LOGIN_SECOND_FACTOR === 'email' */
export const USE_EMAIL_2FA = LOGIN_SECOND_FACTOR === 'email'

/** SMTP optionnel (nodemailer). Sans SMTP, le code 2FA est affiché dans les logs du serveur. */
/** Ex. `gmail` : utilise le transport intégré Nodemailer (recommandé pour Gmail — pas besoin de SMTP_HOST). */
export const SMTP_SERVICE = (process.env.SMTP_SERVICE || '').trim()
export const SMTP_HOST = (process.env.SMTP_HOST || '').trim()
export const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587', 10)
export const SMTP_USER = (process.env.SMTP_USER || '').trim()
/** Mot de passe d’application ; les espaces sont retirés automatiquement (Gmail). */
export const SMTP_PASS = (process.env.SMTP_PASS || '').replace(/\s/g, '')
export const SMTP_FROM = (process.env.SMTP_FROM || '').trim()

/** Dev uniquement : inclure le code 2FA dans la réponse JSON (jamais en production) */
export const DEV_EXPOSE_2FA_CODE = !isProduction && process.env.DEV_EXPOSE_2FA_CODE === 'true'

/** Après ce nombre d’échecs de mot de passe, le compte est verrouillé (voir locked_until). */
export const MAX_FAILED_LOGIN_ATTEMPTS = safeIntEnv('MAX_FAILED_LOGIN_ATTEMPTS', 5, 1, 20)
/** Durée du verrouillage après trop d’échecs (minutes). Défaut 24 h. */
export const ACCOUNT_LOCK_DURATION_MINUTES = safeIntEnv('ACCOUNT_LOCK_DURATION_MINUTES', 1440, 1, 525600)

/** Tentatives max pour le code à 6 chiffres (2FA e-mail / SMS) par session. Défaut 3. */
export const LOGIN_CODE_MAX_ATTEMPTS = safeIntEnv('LOGIN_CODE_MAX_ATTEMPTS', 3, 1, 10)

/** Durée de validité du code à 6 chiffres (minutes). Défaut 5. */
export const LOGIN_CODE_TTL_MINUTES = safeIntEnv('LOGIN_CODE_TTL_MINUTES', 5, 1, 120)

/** Durée de validité du lien « réactiver le compte » envoyé par e-mail (heures). Défaut 7 jours. */
export const UNLOCK_ACCOUNT_TOKEN_TTL_HOURS = safeIntEnv('UNLOCK_ACCOUNT_TOKEN_TTL_HOURS', 168, 1, 8760)

/** Durée de validité du lien « confirmer mon e-mail » après inscription (heures). Défaut 48 h. */
export const EMAIL_VERIFICATION_TTL_HOURS = safeIntEnv('EMAIL_VERIFICATION_TTL_HOURS', 48, 1, 8760)

/** Dev : inclure l’URL de vérification dans la réponse JSON d’inscription (sans SMTP, pratique en local). */
export const DEV_EXPOSE_EMAIL_VERIFICATION_URL =
  !isProduction && process.env.DEV_EXPOSE_EMAIL_VERIFICATION_URL === 'true'

/** Twilio (optionnel) — SMS OTP connexion par téléphone */
export const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || ''
export const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || ''
/** Numéro Twilio expéditeur (E.164, ex. +33612345678) */
export const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER || ''

/** Taille max des fichiers uploadés (images avatar, posts, etc.) — Multer */
export const UPLOAD_MAX_MB = safeIntEnv('UPLOAD_MAX_MB', 20, 1, 100)
export const UPLOAD_MAX_BYTES = UPLOAD_MAX_MB * 1024 * 1024

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'socialapp',
  password: process.env.DB_PASSWORD || 'socialapp',
  database: process.env.DB_NAME || 'socialapp',
  waitForConnections: true,
  connectionLimit: 10,
})
