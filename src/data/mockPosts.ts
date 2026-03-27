import type { FeedPost } from '@/types'

/** Données de démonstration pour le fil quand le backend n'est pas utilisé */
export const initialPosts: FeedPost[] = [
  {
    id: '1',
    author: 'Sophie Martin',
    authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    image: 'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=800&h=800&fit=crop',
    caption: 'Belle journée ensoleillée au parc 🌞',
    likes: 142,
    comments: 23,
    timestamp: 'Il y a 2 heures',
    liked: false,
  },
  {
    id: '2',
    author: 'Thomas Dubois',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop',
    image: 'https://images.unsplash.com/photo-1682687221038-404cb8830901?w=800&h=800&fit=crop',
    caption: 'Nouveau setup gaming 🎮',
    likes: 89,
    comments: 12,
    timestamp: 'Il y a 4 heures',
    liked: false,
  },
  {
    id: '3',
    author: 'Emma Laurent',
    authorAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop',
    image: 'https://images.unsplash.com/photo-1493770348161-369560ae357d?w=800&h=800&fit=crop',
    caption: 'Dîner délicieux ce soir 🍝',
    likes: 234,
    comments: 45,
    timestamp: 'Il y a 6 heures',
    liked: true,
  },
]
