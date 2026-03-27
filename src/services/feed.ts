/**
 * Service du fil d'actualité – chargement des publications depuis l'API.
 * Utilisé par le hook useFeedPosts.
 */

import { API_BASE } from '@/config/api'
import type { FeedPost } from '@/types'

function mapPost(p: Record<string, unknown>): FeedPost {
  return {
    id: String(p.id),
    author: String(p.author ?? ''),
    authorAvatar: String(p.authorAvatar ?? ''),
    image: p.image != null && String(p.image) !== '' ? String(p.image) : '',
    caption: String(p.caption ?? ''),
    likes: Number(p.likes ?? 0),
    comments: Number(p.comments ?? 0),
    timestamp: String(p.timestamp ?? ''),
    liked: Boolean(p.liked),
    saved: Boolean(p.saved),
  }
}

export type LoadPostsResult = { ok: true; data: FeedPost[] } | { ok: false; error: string }

/**
 * Charge la liste des publications depuis l'API.
 * Sans API_BASE, retourne une liste vide (mode démo).
 */
export async function loadPosts(token: string | null): Promise<LoadPostsResult> {
  if (!API_BASE) return { ok: true, data: [] }
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  try {
    const res = await fetch(`${API_BASE}/posts`, { headers })
    if (!res.ok) return { ok: false, error: `Erreur ${res.status}` }
    const data = await res.json()
    const list = Array.isArray(data) ? data.map(mapPost) : []
    return { ok: true, data: list }
  } catch {
    return { ok: false, error: 'Impossible de joindre le serveur' }
  }
}
