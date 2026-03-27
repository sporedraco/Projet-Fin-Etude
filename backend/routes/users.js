/**
 * Routes utilisateur : profil courant (PUT /api/me), profil public (GET /api/profile/:username).
 */
import { pool } from '../config.js'
import { authMiddleware } from '../middleware/auth.js'
import { ensureUserBackgroundPreferenceColumn, ensureUserPhoneColumn, ensureUserTwoFactorEnabledColumn } from '../bootstrap.js'
import { normalizePhone } from '../util/phoneNormalize.js'

export function mountUsers(app) {
  app.put('/api/me', authMiddleware, async (req, res) => {
    try {
      await ensureUserBackgroundPreferenceColumn()
      await ensureUserTwoFactorEnabledColumn()
      const userId = req.user.userId
      const { username, bio, avatar_url: rawAvatarUrl, background_preference: rawBg, phone: rawPhone, two_factor_enabled: raw2fa } =
        req.body || {}
      if (process.env.NODE_ENV !== 'production') console.log('[PUT /api/me] body:', { username: !!username, bio: !!bio, avatar_url: rawAvatarUrl, background_preference: !!rawBg })
      if (username !== undefined && String(username).trim()) {
        await pool.execute('UPDATE user SET username = ? WHERE id = ?', [String(username).trim(), userId])
      }
      if (bio !== undefined) {
        await pool.execute('UPDATE user SET bio = ? WHERE id = ?', [String(bio ?? '').trim(), userId])
      }
      if (rawAvatarUrl !== undefined) {
        const avatarUrl = (rawAvatarUrl != null && String(rawAvatarUrl).trim()) ? String(rawAvatarUrl).trim() : null
        await pool.execute('UPDATE user SET avatar_url = ? WHERE id = ?', [avatarUrl, userId])
      }
      if (rawBg !== undefined) {
        const bg = (rawBg != null && String(rawBg).trim()) ? String(rawBg).trim() : null
        await pool.execute('UPDATE user SET background_preference = ? WHERE id = ?', [bg, userId])
      }
      if (rawPhone !== undefined) {
        await ensureUserPhoneColumn()
        const p = (rawPhone != null && String(rawPhone).trim()) ? String(rawPhone).trim() : ''
        if (!p) {
          await pool.execute('UPDATE user SET phone = NULL WHERE id = ?', [userId])
        } else {
          const normalized = normalizePhone(p)
          if (!normalized) return res.status(400).json({ error: 'Numéro de téléphone invalide' })
          await pool.execute('UPDATE user SET phone = ? WHERE id = ?', [normalized, userId])
        }
      }
      if (raw2fa !== undefined) {
        const on = raw2fa === true || raw2fa === 1 || String(raw2fa).toLowerCase() === 'true'
        await pool.execute('UPDATE user SET two_factor_enabled = ? WHERE id = ?', [on ? 1 : 0, userId])
      }
      const [rows] = await pool.execute(
        'SELECT id, username, email, avatar_url, bio, role, background_preference, phone, created_at, two_factor_enabled FROM user WHERE id = ?',
        [userId]
      )
      const u = rows[0]
      const bgPref = u.background_preference ?? u.BACKGROUND_PREFERENCE ?? null
      let createdAt = null
      if (u.created_at != null) {
        const d = u.created_at
        createdAt = d instanceof Date ? d.toISOString() : String(d)
      }
      const twoFactorEnabled =
        u.two_factor_enabled === undefined || u.two_factor_enabled === null
          ? false
          : Number(u.two_factor_enabled) === 1
      res.json({
        user: {
          id: u.id,
          username: u.username,
          email: u.email,
          avatar: u.avatar_url || '',
          bio: u.bio || '',
          role: u.role || 'user',
          background_preference: bgPref || null,
          phone: u.phone || null,
          created_at: createdAt,
          two_factor_enabled: twoFactorEnabled,
        },
      })
    } catch (e) {
      console.error('[PUT /api/me] erreur:', e)
      if (e.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Ce numéro est déjà utilisé par un autre compte' })
      }
      if (e.code === 'ECONNREFUSED') {
        return res.status(503).json({ error: 'Base de données indisponible' })
      }
      if (e.code === 'ER_BAD_FIELD_ERROR') {
        const msg = e.message && (e.message.includes('avatar_url') || e.message.includes('background_preference'))
          ? 'Colonne manquante (avatar_url ou background_preference). Redémarrez le backend pour appliquer la migration.'
          : 'Colonne manquante. Redémarrez le backend pour appliquer la migration.'
        return res.status(500).json({ error: msg })
      }
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.get('/api/profile/:username', async (req, res) => {
    const username = (req.params.username ?? '').toString().trim()
    if (!username) return res.status(400).json({ error: 'Username requis' })
    try {
      const [rows] = await pool.execute(
        'SELECT id, username, avatar_url, bio, created_at FROM user WHERE username = ?',
        [username]
      )
      if (!rows.length) return res.status(404).json({ error: 'Utilisateur introuvable' })
      const u = rows[0]
      let createdAt = null
      if (u.created_at != null) {
        const d = u.created_at
        createdAt = d instanceof Date ? d.toISOString() : String(d)
      }
      res.json({
        id: u.id,
        username: u.username,
        avatar: u.avatar_url || '',
        bio: u.bio || '',
        created_at: createdAt,
      })
    } catch (e) {
      console.error('[GET /api/profile/:username]', e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })
}
