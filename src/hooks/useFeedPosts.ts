/**
 * Hook pour le fil d'actualité : charge les publications via le service feed
 * et expose l’état (posts, loading, reload).
 */

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { loadPosts } from '@/services/feed'
import { API_BASE } from '@/config/api'
import { initialPosts } from '@/data/mockPosts'
import type { FeedPost } from '@/types'

export type UseFeedPostsOptions = { pollIntervalMs?: number }

export function useFeedPosts(token: string | null, options: UseFeedPostsOptions = {}) {
  const { pollIntervalMs } = options
  const [posts, setPosts] = useState<FeedPost[]>(() => (API_BASE ? [] : initialPosts))
  const [loading, setLoading] = useState(!!API_BASE)

  const reload = useCallback(() => {
    if (!API_BASE) return
    setLoading(true)
    loadPosts(token).then((result) => {
      if (result.ok) {
        setPosts(result.data)
      } else {
        toast.error(
          result.error === 'Impossible de joindre le serveur'
            ? `Impossible de charger les publications. Vérifiez que le backend répond à ${API_BASE}/posts (redémarrez le frontend si vous venez de modifier .env.local).`
            : result.error
        )
      }
    }).finally(() => setLoading(false))
  }, [token])

  useEffect(() => {
    if (!API_BASE) {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    loadPosts(token).then((result) => {
      if (cancelled) return
      if (result.ok) {
        setPosts(result.data)
      } else {
        toast.error(
          result.error === 'Impossible de joindre le serveur'
            ? `Impossible de charger les publications. Vérifiez que le backend répond à ${API_BASE}/posts (redémarrez le frontend si vous venez de modifier .env.local).`
            : result.error
        )
      }
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [token])

  // Rafraîchir quand l’onglet redevient visible
  useEffect(() => {
    if (!API_BASE) return
    const onVisibility = () => {
      if (document.visibilityState === 'visible') reload()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [reload])

  // Polling optionnel (ex. toutes les 20 s sur la page feed)
  useEffect(() => {
    if (!API_BASE || pollIntervalMs == null || pollIntervalMs <= 0) return
    const t = setInterval(reload, pollIntervalMs)
    return () => clearInterval(t)
  }, [reload, pollIntervalMs])

  return { posts, setPosts, loading, reload }
}
