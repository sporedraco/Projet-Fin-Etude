import { pool } from '../config.js'
import { authMiddleware, parsePositiveId } from '../middleware/auth.js'

async function getServerMemberRole(serverId, userId) {
  const [rows] = await pool.execute('SELECT role FROM server_user WHERE server_id = ? AND user_id = ?', [serverId, userId])
  return rows[0]?.role ?? null
}

export function mountMessages(app) {
  app.get('/api/channels/:id/messages', authMiddleware, async (req, res) => {
    try {
      const channelId = parsePositiveId(req.params.id)
      if (channelId === null) return res.status(400).json({ error: 'ID salon invalide' })
      const [chRows] = await pool.execute('SELECT server_id, type FROM channel WHERE id = ?', [channelId])
      if (!chRows[0]) return res.status(404).json({ error: 'Salon introuvable' })
      const role = await getServerMemberRole(chRows[0].server_id, req.user.userId)
      if (!role) return res.status(403).json({ error: 'Accès refusé' })
      const [rows] = await pool.execute(
        `SELECT m.id, m.channel_id, m.user_id, m.content, m.image_url, m.created_at, u.username
         FROM message m
         JOIN user u ON m.user_id = u.id
         WHERE m.channel_id = ?
         ORDER BY m.created_at ASC`,
        [channelId]
      )
      res.json(rows.map((r) => ({ id: r.id, channel_id: r.channel_id, user_id: r.user_id, content: r.content, image_url: r.image_url, created_at: r.created_at, user: { id: r.user_id, username: r.username } })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.post('/api/channels/:id/messages', authMiddleware, async (req, res) => {
    try {
      const channelId = parsePositiveId(req.params.id)
      if (channelId === null) return res.status(400).json({ error: 'ID salon invalide' })
      const [chRows] = await pool.execute('SELECT server_id, type FROM channel WHERE id = ?', [channelId])
      if (!chRows[0]) return res.status(404).json({ error: 'Salon introuvable' })
      if (chRows[0].type !== 'text') return res.status(400).json({ error: 'Envoi possible uniquement dans un salon textuel' })
      const role = await getServerMemberRole(chRows[0].server_id, req.user.userId)
      if (!role) return res.status(403).json({ error: 'Accès refusé' })
      const { content } = req.body
      const rawContent = String(content ?? '').trim()
      if (!rawContent) return res.status(400).json({ error: 'Contenu requis' })
      if (rawContent.length > 10000) return res.status(400).json({ error: 'Message trop long (max. 10 000 caractères)' })
      const [ins] = await pool.execute('INSERT INTO message (channel_id, user_id, content) VALUES (?, ?, ?)', [channelId, req.user.userId, rawContent])
      const [rows] = await pool.execute(
        `SELECT m.id, m.channel_id, m.user_id, m.content, m.created_at, u.username
         FROM message m JOIN user u ON m.user_id = u.id WHERE m.id = ?`,
        [ins.insertId]
      )
      const r = rows[0]
      res.status(201).json({ id: r.id, channel_id: r.channel_id, user_id: r.user_id, content: r.content, created_at: r.created_at, user: { id: r.user_id, username: r.username } })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })
}
