import { pushHttpLog } from '../util/httpRequestLog.js'

const SKIP_PREFIXES = ['/upload']

function shouldSkip(req) {
  const p = req.path || ''
  return SKIP_PREFIXES.some((prefix) => p === prefix || p.startsWith(prefix + '/'))
}

/**
 * Enregistre chaque requête (méthode, chemin, statut, durée) dans le tampon admin.
 */
export function httpRequestLogger(req, res, next) {
  if (shouldSkip(req)) return next()
  const start = Date.now()
  res.on('finish', () => {
    try {
      const path = req.originalUrl || req.url || ''
      const ip =
        (typeof req.ip === 'string' && req.ip) ||
        req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
        req.socket?.remoteAddress ||
        null
      const ua = req.get('user-agent')
      pushHttpLog({
        method: req.method || 'GET',
        path: path.length > 2000 ? path.slice(0, 2000) + '…' : path,
        status: res.statusCode || 0,
        ms: Date.now() - start,
        ip: ip || null,
        ua: ua ? ua.slice(0, 300) : null,
      })
    } catch {
      /* ignore */
    }
  })
  next()
}
