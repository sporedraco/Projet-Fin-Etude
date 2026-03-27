import { useState, useCallback, useEffect } from 'react'
import { storage } from '@/services/storage'
import type { Server, Channel, Message, User } from '@/types'

function nextId<T extends { id: number }>(items: T[]): number {
  if (items.length === 0) return 1
  return Math.max(...items.map((i) => i.id)) + 1
}

export function useServers(currentUser: User | null) {
  const [servers, setServers] = useState<Server[]>([])
  const [channels, setChannels] = useState<Channel[]>([])
  const [channelMessages, setChannelMessages] = useState<Record<number, Message[]>>({})

  const persistServers = useCallback((s: Server[]) => {
    setServers(s)
    storage.setServers(s)
  }, [])

  const persistChannels = useCallback((c: Channel[]) => {
    setChannels(c)
    storage.setChannels(c)
  }, [])

  useEffect(() => {
    setServers(storage.getServers())
    setChannels(storage.getChannels())
  }, [])

  const createServer = useCallback(
    (name: string, icon: string) => {
      if (!currentUser) return
      const list = storage.getServers()
      const server: Server = {
        id: nextId(list),
        name,
        icon_url: icon || null,
        owner_id: currentUser.id,
        created_at: new Date().toISOString(),
      }
      const next = [...list, server]
      persistServers(next)
      const chList = storage.getChannels()
      const general: Channel = {
        id: nextId(chList),
        server_id: server.id,
        name: 'général',
        type: 'text',
        created_at: new Date().toISOString(),
      }
      persistChannels([...chList, general])
      setChannels((prev) => [...prev, general])
    },
    [currentUser, persistServers, persistChannels],
  )

  const channelsForServer = useCallback((serverId: number) => {
    return channels.filter((c) => c.server_id === serverId)
  }, [channels])

  const getMessages = useCallback((channelId: number) => {
    return storage.getChannelMessages(channelId)
  }, [])

  const sendMessage = useCallback(
    (channelId: number, content: string) => {
      if (!currentUser) return
      const list = storage.getChannelMessages(channelId)
      const msg: Message = {
        id: nextId(list),
        channel_id: channelId,
        user_id: currentUser.id,
        user: currentUser,
        content,
        created_at: new Date().toISOString(),
      }
      const next = [...list, msg]
      storage.setChannelMessages(channelId, next)
      setChannelMessages((prev) => ({ ...prev, [channelId]: next }))
    },
    [currentUser],
  )

  const loadMessagesForChannel = useCallback((channelId: number) => {
    setChannelMessages((prev) => ({
      ...prev,
      [channelId]: storage.getChannelMessages(channelId),
    }))
  }, [])

  return {
    servers,
    channels,
    channelsForServer,
    createServer,
    getMessages,
    sendMessage,
    loadMessagesForChannel,
    channelMessages,
  }
}
