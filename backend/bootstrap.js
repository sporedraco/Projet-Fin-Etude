import { pool } from './config.js'
import { ensureFriendTable, ensureDirectMessageTable } from './routes/friends.js'

/** Date d’inscription (profil : « Membre depuis … »). */
async function ensureUserCreatedAtColumn() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'created_at'")
    if (cols.length === 0) {
      await pool.execute(
        'ALTER TABLE `user` ADD COLUMN created_at DATETIME NULL DEFAULT NULL',
      )
      await pool.execute('UPDATE `user` SET created_at = NOW() WHERE created_at IS NULL')
      console.log('Migration: colonne user.created_at ajoutée')
    }
  } catch (e) {
    console.warn('Migration user.created_at:', e.message)
  }
}

/** Plusieurs médias par publication : colonne JSON `media` (images + vidéos). */
async function ensurePostMediaColumn() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM post LIKE 'media'")
    if (cols.length === 0) {
      await pool.execute('ALTER TABLE post ADD COLUMN media TEXT NULL DEFAULT NULL AFTER image_url')
      console.log('Migration: colonne post.media ajoutée (plusieurs images/vidéos par publication)')
    }
  } catch (e) {
    console.warn('Migration post.media:', e.message)
  }
}

/** Publications sans photo : image_url peut être NULL */
async function ensurePostImageUrlNullable() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM post WHERE Field = 'image_url'")
    if (cols.length && cols[0].Null === 'NO') {
      await pool.execute('ALTER TABLE post MODIFY COLUMN image_url VARCHAR(500) NULL')
      console.log('Migration: post.image_url accepte NULL (publications sans photo)')
    }
  } catch (e) {
    console.warn('Migration post.image_url:', e.message)
  }
}

export async function runMigrations() {
  await ensureUserCreatedAtColumn()
  await ensurePostImageUrlNullable()
  await ensurePostMediaColumn()
  await ensureServerIconUrlColumn()
  await ensureUserAvatarUrlColumn()
  await ensureUserRoleColumn()
  await ensureUserPhoneColumn()
  await ensureUserBackgroundPreferenceColumn()
  await ensureUserTwoFactorEnabledColumn()
  await ensureUserLoginLockColumns()
  await ensureEmailVerificationColumns()
  await ensureChannelTable()
  await ensureChannelUserLimitColumn()
  await ensureFriendTable()
  await ensureDirectMessageTable()
}

async function ensureServerIconUrlColumn() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM server LIKE 'icon_url'")
    if (cols.length === 0) await pool.execute('ALTER TABLE server ADD COLUMN icon_url VARCHAR(500) DEFAULT NULL')
  } catch (e) { console.warn('Migration icon_url:', e.message) }
}

async function ensureUserAvatarUrlColumn() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'avatar_url'")
    if (cols.length === 0) await pool.execute('ALTER TABLE `user` ADD COLUMN avatar_url VARCHAR(500) DEFAULT NULL')
  } catch (e) { console.error('Migration avatar_url:', e.message) }
}

async function ensureUserRoleColumn() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'role'")
    if (cols.length === 0) await pool.execute("ALTER TABLE `user` ADD COLUMN role VARCHAR(10) NOT NULL DEFAULT 'user'")
  } catch (e) { console.error('Migration user.role:', e.message) }
}

export async function ensureUserPhoneColumn() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'phone'")
    if (cols.length === 0) {
      await pool.execute('ALTER TABLE `user` ADD COLUMN phone VARCHAR(32) NULL DEFAULT NULL UNIQUE')
      console.log('Migration: colonne user.phone ajoutée (connexion par SMS)')
    }
  } catch (e) {
    console.warn('Migration user.phone:', e.message)
  }
}

export async function ensureUserBackgroundPreferenceColumn() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'background_preference'")
    if (cols.length === 0) {
      await pool.execute('ALTER TABLE `user` ADD COLUMN background_preference VARCHAR(500) DEFAULT NULL')
      console.log('Migration: colonne user.background_preference ajoutée')
    }
  } catch (e) { console.warn('Migration background_preference:', e.message) }
}

/** Préférence utilisateur : code e-mail/SMS après mot de passe uniquement si activé (défaut : désactivé = connexion classique). */
export async function ensureUserTwoFactorEnabledColumn() {
  try {
    const [cols] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'two_factor_enabled'")
    if (cols.length === 0) {
      await pool.execute(
        'ALTER TABLE `user` ADD COLUMN two_factor_enabled TINYINT(1) NOT NULL DEFAULT 0',
      )
      console.log('Migration: colonne user.two_factor_enabled ajoutée (défaut : confirmation désactivée)')
    } else {
      await pool.execute(
        'ALTER TABLE `user` MODIFY COLUMN two_factor_enabled TINYINT(1) NOT NULL DEFAULT 0',
      )
    }
  } catch (e) {
    console.warn('Migration user.two_factor_enabled:', e.message)
  }
}

