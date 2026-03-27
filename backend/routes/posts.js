import { pool } from '../config.js'
import { authMiddleware, optionalAuth, parsePositiveId } from '../middleware/auth.js'
import { formatTimestamp } from '../util/format.js'

function handleDbError(e, res) {
  if (e.code === 'ECONNREFUSED') {
    if (!handleDbError._logged) {
      handleDbError._logged = true
      console.error('MySQL non démarré ou inaccessible. Démarrez MySQL (ex: XAMPP, WAMP, ou service mysql).')
    }
    return res.status(503).json({ error: 'Base de données indisponible' })
  }
  console.error(e)
  return res.status(500).json({ error: 'Erreur serveur' })
}

export function mountPosts(app) {
  app.get('/api/posts', async (req, res) => {
    try {
      const userId = await optionalAuth(req)
      const [rows] = await pool.execute(
        'SELECT p.id, p.user_id, p.image_url AS image, p.caption, p.likes_count AS likes, p.comments_count AS comments, p.created_at, u.username AS author, u.avatar_url AS authorAvatar FROM post p JOIN user u ON p.user_id = u.id ORDER BY p.created_at DESC'
      )
      let likedSet = new Set()
      let savedSet = new Set()
      if (userId) {
        const [likedRows] = await pool.execute('SELECT post_id FROM post_like WHERE user_id = ?', [userId])
        likedSet = new Set(likedRows.map((r) => r.post_id))
        const [savedRows] = await pool.execute('SELECT post_id FROM post_save WHERE user_id = ?', [userId])
        savedSet = new Set(savedRows.map((r) => r.post_id))
      }
      const posts = rows.map((r) => ({
        id: String(r.id),
        user_id: r.user_id,
        image: r.image != null ? r.image : '',
        caption: r.caption || '',
        likes: r.likes || 0,
        comments: r.comments || 0,
        timestamp: formatTimestamp(r.created_at),
        author: r.author,
        authorAvatar: r.authorAvatar || '',
        liked: likedSet.has(r.id),
        saved: savedSet.has(r.id),
      }))
      res.json(posts)
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.post('/api/posts', authMiddleware, async (req, res) => {
    try {
      const { image_url, caption } = req.body
      const userId = req.user.userId
      const cap = typeof caption === 'string' ? caption.trim() : ''
      const img = image_url != null && String(image_url).trim() !== '' ? String(image_url).trim() : null
      if (!img && !cap) {
        return res.status(400).json({ error: 'Ajoutez un texte ou une image' })
      }
      const [rows] = await pool.execute(
        'INSERT INTO post (user_id, image_url, caption, likes_count, comments_count) VALUES (?, ?, ?, 0, 0)',
        [userId, img, cap || null]
      )
      const [postRows] = await pool.execute(
        'SELECT p.id, p.user_id, p.image_url AS image, p.caption, p.likes_count AS likes, p.comments_count AS comments, p.created_at, u.username AS author, u.avatar_url AS authorAvatar FROM post p JOIN user u ON p.user_id = u.id WHERE p.id = ?',
        [rows.insertId]
      )
      const r = postRows[0]
      res.status(201).json({
        id: String(r.id),
        user_id: r.user_id,
        image: r.image != null ? r.image : '',
        caption: r.caption || '',
        likes: 0,
        comments: 0,
        timestamp: "À l'instant",
        author: r.author,
        authorAvatar: r.authorAvatar || '',
        liked: false,
        saved: false,
      })
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.put('/api/posts/:id', authMiddleware, async (req, res) => {
    try {
      const id = parsePositiveId(req.params.id)
      if (id === null) return res.status(400).json({ error: 'ID publication invalide' })
      const { caption } = req.body
      const [rows] = await pool.execute('UPDATE post SET caption = ? WHERE id = ? AND user_id = ?', [caption ?? null, id, req.user.userId])
      if (rows.affectedRows === 0) return res.status(404).json({ error: 'Publication introuvable' })
      res.json({ ok: true })
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.delete('/api/posts/:id', authMiddleware, async (req, res) => {
    try {
      const id = parsePositiveId(req.params.id)
      if (id === null) return res.status(400).json({ error: 'ID publication invalide' })
      const [rows] = await pool.execute('DELETE FROM post WHERE id = ? AND user_id = ?', [id, req.user.userId])
      if (rows.affectedRows === 0) return res.status(404).json({ error: 'Publication introuvable' })
      res.json({ ok: true })
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.post('/api/posts/:id/like', authMiddleware, async (req, res) => {
    try {
      const postId = parsePositiveId(req.params.id)
      if (postId === null) return res.status(400).json({ error: 'ID publication invalide' })
      const userId = req.user.userId
      const [insertResult] = await pool.execute('INSERT IGNORE INTO post_like (user_id, post_id) VALUES (?, ?)', [userId, postId])
      if (insertResult.affectedRows === 1) await pool.execute('UPDATE post SET likes_count = likes_count + 1 WHERE id = ?', [postId])
      const [[r]] = await pool.execute('SELECT likes_count FROM post WHERE id = ?', [postId])
      res.json({ ok: true, likes: r?.likes_count ?? 0 })
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.delete('/api/posts/:id/like', authMiddleware, async (req, res) => {
    try {
      const postId = parsePositiveId(req.params.id)
      if (postId === null) return res.status(400).json({ error: 'ID publication invalide' })
      const userId = req.user.userId
      const [delResult] = await pool.execute('DELETE FROM post_like WHERE user_id = ? AND post_id = ?', [userId, postId])
      if (delResult.affectedRows === 1) await pool.execute('UPDATE post SET likes_count = GREATEST(0, likes_count - 1) WHERE id = ?', [postId])
      const [[r]] = await pool.execute('SELECT likes_count FROM post WHERE id = ?', [postId])
      res.json({ ok: true, likes: r?.likes_count ?? 0 })
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.post('/api/posts/:id/save', authMiddleware, async (req, res) => {
    try {
      const postId = parsePositiveId(req.params.id)
      if (postId === null) return res.status(400).json({ error: 'ID publication invalide' })
      const userId = req.user.userId
      await pool.execute('INSERT IGNORE INTO post_save (user_id, post_id) VALUES (?, ?)', [userId, postId])
      res.json({ ok: true, saved: true })
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.delete('/api/posts/:id/save', authMiddleware, async (req, res) => {
    try {
      const postId = parsePositiveId(req.params.id)
      if (postId === null) return res.status(400).json({ error: 'ID publication invalide' })
      const userId = req.user.userId
      await pool.execute('DELETE FROM post_save WHERE user_id = ? AND post_id = ?', [userId, postId])
      res.json({ ok: true, saved: false })
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.get('/api/posts/:id/comments', authMiddleware, async (req, res) => {
    try {
      const postId = parsePositiveId(req.params.id)
      if (postId === null) return res.status(400).json({ error: 'ID publication invalide' })
      const [rows] = await pool.execute(
        'SELECT c.id, c.content, c.created_at, u.id AS user_id, u.username FROM comment c JOIN user u ON c.user_id = u.id WHERE c.post_id = ? ORDER BY c.created_at ASC',
        [postId]
      )
      res.json(rows.map((r) => ({ id: r.id, content: r.content, created_at: r.created_at, user: { id: r.user_id, username: r.username } })))
    } catch (e) {
      return handleDbError(e, res)
    }
  })

  app.post('/api/posts/:id/comments', authMiddleware, async (req, res) => {
    try {
      const postId = parsePositiveId(req.params.id)
      if (postId === null) return res.status(400).json({ error: 'ID publication invalide' })
      const { content } = req.body
      const userId = req.user.userId
      const rawContent = String(content ?? '').trim()
      if (!rawContent) return res.status(400).json({ error: 'Contenu requis' })
      if (rawContent.length > 5000) return res.status(400).json({ error: 'Commentaire trop long (max. 5 000 caracteres)' })
      const [ins] = await pool.execute('INSERT INTO comment (post_id, user_id, content) VALUES (?, ?, ?)', [postId, userId, rawContent])
      await pool.execute('UPDATE post SET comments_count = comments_count + 1 WHERE id = ?', [postId])
      const [rows] = await pool.execute('SELECT c.id, c.content, c.created_at, u.id AS user_id, u.username FROM comment c JOIN user u ON c.user_id = u.id WHERE c.id = ?', [ins.insertId])
      const r = rows[0]
      res.status(201).json({ id: r.id, content: r.content, created_at: r.created_at, user: { id: r.user_id, username: r.username } })
    } catch (e) {
      return handleDbError(e, res)
    }
  })
}
