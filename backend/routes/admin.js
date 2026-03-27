import {
  pool,
  PORT,
  FRONTEND_URL,
  LOGIN_SECOND_FACTOR,
  JWT_EXPIRES,
  USE_EMAIL_2FA,
  SMTP_SERVICE,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_FROM,
  TWILIO_ACCOUNT_SID,
  TWILIO_FROM_NUMBER,
  UPLOAD_MAX_MB,
  UPLOAD_MAX_BYTES,
  MAX_FAILED_LOGIN_ATTEMPTS,
  ACCOUNT_LOCK_DURATION_MINUTES,
  LOGIN_CODE_MAX_ATTEMPTS,
  LOGIN_CODE_TTL_MINUTES,
  UNLOCK_ACCOUNT_TOKEN_TTL_HOURS,
  EMAIL_VERIFICATION_TTL_HOURS,
  DEV_EXPOSE_2FA_CODE,
  DEV_EXPOSE_EMAIL_VERIFICATION_URL,
} from '../config.js'
import { authMiddleware, adminMiddleware, parsePositiveId } from '../middleware/auth.js'
import { getHttpLogs, getHttpLogStats } from '../util/httpRequestLog.js'

function escapeIdent(tableName) {
  return String(tableName).replace(/`/g, '``')
}

async function countTable(tableName) {
  try {
    const [rows] = await pool.execute(`SELECT COUNT(*) AS c FROM \`${escapeIdent(tableName)}\``)
    return Number(rows[0]?.c ?? 0)
  } catch {
    return null
  }
}

/** Toutes les tables du schéma courant + nombre de lignes (tri par nom). */
async function allTableRowCounts() {
  const [tableRows] = await pool.execute('SHOW TABLES')
  if (!tableRows.length) return { rowCounts: {}, tablesOrdered: [] }
  const col = Object.keys(tableRows[0])[0]
  const names = tableRows.map((r) => r[col]).filter(Boolean).sort((a, b) => String(a).localeCompare(String(b)))
  const rowCounts = {}
  const tablesOrdered = []
  for (const name of names) {
    const c = await countTable(name)
    rowCounts[name] = c
    tablesOrdered.push({ table: name, rowCount: c })
  }
  return { rowCounts, tablesOrdered }
}

/** Variables d’environnement exposées (aucun secret / mot de passe / token). */
function safeProcessEnv() {
  const block = /SECRET|PASSWORD|_PASS$|AUTH_TOKEN|API_KEY|PRIVATE_KEY|CREDENTIAL|JWT_SECRET|DATABASE_URL|SMTP_PASS|DB_PASSWORD/i
  const out = {}
  for (const k of Object.keys(process.env).sort((a, b) => a.localeCompare(b))) {
    if (block.test(k)) continue
    out[k] = process.env[k] ?? ''
  }
  return out
}

