import { Feed } from '@/components/feed/Feed'
import type { FeedPost } from '@/types'

interface FeedPageProps {
  posts: FeedPost[]
  setPosts: React.Dispatch<React.SetStateAction<FeedPost[]>>
  onLoginRequired: () => void
  apiBase: string
  token: string | null
}

/** Page principale : fil d'actualité (publications, likes, commentaires). */
export function FeedPage({ posts, setPosts, onLoginRequired, apiBase, token }: FeedPageProps) {
  return (
    <Feed
      posts={posts}
      setPosts={setPosts}
      onLoginRequired={onLoginRequired}
      apiBase={apiBase}
      token={token}
    />
  )
}
