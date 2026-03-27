/**
 * Middlewares d'authentification et utilitaires (parsePositiveId, validatePassword).
 */
import jwt from 'jsonwebtoken'
import { pool, JWT_SECRET } from '../config.js'

export function parsePositiveId(value) {
  if (value === undefined || value === null) return null
  const n = parseInt(String(value), 10)
  if (Number.isNaN(n) || n < 1 || !Number.isFinite(n)) return null
  return n
}

export function validatePassword(password) {
  const p = String(password ?? '')
  if (p.length < 7) return { ok: false, error: 'Le mot de passe doit contenir au moins 7 caractères ou chiffres' }
  if (!/[A-Z]/.test(p)) return { ok: false, error: 'Le mot de passe doit contenir au moins une majuscule' }
  if (!/[a-z]/.test(p)) return { ok: false, error: 'Le mot de passe doit contenir au moins une minuscule' }
  if (!/\d/.test(p)) return { ok: false, error: 'Le mot de passe doit contenir au moins un chiffre' }
  if (!/[^A-Za-z0-9]/.test(p)) return { ok: false, error: 'Le mot de passe doit contenir au moins un caractère spécial (!@#$%^&*...)' }
  return { ok: true }
}

export function authMiddleware(req, res, next) {
  const auth = req.headers.authorization
  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Non authentifié' })
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: 'Token invalide' })
  }
}

export async function adminMiddleware(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT role FROM user WHERE id = ?', [req.user.userId])
    if (!rows[0] || rows[0].role !== 'admin') return res.status(403).json({ error: 'Accès réservé aux administrateurs' })
    next()
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

/** Optionnel : retourne userId si token valide, sinon null (pour GET /api/posts). */
export async function optionalAuth(req) {
  const auth = req.headers.authorization
  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : null
  if (!token) return null
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    return decoded.userId
  } catch {
    return null
  }
}
