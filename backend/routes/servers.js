import { pool } from '../config.js'
import { authMiddleware, parsePositiveId } from '../middleware/auth.js'
import { getVoiceOccupancyForServerVoiceChannels } from '../websocket.js'

async function getServerMemberRole(serverId, userId) {
  const [rows] = await pool.execute('SELECT role FROM server_user WHERE server_id = ? AND user_id = ?', [serverId, userId])
  return rows[0]?.role ?? null
}

async function ensureChannelUserLimitColumnOnce() {
  try {
    await pool.execute('ALTER TABLE channel ADD COLUMN user_limit INT NULL DEFAULT NULL')
  } catch (e) {
    if (e.code !== 'ER_DUP_FIELDNAME') throw e
  }
}

export function mountServers(app) {
  app.get('/api/servers', authMiddleware, async (req, res) => {
    try {
      const userId = req.user.userId
      const [rows] = await pool.execute(
        'SELECT s.id, s.name, s.icon_url, s.owner_id, s.created_at, su.role AS my_role FROM server s INNER JOIN server_user su ON s.id = su.server_id AND su.user_id = ? ORDER BY s.name',
        [userId]
      )
      res.json(rows.map((r) => ({ id: r.id, name: r.name, icon_url: r.icon_url || null, owner_id: r.owner_id, created_at: r.created_at, my_role: r.my_role || 'member' })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.post('/api/servers', authMiddleware, async (req, res) => {
    try {
      const { name, icon_url: rawIconUrl } = req.body || {}
      const userId = req.user.userId
      if (!name || !String(name).trim()) return res.status(400).json({ error: 'Nom requis' })
      const iconUrl = (rawIconUrl != null && String(rawIconUrl).trim()) ? String(rawIconUrl).trim() : null
      const [ins] = await pool.execute('INSERT INTO server (name, icon_url, owner_id) VALUES (?, ?, ?)', [String(name).trim(), iconUrl, userId])
      await pool.execute('INSERT INTO server_user (server_id, user_id, role) VALUES (?, ?, ?)', [ins.insertId, userId, 'owner'])
      const [rows] = await pool.execute('SELECT id, name, icon_url, owner_id, created_at FROM server WHERE id = ?', [ins.insertId])
      const row = rows[0] || {}
      res.status(201).json({ id: row.id, name: row.name, icon_url: row.icon_url ?? null, owner_id: row.owner_id, created_at: row.created_at })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.put('/api/servers/:id', authMiddleware, async (req, res) => {
    try {
      const serverId = parsePositiveId(req.params.id)
      if (serverId === null) return res.status(400).json({ error: 'ID serveur invalide' })
      const userId = req.user.userId
      const role = await getServerMemberRole(serverId, userId)
      if (role !== 'owner') return res.status(403).json({ error: 'Propriétaire uniquement' })
      const { name, icon_url: rawIconUrl } = req.body || {}
      if (name !== undefined) await pool.execute('UPDATE server SET name = ? WHERE id = ?', [String(name).trim(), serverId])
      if (rawIconUrl !== undefined) {
        const iconUrl = (rawIconUrl != null && String(rawIconUrl).trim()) ? String(rawIconUrl).trim() : null
        await pool.execute('UPDATE server SET icon_url = ? WHERE id = ?', [iconUrl, serverId])
      }
      const [rows] = await pool.execute('SELECT id, name, icon_url, owner_id, created_at FROM server WHERE id = ?', [serverId])
      res.json(rows[0] || {})
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.delete('/api/servers/:id', authMiddleware, async (req, res) => {
    try {
      const serverId = parsePositiveId(req.params.id)
      if (serverId === null) return res.status(400).json({ error: 'ID serveur invalide' })
      const userId = req.user.userId
      const role = await getServerMemberRole(serverId, userId)
      if (role !== 'owner') return res.status(403).json({ error: 'Propriétaire uniquement' })
      await pool.execute('DELETE FROM server WHERE id = ?', [serverId])
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.post('/api/servers/join', authMiddleware, async (req, res) => {
    try {
      const serverId = parsePositiveId(req.body?.serverId)
      if (serverId === null) return res.status(400).json({ error: 'ID serveur invalide' })
      const userId = req.user.userId
      const [serverRows] = await pool.execute('SELECT id FROM server WHERE id = ?', [serverId])
      if (!serverRows.length) return res.status(404).json({ error: 'Serveur introuvable' })
      const role = await getServerMemberRole(serverId, userId)
      if (role) return res.status(400).json({ error: 'Vous faites déjà partie de ce serveur' })
      await pool.execute('INSERT INTO server_user (server_id, user_id, role) VALUES (?, ?, ?)', [serverId, userId, 'member'])
      const [rows] = await pool.execute('SELECT id, name, icon_url, owner_id, created_at FROM server WHERE id = ?', [serverId])
      res.json({ id: rows[0].id, name: rows[0].name, icon_url: rows[0].icon_url || null, owner_id: rows[0].owner_id, my_role: 'member' })
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Vous faites déjà partie de ce serveur' })
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.get('/api/servers/:id/channels', authMiddleware, async (req, res) => {
    try {
      const serverId = parsePositiveId(req.params.id)
      if (serverId === null) return res.status(400).json({ error: 'ID serveur invalide' })
      const userId = req.user.userId
      const role = await getServerMemberRole(serverId, userId)
      if (!role) return res.status(403).json({ error: 'Accès refusé' })
      let rows
      try {
        const [r] = await pool.execute('SELECT id, server_id, name, type, user_limit, created_at FROM channel WHERE server_id = ? ORDER BY type, name', [serverId])
        rows = r
      } catch (e) {
        if (e.code === 'ER_BAD_FIELD_ERROR' && e.message && e.message.includes('user_limit')) {
          await ensureChannelUserLimitColumnOnce()
          const [r] = await pool.execute('SELECT id, server_id, name, type, user_limit, created_at FROM channel WHERE server_id = ? ORDER BY type, name', [serverId])
          rows = r
        } else throw e
      }
      res.json(rows.map((r) => ({ ...r, user_limit: r.user_limit ?? null })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.get('/api/servers/:id/voice-occupancy', authMiddleware, async (req, res) => {
    try {
      const serverId = parsePositiveId(req.params.id)
      if (serverId === null) return res.status(400).json({ error: 'ID serveur invalide' })
      const userId = req.user.userId
      const role = await getServerMemberRole(serverId, userId)
      if (!role) return res.status(403).json({ error: 'Accès refusé' })
      const counts = await getVoiceOccupancyForServerVoiceChannels(serverId)
      res.json({ counts })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.post('/api/servers/:id/channels', authMiddleware, async (req, res) => {
    try {
      const serverId = parsePositiveId(req.params.id)
      if (serverId === null) return res.status(400).json({ error: 'ID serveur invalide' })
      const userId = req.user.userId
      const role = await getServerMemberRole(serverId, userId)
      if (role !== 'owner' && role !== 'admin') return res.status(403).json({ error: 'Droits insuffisants' })
      const { name, type, user_limit: bodyLimit } = req.body
      if (!name || !String(name).trim()) return res.status(400).json({ error: 'Nom requis' })
      const channelType = type === 'voice' ? 'voice' : 'text'
      const userLimit = channelType === 'voice' && bodyLimit != null ? Math.max(0, parseInt(bodyLimit, 10) || 0) : null
      try {
        const [ins] = await pool.execute('INSERT INTO channel (server_id, name, type, user_limit) VALUES (?, ?, ?, ?)', [serverId, String(name).trim(), channelType, userLimit === 0 ? null : userLimit])
        const [rows] = await pool.execute('SELECT id, server_id, name, type, user_limit, created_at FROM channel WHERE id = ?', [ins.insertId])
        res.status(201).json({ ...rows[0], user_limit: rows[0].user_limit ?? null })
      } catch (e) {
        if (e.code === 'ER_BAD_FIELD_ERROR' && e.message && e.message.includes('user_limit')) {
          await ensureChannelUserLimitColumnOnce()
          const [ins] = await pool.execute('INSERT INTO channel (server_id, name, type, user_limit) VALUES (?, ?, ?, ?)', [serverId, String(name).trim(), channelType, userLimit === 0 ? null : userLimit])
          const [rows] = await pool.execute('SELECT id, server_id, name, type, user_limit, created_at FROM channel WHERE id = ?', [ins.insertId])
          res.status(201).json({ ...rows[0], user_limit: rows[0].user_limit ?? null })
        } else throw e
      }
    } catch (e) {
      if (e.code === 'ER_NO_SUCH_TABLE') return res.status(500).json({ error: 'Table channel manquante.' })
      if (e.code === 'ER_BAD_FIELD_ERROR') return res.status(500).json({ error: 'Schéma channel incorrect.' })
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.put('/api/channels/:id', authMiddleware, async (req, res) => {
    try {
      const channelId = parsePositiveId(req.params.id)
      if (channelId === null) return res.status(400).json({ error: 'ID salon invalide' })
      const [chRows] = await pool.execute('SELECT server_id, name, type FROM channel WHERE id = ?', [channelId])
      if (!chRows[0]) return res.status(404).json({ error: 'Salon introuvable' })
      const role = await getServerMemberRole(chRows[0].server_id, req.user.userId)
      if (role !== 'owner' && role !== 'admin') return res.status(403).json({ error: 'Droits insuffisants' })
      const { name, user_limit: bodyLimit } = req.body
      if (name !== undefined) await pool.execute('UPDATE channel SET name = ? WHERE id = ?', [String(name).trim(), channelId])
      if (chRows[0].type === 'voice' && bodyLimit !== undefined) {
        const userLimit = bodyLimit === null || bodyLimit === '' ? null : Math.max(0, parseInt(bodyLimit, 10) || 0)
        await pool.execute('UPDATE channel SET user_limit = ? WHERE id = ?', [userLimit === 0 ? null : userLimit, channelId])
      }
      const [rows] = await pool.execute('SELECT id, server_id, name, type, user_limit, created_at FROM channel WHERE id = ?', [channelId])
      res.json({ ...rows[0], user_limit: rows[0].user_limit ?? null })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.delete('/api/channels/:id', authMiddleware, async (req, res) => {
    try {
      const channelId = parsePositiveId(req.params.id)
      if (channelId === null) return res.status(400).json({ error: 'ID salon invalide' })
      const [chRows] = await pool.execute('SELECT server_id FROM channel WHERE id = ?', [channelId])
      if (!chRows[0]) return res.status(404).json({ error: 'Salon introuvable' })
      const role = await getServerMemberRole(chRows[0].server_id, req.user.userId)
      if (role !== 'owner' && role !== 'admin') return res.status(403).json({ error: 'Droits insuffisants' })
      await pool.execute('DELETE FROM channel WHERE id = ?', [channelId])
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })
}
