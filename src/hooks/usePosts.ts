/**
 * Hook publications – CDC §3.2 (fil, créer, modifier, supprimer, liker, sauvegarder, commenter).
 * Utilise storage en mode local.
 */

import { useState, useCallback, useEffect } from 'react'
import { storage } from '@/services/storage'
import type { Post, Comment, User } from '@/types'

function nextId(items: { id: number }[]): number {
  if (items.length === 0) return 1
  return Math.max(...items.map((i) => i.id)) + 1
}

export function usePosts(currentUser: User | null) {
  const [posts, setPosts] = useState<Post[]>([])
  const [liked, setLiked] = useState<Set<number>>(new Set(storage.getLikes()))
  const [saved, setSaved] = useState<Set<number>>(new Set(storage.getSaves()))

  const persist = useCallback((next: Post[]) => {
    setPosts(next)
    storage.setPosts(next)
  }, [])

  const persistComments = useCallback((next: Comment[]) => {
    storage.setComments(next)
  }, [])

  useEffect(() => {
    setPosts(storage.getPosts())
  }, [])

  useEffect(() => {
    storage.setLikes([...liked])
  }, [liked])

  useEffect(() => {
    storage.setSaves([...saved])
  }, [saved])

  const createPost = useCallback(
    (imageUrl: string, caption: string) => {
      if (!currentUser) return
      const list = storage.getPosts()
      const post: Post = {
        id: nextId(list),
        user_id: currentUser.id,
        user: currentUser,
        image_url: imageUrl,
        caption: caption || undefined,
        likes_count: 0,
        comments_count: 0,
        created_at: new Date().toISOString(),
      }
      const next = [post, ...list]
      persist(next)
    },
    [currentUser, persist],
  )

  const updatePost = useCallback(
    (postId: number, caption: string) => {
      const list = storage.getPosts()
      const next = list.map((p) => (p.id === postId ? { ...p, caption } : p))
      persist(next)
    },
    [persist],
  )

  const deletePost = useCallback(
    (postId: number) => {
      const list = storage.getPosts().filter((p) => p.id !== postId)
      persist(list)
      setLiked((prev) => {
        const n = new Set(prev)
        n.delete(postId)
        return n
      })
      setSaved((prev) => {
        const n = new Set(prev)
        n.delete(postId)
        return n
      })
      const comms = storage.getComments().filter((c) => c.post_id !== postId)
      persistComments(comms)
    },
    [persist, persistComments],
  )

  const toggleLike = useCallback((postId: number) => {
    setLiked((prev) => {
      const next = new Set(prev)
      if (next.has(postId)) next.delete(postId)
      else next.add(postId)
      return next
    })
    setPosts((prev) => {
      const next = prev.map((p) => {
        if (p.id !== postId) return p
        const nowLiked = !p.liked
        return { ...p, liked: nowLiked, likes_count: p.likes_count + (nowLiked ? 1 : -1) }
      })
      storage.setPosts(next)
      return next
    })
  }, [])

  const toggleSave = useCallback((postId: number) => {
    setSaved((prev) => {
      const next = new Set(prev)
      if (next.has(postId)) next.delete(postId)
      else next.add(postId)
      return next
    })
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p)))
  }, [])

  const getCommentsForPost = useCallback((postId: number) => {
    return storage.getComments().filter((c) => c.post_id === postId)
  }, [])

  const addComment = useCallback(
    (postId: number, content: string) => {
      if (!currentUser) return
      const list = storage.getComments()
      const comment: Comment = {
        id: nextId(list),
        post_id: postId,
        user_id: currentUser.id,
        user: currentUser,
        content,
        created_at: new Date().toISOString(),
      }
      const next = [...list, comment]
      persistComments(next)
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p,
        ),
      )
    },
    [currentUser, persistComments],
  )

  const postsWithState = posts.map((p) => ({
    ...p,
    liked: liked.has(p.id),
    saved: saved.has(p.id),
  }))

  return {
    posts: postsWithState,
    createPost,
    updatePost,
    deletePost,
    toggleLike,
    toggleSave,
    getCommentsForPost,
    addComment,
  }
}
