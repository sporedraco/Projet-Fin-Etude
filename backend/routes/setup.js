import bcrypt from 'bcrypt'
import { pool } from '../config.js'
import { validatePassword } from '../middleware/auth.js'

export function mountSetup(app) {
  app.post('/api/setup/create-admin', async (req, res) => {
    try {
      const email = (req.body?.email || process.env.ADMIN_EMAIL || 'admin@socialapp.local').trim().toLowerCase()
      const password = String(req.body?.password || process.env.ADMIN_PASSWORD || 'admin123')
      const pwdCheck = validatePassword(password)
      if (!pwdCheck.ok) return res.status(400).json({ error: pwdCheck.error })
      const [existing] = await pool.execute('SELECT id FROM user WHERE email = ?', [email])
      if (existing.length > 0) {
        await pool.execute('UPDATE user SET role = ? WHERE id = ?', ['admin', existing[0].id])
        return res.json({ ok: true, message: 'Compte existant promu admin.', email })
      }
      const hash = await bcrypt.hash(password, 10)
      await pool.execute(
        'INSERT INTO user (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
        ['admin', email, hash, 'admin']
      )
      res.status(201).json({ ok: true, message: 'Compte admin créé.', email })
    } catch (e) {
      if (e.code === 'ER_BAD_FIELD_ERROR') {
        return res.status(500).json({
          error: 'Colonne role manquante. Exécutez la migration BDD puis redémarrez le backend.',
        })
      }
      console.error(e)
      res.status(500).json({ error: 'Erreur serveur' })
    }
  })
}
