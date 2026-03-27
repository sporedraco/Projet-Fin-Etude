import { useParams } from 'react-router-dom'
import { Profile } from '@/components/profile/Profile'
import type { FeedPost } from '@/types'

interface ProfilePageProps {
  posts: FeedPost[]
  setPosts: React.Dispatch<React.SetStateAction<FeedPost[]>>
  profileUsername?: string | null
}

/** Page Profil : profil utilisateur (publications, sauvegardes, édition). Lit le slug depuis la route si non fourni. */
export function ProfilePage({ posts, setPosts, profileUsername: profileUsernameProp }: ProfilePageProps) {
  const { username } = useParams<{ username?: string }>()
  const profileUsername = profileUsernameProp ?? username ?? null
  return (
    <Profile
      posts={posts}
      setPosts={setPosts}
      profileUsername={profileUsername}
    />
  )
}
