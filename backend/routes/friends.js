import { pool } from '../config.js'
import { authMiddleware, parsePositiveId } from '../middleware/auth.js'

const FRIEND_TABLE_SQL = `
  CREATE TABLE friend (
    from_user_id INT NOT NULL,
    to_user_id INT NOT NULL,
    status ENUM('pending','accepted') NOT NULL DEFAULT 'pending',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (from_user_id, to_user_id),
    FOREIGN KEY (from_user_id) REFERENCES user(id) ON DELETE CASCADE,
    FOREIGN KEY (to_user_id) REFERENCES user(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`

const DIRECT_MESSAGE_TABLE_SQL = `
  CREATE TABLE direct_message (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES user(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES user(id) ON DELETE CASCADE,
    INDEX idx_dm_pair_created (sender_id, receiver_id, created_at),
    INDEX idx_dm_receiver_created (receiver_id, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`

export async function ensureFriendTable() {
  try {
    const [tables] = await pool.execute("SHOW TABLES LIKE 'friend'")
    if (tables.length === 0) {
      await pool.execute(FRIEND_TABLE_SQL)
      console.log('Table friend créée (migration auto).')
      return
    }
    const [cols] = await pool.execute("SHOW COLUMNS FROM friend")
    const colNames = cols.map((c) => (c.Field || c.field || '').toLowerCase())
    if (!colNames.includes('from_user_id') || !colNames.includes('to_user_id')) {
      await pool.execute('DROP TABLE IF EXISTS friend')
      await pool.execute(FRIEND_TABLE_SQL)
      console.log('Table friend recréée (structure corrigée).')
    }
  } catch (e) {
    console.error('Migration table friend:', e.message)
  }
}

export async function ensureDirectMessageTable() {
  try {
    const [tables] = await pool.execute("SHOW TABLES LIKE 'direct_message'")
    if (tables.length === 0) {
      await pool.execute(DIRECT_MESSAGE_TABLE_SQL)
      console.log('Table direct_message créée (migration auto).')
    }
  } catch (e) {
    console.error('Migration table direct_message:', e.message)
  }
}