/** Compteur d’échecs de connexion + verrouillage temporaire du compte */
export async function ensureUserLoginLockColumns() {
  try {
    const [c1] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'failed_login_attempts'")
    if (c1.length === 0) {
      await pool.execute(
        'ALTER TABLE `user` ADD COLUMN failed_login_attempts INT NOT NULL DEFAULT 0',
      )
      console.log('Migration: colonne user.failed_login_attempts ajoutée')
    }
    const [c2] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'locked_until'")
    if (c2.length === 0) {
      await pool.execute('ALTER TABLE `user` ADD COLUMN locked_until DATETIME NULL DEFAULT NULL')
      console.log('Migration: colonne user.locked_until ajoutée (verrouillage après échecs de connexion)')
    }
    const [c3] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'unlock_token'")
    if (c3.length === 0) {
      await pool.execute('ALTER TABLE `user` ADD COLUMN unlock_token VARCHAR(64) NULL DEFAULT NULL')
      console.log('Migration: colonne user.unlock_token ajoutée (lien e-mail de réactivation)')
    }
    const [c4] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'unlock_token_expires'")
    if (c4.length === 0) {
      await pool.execute('ALTER TABLE `user` ADD COLUMN unlock_token_expires DATETIME NULL DEFAULT NULL')
      console.log('Migration: colonne user.unlock_token_expires ajoutée')
    }
  } catch (e) {
    console.warn('Migration user login lock:', e.message)
  }
}

/** Inscription : lien e-mail pour confirmer l’adresse (les comptes existants sont marqués vérifiés). */
export async function ensureEmailVerificationColumns() {
  try {
    const [c1] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'email_verified'")
    if (c1.length === 0) {
      await pool.execute('ALTER TABLE `user` ADD COLUMN email_verified TINYINT(1) NOT NULL DEFAULT 0')
      await pool.execute('UPDATE `user` SET email_verified = 1')
      console.log('Migration: colonne user.email_verified — comptes existants considérés comme vérifiés')
    }
    const [c2] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'email_verification_token'")
    if (c2.length === 0) {
      await pool.execute(
        'ALTER TABLE `user` ADD COLUMN email_verification_token VARCHAR(64) NULL DEFAULT NULL',
      )
      console.log('Migration: colonne user.email_verification_token ajoutée')
    }
    const [c3] = await pool.execute("SHOW COLUMNS FROM `user` LIKE 'email_verification_expires'")
    if (c3.length === 0) {
      await pool.execute(
        'ALTER TABLE `user` ADD COLUMN email_verification_expires DATETIME NULL DEFAULT NULL',
      )
      console.log('Migration: colonne user.email_verification_expires ajoutée')
    }
  } catch (e) {
    console.warn('Migration email verification:', e.message)
  }
}

async function ensureChannelTable() {
  try {
    const [tables] = await pool.execute("SHOW TABLES LIKE 'channel'")
    if (tables.length === 0) {
      await pool.execute(`
        CREATE TABLE channel (
          id INT AUTO_INCREMENT PRIMARY KEY,
          server_id INT NOT NULL,
          name VARCHAR(100) NOT NULL,
          type ENUM('text','voice') NOT NULL DEFAULT 'text',
          user_limit INT NULL DEFAULT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (server_id) REFERENCES server(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `)
    }
  } catch (e) { console.error('Migration channel:', e.message) }
}

async function ensureChannelUserLimitColumn() {
  try {
    await pool.execute('ALTER TABLE channel ADD COLUMN user_limit INT NULL DEFAULT NULL')
  } catch (e) {
    if (e.code !== 'ER_DUP_FIELDNAME') console.error('Migration channel.user_limit:', e.message)
  }
}

export async function runRetentionCleanup() {
  try {
    const cutoff = new Date()
    cutoff.setMonth(cutoff.getMonth() - 3)
    const cutoffStr = cutoff.toISOString().slice(0, 19).replace('T', ' ')
    const [msgResult] = await pool.execute('DELETE FROM message WHERE created_at < ?', [cutoffStr])
    const [postResult] = await pool.execute('DELETE FROM post WHERE created_at < ?', [cutoffStr])
    const n = (msgResult.affectedRows ?? 0) + (postResult.affectedRows ?? 0)
    if (n > 0) console.log('[Retention 3 mois] Supprime:', n, 'entree(s)')
  } catch (e) { console.error('[Retention]', e.message) }
}
