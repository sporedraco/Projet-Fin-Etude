/**
 * Stockage local (mode AUTH_MODE='local') – aligné sur le modèle CDC §6.
 */

import type { Post, Comment, Server, Channel, Message } from '@/types'

const KEYS = {
  posts: 'socialapp_posts',
  comments: 'socialapp_comments',
  likes: 'socialapp_likes',
  saves: 'socialapp_saves',
  servers: 'socialapp_servers',
  channels: 'socialapp_channels',
  channelMessages: 'socialapp_channel_messages',
  reported: 'socialapp_reported',
} as const

function get<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function set(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

export const storage = {
  getPosts(): Post[] {
    return get(KEYS.posts, [])
  },
  setPosts(posts: Post[]) {
    set(KEYS.posts, posts)
  },
  getComments(): Comment[] {
    return get(KEYS.comments, [])
  },
  setComments(comments: Comment[]) {
    set(KEYS.comments, comments)
  },
  getLikes(): number[] {
    return get(KEYS.likes, [])
  },
  setLikes(ids: number[]) {
    set(KEYS.likes, ids)
  },
  getSaves(): number[] {
    return get(KEYS.saves, [])
  },
  setSaves(ids: number[]) {
    set(KEYS.saves, ids)
  },
  getServers(): Server[] {
    return get(KEYS.servers, [])
  },
  setServers(servers: Server[]) {
    set(KEYS.servers, servers)
  },
  getChannels(): Channel[] {
    return get(KEYS.channels, [])
  },
  setChannels(channels: Channel[]) {
    set(KEYS.channels, channels)
  },
  getChannelMessages(channelId: number): Message[] {
    const all: Record<string, Message[]> = get(KEYS.channelMessages, {})
    return all[String(channelId)] ?? []
  },
  setChannelMessages(channelId: number, messages: Message[]) {
    const all: Record<string, Message[]> = get(KEYS.channelMessages, {})
    all[String(channelId)] = messages
    set(KEYS.channelMessages, all)
  },
  getReported(): number[] {
    return get(KEYS.reported, [])
  },
  setReported(ids: number[]) {
    set(KEYS.reported, ids)
  },
}