export function mountAdmin(app) {
  app.get('/api/admin/users', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.execute(`
        SELECT u.id, u.username, u.email, u.avatar_url, u.bio, u.role, u.created_at,
               (SELECT COUNT(*) FROM post p WHERE p.user_id = u.id) AS posts_count,
               (SELECT COUNT(*) FROM message m WHERE m.user_id = u.id) AS messages_count
        FROM user u
        ORDER BY u.created_at DESC
      `)
      res.json(rows.map((r) => ({
        id: r.id,
        username: r.username,
        email: r.email,
        avatar_url: r.avatar_url || null,
        bio: r.bio || null,
        role: r.role || 'user',
        created_at: r.created_at,
        posts_count: Number(r.posts_count) || 0,
        messages_count: Number(r.messages_count) || 0,
      })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.delete('/api/admin/users/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const userId = parsePositiveId(req.params.id)
      if (userId === null) return res.status(400).json({ error: 'ID utilisateur invalide' })
      if (userId === req.user.userId) return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' })
      const [result] = await pool.execute('DELETE FROM user WHERE id = ?', [userId])
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Utilisateur introuvable' })
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.put('/api/admin/users/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const userId = parsePositiveId(req.params.id)
      if (userId === null) return res.status(400).json({ error: 'ID utilisateur invalide' })
      const { username, bio, role } = req.body || {}
      const updates = []
      const values = []
      if (username !== undefined && String(username).trim()) {
        updates.push('username = ?')
        values.push(String(username).trim())
      }
      if (bio !== undefined) {
        updates.push('bio = ?')
        values.push(String(bio ?? '').trim())
      }
      if (role !== undefined && (role === 'admin' || role === 'user')) {
        updates.push('role = ?')
        values.push(role)
      }
      if (updates.length === 0) return res.status(400).json({ error: 'Aucune modification' })
      values.push(userId)
      await pool.execute('UPDATE user SET ' + updates.join(', ') + ' WHERE id = ?', values)
      const [rows] = await pool.execute('SELECT id, username, email, avatar_url, bio, role, created_at FROM user WHERE id = ?', [userId])
      if (!rows[0]) return res.status(404).json({ error: 'Utilisateur introuvable' })
      const u = rows[0]
      res.json({ id: u.id, username: u.username, email: u.email, avatar_url: u.avatar_url || null, bio: u.bio || null, role: u.role || 'user', created_at: u.created_at })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.get('/api/admin/posts', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.execute(`
        SELECT p.id, p.user_id, p.image_url, p.caption, p.likes_count, p.comments_count, p.created_at, u.username AS author
        FROM post p JOIN user u ON p.user_id = u.id
        ORDER BY p.created_at DESC
        LIMIT 500
      `)
      res.json(rows.map((r) => ({
        id: r.id,
        user_id: r.user_id,
        author: r.author,
        image_url: r.image_url,
        caption: r.caption || '',
        likes_count: r.likes_count || 0,
        comments_count: r.comments_count || 0,
        created_at: r.created_at,
      })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.delete('/api/admin/posts/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const id = parsePositiveId(req.params.id)
      if (id === null) return res.status(400).json({ error: 'ID publication invalide' })
      const [result] = await pool.execute('DELETE FROM post WHERE id = ?', [id])
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Publication introuvable' })
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.get('/api/admin/messages', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.execute(`
        SELECT m.id, m.channel_id, m.user_id, m.content, m.image_url, m.created_at, u.username AS author,
               c.name AS channel_name, s.name AS server_name
        FROM message m
        JOIN user u ON m.user_id = u.id
        JOIN channel c ON m.channel_id = c.id
        JOIN server s ON c.server_id = s.id
        ORDER BY m.created_at DESC
        LIMIT 500
      `)
      res.json(rows.map((r) => ({
        id: r.id,
        channel_id: r.channel_id,
        user_id: r.user_id,
        author: r.author,
        content: r.content || '',
        image_url: r.image_url || null,
        created_at: r.created_at,
        channel_name: r.channel_name,
        server_name: r.server_name,
      })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.delete('/api/admin/messages/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const id = parsePositiveId(req.params.id)
      if (id === null) return res.status(400).json({ error: 'ID message invalide' })
      const [result] = await pool.execute('DELETE FROM message WHERE id = ?', [id])
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Message introuvable' })
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.get('/api/admin/comments', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const [rows] = await pool.execute(`
        SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.username AS author, p.caption AS post_caption
        FROM comment c
        JOIN user u ON c.user_id = u.id
        JOIN post p ON c.post_id = p.id
        ORDER BY c.created_at DESC
        LIMIT 500
      `)
      res.json(rows.map((r) => ({
        id: r.id,
        post_id: r.post_id,
        user_id: r.user_id,
        author: r.author,
        content: r.content || '',
        created_at: r.created_at,
        post_caption: r.post_caption || '',
      })))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  app.delete('/api/admin/comments/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const id = parsePositiveId(req.params.id)
      if (id === null) return res.status(400).json({ error: 'ID commentaire invalide' })
      const [commentRows] = await pool.execute('SELECT post_id FROM comment WHERE id = ?', [id])
      if (!commentRows[0]) return res.status(404).json({ error: 'Commentaire introuvable' })
      await pool.execute('DELETE FROM comment WHERE id = ?', [id])
      await pool.execute('UPDATE post SET comments_count = comments_count - 1 WHERE id = ?', [commentRows[0].post_id])
      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  /** Journal des requêtes HTTP récentes (mémoire serveur) */
  app.get('/api/admin/http-logs', authMiddleware, adminMiddleware, (req, res) => {
    try {
      const raw = parseInt(String(req.query.limit ?? '200'), 10)
      const limit = Number.isFinite(raw) ? Math.min(500, Math.max(1, raw)) : 200
      res.json({
        stats: getHttpLogStats(),
        entries: getHttpLogs(limit),
      })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })

  /** Diagnostic serveur (sans secrets) — réservé aux administrateurs */
  app.get('/api/admin/system-info', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const mem = process.memoryUsage()
      const { rowCounts, tablesOrdered } = await allTableRowCounts()
      let mysqlVersion = null
      try {
        const [v] = await pool.execute('SELECT VERSION() AS v')
        mysqlVersion = v[0]?.v ?? null
      } catch {
        /* ignore */
      }
      const dbHost = process.env.DB_HOST || 'localhost'
      const dbPort = parseInt(process.env.DB_PORT || '3306', 10)
      const dbUser = process.env.DB_USER || 'socialapp'
      const dbName = process.env.DB_NAME || 'socialapp'
      res.json({
        generatedAt: new Date().toISOString(),
        process: {
          node: process.version,
          platform: process.platform,
          arch: process.arch,
          pid: process.pid,
          cwd: process.cwd(),
          execPath: process.execPath,
          uptimeSeconds: Math.floor(process.uptime()),
          memoryMb: {
            heapUsed: Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100,
            heapTotal: Math.round((mem.heapTotal / 1024 / 1024) * 100) / 100,
            rss: Math.round((mem.rss / 1024 / 1024) * 100) / 100,
            external: mem.external != null ? Math.round((mem.external / 1024 / 1024) * 100) / 100 : undefined,
            arrayBuffers: mem.arrayBuffers != null ? Math.round((mem.arrayBuffers / 1024 / 1024) * 100) / 100 : undefined,
          },
        },
        env: safeProcessEnv(),
        app: {
          port: PORT,
          frontendUrl: FRONTEND_URL,
          jwtExpires: JWT_EXPIRES,
          loginSecondFactor: LOGIN_SECOND_FACTOR,
          useEmail2faLegacy: USE_EMAIL_2FA,
          maxFailedLoginAttempts: MAX_FAILED_LOGIN_ATTEMPTS,
          accountLockDurationMinutes: ACCOUNT_LOCK_DURATION_MINUTES,
          loginCodeMaxAttempts: LOGIN_CODE_MAX_ATTEMPTS,
          loginCodeTtlMinutes: LOGIN_CODE_TTL_MINUTES,
          unlockAccountTokenTtlHours: UNLOCK_ACCOUNT_TOKEN_TTL_HOURS,
          emailVerificationTtlHours: EMAIL_VERIFICATION_TTL_HOURS,
          devExpose2faCode: DEV_EXPOSE_2FA_CODE,
          devExposeEmailVerificationUrl: DEV_EXPOSE_EMAIL_VERIFICATION_URL,
          smtp: {
            configured: !!(SMTP_SERVICE || SMTP_HOST),
            service: SMTP_SERVICE || null,
            host: SMTP_HOST || null,
            port: SMTP_PORT,
            userConfigured: !!String(SMTP_USER).trim(),
            fromConfigured: !!String(SMTP_FROM).trim(),
          },
          twilio: {
            configured: !!(String(TWILIO_ACCOUNT_SID).trim() && String(TWILIO_FROM_NUMBER).trim()),
            accountSidLength: String(TWILIO_ACCOUNT_SID).trim().length,
            fromNumberSet: !!String(TWILIO_FROM_NUMBER).trim(),
          },
          uploadMaxMb: UPLOAD_MAX_MB,
          uploadMaxBytes: UPLOAD_MAX_BYTES,
        },
        database: {
          connection: {
            host: dbHost,
            port: dbPort,
            user: dbUser,
            database: dbName,
            passwordConfigured: !!(process.env.DB_PASSWORD && String(process.env.DB_PASSWORD).length > 0),
          },
          mysqlVersion,
          tableCount: tablesOrdered.length,
          tablesOrdered,
          rowCounts,
        },
      })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })
}
