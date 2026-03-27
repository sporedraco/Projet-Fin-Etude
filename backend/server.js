/**
 * Serveur HTTP Express + WebSocket. Chaque `mount*(app)` enregistre un préfixe `/api/...`
 * (voir dossier `routes/`). Ordre : santé, setup, auth, users, upload, friends, servers, messages, posts, admin.
 */
import http from 'http'
import express from 'express'
import cors from 'cors'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import multer from 'multer'

import { PORT, FRONTEND_URL, UPLOAD_MAX_BYTES } from './config.js'
import { mountHealth } from './routes/health.js'
import { mountSetup } from './routes/setup.js'
import { mountAuth } from './routes/auth.js'
import { mountUsers } from './routes/users.js'
import { mountUpload } from './routes/upload.js'
import { mountFriends } from './routes/friends.js'
import { mountServers } from './routes/servers.js'
import { mountMessages } from './routes/messages.js'
import { mountPosts } from './routes/posts.js'
import { mountAdmin } from './routes/admin.js'
import { runMigrations, runRetentionCleanup } from './bootstrap.js'
import { attachWebSocket } from './websocket.js'
import { startChallengePurgeInterval } from './util/loginChallenge.js'
import { logSmtpStartupHint } from './util/mail.js'
import { httpRequestLogger } from './middleware/httpRequestLogger.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, 'upload')
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname) || '.jpg'}`),
})
const upload = multer({ storage, limits: { fileSize: UPLOAD_MAX_BYTES } })

const app = express()
app.use(cors({ origin: FRONTEND_URL, credentials: true }))
app.use(express.json())
app.use(httpRequestLogger)
// Sécurité : éviter d’envoyer l’URL complète (et éventuellement des query params) dans Referer
app.use((_req, res, next) => {
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  next()
})
app.use('/upload', express.static(UPLOAD_DIR))

mountHealth(app)
mountSetup(app)
mountAuth(app)
mountUsers(app)
mountUpload(app, upload)
mountFriends(app)
mountServers(app)
mountMessages(app)
mountPosts(app)
mountAdmin(app)

startChallengePurgeInterval()

const httpServer = http.createServer(app)
attachWebSocket(httpServer)

function tryListen(port, maxTries = 10) {
  if (port > PORT + maxTries) {
    console.error('\nAucun port libre. Fermez les autres instances du backend.\n')
    process.exit(1)
  }
  httpServer.listen(port, '0.0.0.0', () => {
    console.log('API SauccisApp http://localhost:' + port + ' (WebSocket /ws)')
    console.log('Testez: http://localhost:' + port + '/api/health')
    logSmtpStartupHint()
    if (port !== PORT) console.log('Port ' + PORT + ' etait occupe. Mettez dans .env.local : VITE_API_URL=http://localhost:' + port + '/api')
  })
  httpServer.once('error', (err) => {
    if (err.code === 'EADDRINUSE') tryListen(port + 1, maxTries)
    else { console.error(err); process.exit(1) }
  })
}

const RETENTION_INTERVAL_MS = 24 * 60 * 60 * 1000

;(async () => {
  try {
    await runMigrations()
    await runRetentionCleanup()
    setInterval(runRetentionCleanup, RETENTION_INTERVAL_MS)
  } catch (e) {
    if (e.code === 'ECONNREFUSED') {
      console.error('\n[MySQL] Connexion refusée. Démarrez MySQL (XAMPP, WAMP, ou "service mysql start") puis relancez le backend.\n')
    } else {
      console.error(e)
    }
  }
  tryListen(PORT)
})()