/** Évite BigInt / types exotiques dans JSON (sinon res.json peut planter → 500). */
function safeInt(v) {
  if (v == null) return 0
  if (typeof v === 'bigint') return Number(v)
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

async function areAcceptedFriends(userA, userB) {
  const a = Number(userA)
  const b = Number(userB)
  if (!Number.isFinite(a) || !Number.isFinite(b) || a < 1 || b < 1) return false
  const [rows] = await pool.execute(
    `SELECT 1
     FROM friend
     WHERE status = 'accepted'
       AND ((from_user_id = ? AND to_user_id = ?) OR (from_user_id = ? AND to_user_id = ?))
     LIMIT 1`,
    [a, b, b, a],
  )
  return rows.length > 0
}

export function mountFriends(app) {
  app.get('/api/friends', authMiddleware, async (req, res) => {
    try {
      const userId = req.user.userId
      const [rows] = await pool.execute(`
        SELECT u.id, u.username, u.avatar_url
        FROM friend f
        JOIN user u ON (u.id = f.from_user_id OR u.id = f.to_user_id) AND u.id != ?
        WHERE (f.from_user_id = ? OR f.to_user_id = ?) AND f.status = 'accepted'
        ORDER BY u.username
      `, [userId, userId, userId])
      res.json(rows.map((r) => ({ id: r.id, username: r.username, avatar_url: r.avatar_url || null })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.get('/api/friends/pending', authMiddleware, async (req, res) => {
    try {
      const userId = req.user.userId
      const [rows] = await pool.execute(`
        SELECT u.id, u.username, u.avatar_url, f.created_at
        FROM friend f
        JOIN user u ON u.id = f.from_user_id
        WHERE f.to_user_id = ? AND f.status = 'pending'
        ORDER BY f.created_at DESC
      `, [userId])
      res.json(rows.map((r) => ({ id: r.id, username: r.username, avatar_url: r.avatar_url || null, created_at: r.created_at })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.post('/api/friends/request', authMiddleware, async (req, res) => {
    try {
      const fromId = req.user.userId
      const username = (req.body?.username ?? '').toString().trim()
      if (!username) return res.status(400).json({ error: 'Nom d\'utilisateur requis' })
      if (fromId === undefined) return res.status(400).json({ error: 'Utilisateur invalide' })
      const [users] = await pool.execute('SELECT id FROM user WHERE username = ?', [username])
      if (!users.length) return res.status(404).json({ error: 'Utilisateur introuvable' })
      const toId = users[0].id
      if (toId === fromId) return res.status(400).json({ error: 'Vous ne pouvez pas vous ajouter vous-même' })
      const [existing] = await pool.execute('SELECT status FROM friend WHERE from_user_id = ? AND to_user_id = ?', [fromId, toId])
      if (existing.length) return res.status(400).json({ error: 'Demande déjà envoyée' })
      const [reverse] = await pool.execute('SELECT status FROM friend WHERE from_user_id = ? AND to_user_id = ?', [toId, fromId])
      if (reverse.length) return res.status(400).json({ error: reverse[0].status === 'pending' ? 'Cet utilisateur vous a déjà envoyé une demande' : 'Vous êtes déjà amis' })
      await pool.execute('INSERT INTO friend (from_user_id, to_user_id, status) VALUES (?, ?, ?)', [fromId, toId, 'pending'])
      res.status(201).json({ ok: true, message: 'Demande envoyée' })
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Demande déjà envoyée' })
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.post('/api/friends/accept', authMiddleware, async (req, res) => {
    try {
      const userId = req.user.userId
      const fromUserId = parsePositiveId(req.body?.userId)
      if (fromUserId === null) return res.status(400).json({ error: 'ID utilisateur invalide' })
      const [rows] = await pool.execute('UPDATE friend SET status = ? WHERE from_user_id = ? AND to_user_id = ? AND status = ?', ['accepted', fromUserId, userId, 'pending'])
      if (rows.affectedRows === 0) return res.status(404).json({ error: 'Demande introuvable' })
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.delete('/api/friends/:id', authMiddleware, async (req, res) => {
    try {
      const userId = req.user.userId
      const friendId = parsePositiveId(req.params.id)
      if (friendId === null) return res.status(400).json({ error: 'ID invalide' })
      await pool.execute(
        'DELETE FROM friend WHERE (from_user_id = ? AND to_user_id = ?) OR (from_user_id = ? AND to_user_id = ?)',
        [userId, friendId, friendId, userId]
      )
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.get('/api/friends/:id/messages', authMiddleware, async (req, res) => {
    try {
      const rawUid = req.user?.userId
      const userId = Number(rawUid)
      if (!Number.isFinite(userId) || userId < 1) {
        return res.status(401).json({ error: 'Session invalide' })
      }
      const friendId = parsePositiveId(req.params.id)
      if (friendId === null) return res.status(400).json({ error: 'ID invalide' })
      if (!(await areAcceptedFriends(userId, friendId))) {
        return res.status(403).json({ error: 'Vous devez être amis pour voir ces messages' })
      }
      const limitRaw = parsePositiveId(req.query?.limit)
      const safeLimit = Math.min(Math.max(limitRaw ?? 100, 1), 300)
      // `user` est un mot réservé MySQL — guillemets ; `query()` évite ER_WRONG_ARGUMENTS sur certains serveurs avec `execute` + LIMIT
      const sql = `
        SELECT dm.id, dm.sender_id, dm.receiver_id, dm.content, dm.created_at, su.username AS sender_username
        FROM direct_message dm
        INNER JOIN \`user\` su ON su.id = dm.sender_id
        WHERE (dm.sender_id = ? AND dm.receiver_id = ?) OR (dm.sender_id = ? AND dm.receiver_id = ?)
        ORDER BY dm.created_at DESC, dm.id DESC
        LIMIT ${safeLimit}`
      const [rows] = await pool.query(sql, [userId, friendId, friendId, userId])
      const ordered = [...rows].reverse()
      const uid = userId
      const payload = ordered.map((r) => {
        const sid = safeInt(r.sender_id)
        const ca = r.created_at
        return {
          id: safeInt(r.id),
          sender_id: sid,
          receiver_id: safeInt(r.receiver_id),
          content: r.content == null ? '' : String(r.content),
          created_at: ca instanceof Date ? ca.toISOString() : String(ca ?? ''),
          sender_username: r.sender_username == null ? '' : String(r.sender_username),
          is_from_me: sid === uid,
        }
      })
      res.json(payload)
    } catch (e) {
      console.error(e)
      const code = e && typeof e === 'object' && 'code' in e ? e.code : ''
      const hint =
        code === 'ER_NO_SUCH_TABLE' && String(e.sqlMessage || '').includes('direct_message')
          ? ' Exécutez le backend pour créer la table direct_message (migration).'
          : ''
      res.status(500).json({ error: `Erreur serveur${hint}` })
    }
  })

  app.post('/api/friends/:id/messages', authMiddleware, async (req, res) => {
    try {
      const senderId = Number(req.user?.userId)
      if (!Number.isFinite(senderId) || senderId < 1) {
        return res.status(401).json({ error: 'Session invalide' })
      }
      const receiverId = parsePositiveId(req.params.id)
      if (receiverId === null) return res.status(400).json({ error: 'ID invalide' })
      if (!(await areAcceptedFriends(senderId, receiverId))) {
        return res.status(403).json({ error: 'Vous devez être amis pour envoyer un message' })
      }
      const content = String(req.body?.content ?? '').trim()
      if (!content) return res.status(400).json({ error: 'Message vide' })
      if (content.length > 4000) return res.status(400).json({ error: 'Message trop long (4000 max)' })
      const [ins] = await pool.execute(
        'INSERT INTO direct_message (sender_id, receiver_id, content) VALUES (?, ?, ?)',
        [senderId, receiverId, content],
      )
      const lastId = typeof ins.insertId === 'bigint' ? Number(ins.insertId) : ins.insertId
      const [rows] = await pool.execute(
        `SELECT dm.id, dm.sender_id, dm.receiver_id, dm.content, dm.created_at, su.username AS sender_username
         FROM direct_message dm
         INNER JOIN \`user\` su ON su.id = dm.sender_id
         WHERE dm.id = ?`,
        [lastId],
      )
      const row = rows[0]
      const ca = row.created_at
      res.status(201).json({
        id: safeInt(row.id),
        sender_id: safeInt(row.sender_id),
        receiver_id: safeInt(row.receiver_id),
        content: row.content == null ? '' : String(row.content),
        created_at: ca instanceof Date ? ca.toISOString() : String(ca ?? ''),
        sender_username: row.sender_username == null ? '' : String(row.sender_username),
        is_from_me: safeInt(row.sender_id) === senderId,
      })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.patch('/api/friends/:friendId/messages/:messageId', authMiddleware, async (req, res) => {
    try {
      const userId = Number(req.user?.userId)
      if (!Number.isFinite(userId) || userId < 1) return res.status(401).json({ error: 'Session invalide' })
      const friendId = parsePositiveId(req.params.friendId)
      const messageId = parsePositiveId(req.params.messageId)
      if (friendId === null || messageId === null) return res.status(400).json({ error: 'ID invalide' })
      if (!(await areAcceptedFriends(userId, friendId))) return res.status(403).json({ error: 'Accès refusé' })
      const content = String(req.body?.content ?? '').trim()
      if (!content) return res.status(400).json({ error: 'Message vide' })
      if (content.length > 4000) return res.status(400).json({ error: 'Message trop long (4000 max)' })
      const [rows] = await pool.execute(
        'SELECT id, sender_id, receiver_id FROM direct_message WHERE id = ?',
        [messageId],
      )
      if (!rows[0]) return res.status(404).json({ error: 'Message introuvable' })
      const dm = rows[0]
      const s = safeInt(dm.sender_id)
      const r = safeInt(dm.receiver_id)
      const pairOk = (s === userId && r === friendId) || (r === userId && s === friendId)
      if (!pairOk) return res.status(403).json({ error: 'Accès refusé' })
      if (s !== userId) return res.status(403).json({ error: 'Vous ne pouvez modifier que vos propres messages' })
      await pool.execute('UPDATE direct_message SET content = ? WHERE id = ?', [content, messageId])
      const [updated] = await pool.execute(
        `SELECT dm.id, dm.sender_id, dm.receiver_id, dm.content, dm.created_at, su.username AS sender_username
         FROM direct_message dm
         INNER JOIN \`user\` su ON su.id = dm.sender_id
         WHERE dm.id = ?`,
        [messageId],
      )
      const row = updated[0]
      const ca = row.created_at
      res.json({
        id: safeInt(row.id),
        sender_id: safeInt(row.sender_id),
        receiver_id: safeInt(row.receiver_id),
        content: row.content == null ? '' : String(row.content),
        created_at: ca instanceof Date ? ca.toISOString() : String(ca ?? ''),
        sender_username: row.sender_username == null ? '' : String(row.sender_username),
        is_from_me: safeInt(row.sender_id) === userId,
      })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.delete('/api/friends/:friendId/messages/:messageId', authMiddleware, async (req, res) => {
    try {
      const userId = Number(req.user?.userId)
      if (!Number.isFinite(userId) || userId < 1) return res.status(401).json({ error: 'Session invalide' })
      const friendId = parsePositiveId(req.params.friendId)
      const messageId = parsePositiveId(req.params.messageId)
      if (friendId === null || messageId === null) return res.status(400).json({ error: 'ID invalide' })
      if (!(await areAcceptedFriends(userId, friendId))) return res.status(403).json({ error: 'Accès refusé' })
      const [rows] = await pool.execute(
        'SELECT id, sender_id, receiver_id FROM direct_message WHERE id = ?',
        [messageId],
      )
      if (!rows[0]) return res.status(404).json({ error: 'Message introuvable' })
      const dm = rows[0]
      const s = safeInt(dm.sender_id)
      const r = safeInt(dm.receiver_id)
      const pairOk = (s === userId && r === friendId) || (r === userId && s === friendId)
      if (!pairOk) return res.status(403).json({ error: 'Accès refusé' })
      if (s !== userId) return res.status(403).json({ error: 'Vous ne pouvez supprimer que vos propres messages' })
      await pool.execute('DELETE FROM direct_message WHERE id = ?', [messageId])
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })
}
