import jwt from 'jsonwebtoken'
import { WebSocketServer } from 'ws'
import { pool, JWT_SECRET } from './config.js'
import { parsePositiveId } from './middleware/auth.js'

const voiceRooms = new Map()

/** Effectifs des salons vocaux pour l’API REST (tous les clients, pas seulement celui dans l’appel). */
export async function getVoiceOccupancyForServerVoiceChannels(serverId) {
  const [rows] = await pool.execute('SELECT id FROM channel WHERE server_id = ? AND type = ?', [serverId, 'voice'])
  const counts = {}
  for (const row of rows) {
    const id = Number(row.id)
    const room = voiceRooms.get(id)
    counts[id] = room ? room.size : 0
  }
  return counts
}

function getRoom(channelId) {
  let room = voiceRooms.get(channelId)
  if (!room) { room = new Map(); voiceRooms.set(channelId, room) }
  return room
}

function broadcastToRoom(channelId, payload, excludeWs = null) {
  const room = getRoom(channelId)
  const participants = Array.from(room.values()).map((c) => ({ userId: c.userId, username: c.username }))
  const msg = JSON.stringify({ type: 'participants', participants, ...payload })
  for (const [, client] of room) {
    if (client.ws !== excludeWs && client.ws.readyState === 1) client.ws.send(msg)
  }
}

export function attachWebSocket(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' })

  wss.on('connection', (ws) => {
    let clientUserId = null
    let clientUsername = null
    let clientChannelId = null
    let socketId = null

    ws.on('message', async (data) => {
      try {
        const msg = typeof data === 'string' ? JSON.parse(data) : JSON.parse(data.toString())
        if (msg.type === 'auth') {
          if (!msg.token) { ws.send(JSON.stringify({ type: 'error', error: 'Token manquant' })); return }
          try {
            const decoded = jwt.verify(msg.token, JWT_SECRET)
            clientUserId = decoded.userId
            const [rows] = await pool.execute('SELECT username FROM user WHERE id = ?', [decoded.userId])
            clientUsername = (rows[0] && rows[0].username) || 'User'
          } catch (e) {
            ws.send(JSON.stringify({ type: 'error', error: 'Token invalide' }))
            return
          }
          socketId = `${clientUserId}-${Date.now()}`
          ws.send(JSON.stringify({ type: 'auth_ok', socketId }))
          return
        }
        if (clientUserId == null) {
          ws.send(JSON.stringify({ type: 'error', error: 'Authentifiez-vous d\'abord (auth)' }))
          return
        }
        if (msg.type === 'join') {
          const channelId = parsePositiveId(msg.channelId)
          if (channelId === null) { ws.send(JSON.stringify({ type: 'error', error: 'channelId invalide' })); return }
          if (clientChannelId != null) {
            const oldRoom = getRoom(clientChannelId)
            oldRoom.delete(socketId)
            if (oldRoom.size === 0) voiceRooms.delete(clientChannelId)
            broadcastToRoom(clientChannelId, {}, ws)
          }
          clientChannelId = channelId
          getRoom(channelId).set(socketId, { ws, userId: clientUserId, username: clientUsername })
          broadcastToRoom(channelId, {}, null)
          ws.send(JSON.stringify({ type: 'joined', channelId }))
          return
        }
        if (msg.type === 'leave') {
          if (clientChannelId != null) {
            const room = getRoom(clientChannelId)
            room.delete(socketId)
            if (room.size === 0) voiceRooms.delete(clientChannelId)
            broadcastToRoom(clientChannelId, {}, null)
            clientChannelId = null
          }
          return
        }
        if (msg.type === 'signal' && msg.targetUserId != null && msg.payload) {
          const room = clientChannelId != null ? getRoom(clientChannelId) : null
          if (!room) return
          for (const [, c] of room) {
            if (c.userId === msg.targetUserId && c.ws.readyState === 1) {
              c.ws.send(JSON.stringify({ type: 'signal', fromUserId: clientUserId, fromUsername: clientUsername, payload: msg.payload }))
              break
            }
          }
        }
      } catch (e) {
        try { ws.send(JSON.stringify({ type: 'error', error: e.message || 'Invalid message' })) } catch (_) {}
      }
    })

    ws.on('close', () => {
      if (clientChannelId != null && socketId) {
        const room = getRoom(clientChannelId)
        room.delete(socketId)
        if (room.size === 0) voiceRooms.delete(clientChannelId)
        broadcastToRoom(clientChannelId, {}, null)
      }
    })
  })

  return wss
}
