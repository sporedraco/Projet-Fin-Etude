/** CDC §6 – Modèle de données (MCD) */

export interface User {
  id: number
  username: string
  email: string
  /** Normalisé côté serveur (chiffres, ex. 33612345678) — connexion par SMS */
  phone?: string | null
  avatar_url?: string
  bio?: string
  role?: 'user' | 'admin'
  /** Fond d'écran : null = thème, "#hex" = couleur, ou URL d'image */
  background_preference?: string | null
  /** Après inscription : false tant que le lien de confirmation n’a pas été ouvert */
  email_verified?: boolean
  /** Optionnel : si true et que le serveur l’autorise, code e-mail/SMS après le mot de passe (défaut côté API : false) */
  two_factor_enabled?: boolean
  /** Inscription (affichage profil « Membre depuis … ») — renvoyé par l’API si la colonne existe */
  created_at?: string | null
  updated_at?: string
}

export interface Post {
  id: number
  user_id: number
  user?: User
  image_url: string
  caption?: string
  likes_count: number
  comments_count: number
  created_at: string
  liked?: boolean
  saved?: boolean
}

export interface Comment {
  id: number
  content: string
  user_id: number
  user?: User
  post_id: number
  created_at: string
}

/** CDC §3.3 – Serveurs et salons (style Discord) */
export type ChannelType = 'text' | 'voice'

export interface Server {
  id: number
  name: string
  /** Chemin vers l'image (dossier upload), jamais le fichier en BDD */
  icon_url?: string | null
  owner_id: number
  created_at?: string
  /** Rôle de l'utilisateur connecté sur ce serveur (owner | admin | member) */
  my_role?: 'owner' | 'admin' | 'member'
}

export interface Channel {
  id: number
  server_id: number
  name: string
  type: ChannelType
  /** Pour les salons vocaux : nombre max de personnes (null ou 0 = illimité) */
  user_limit?: number | null
  created_at?: string
}

export interface Message {
  id: number
  channel_id: number
  user_id: number
  user?: User
  content: string
  image_url?: string
  created_at: string
}

/** Table de liaison serveur / utilisateur (rôle, joined_at) */
export interface ServerMember {
  server_id: number
  user_id: number
  role: 'owner' | 'admin' | 'member'
  joined_at: string
}

/** CDC §3.3.3 – Messages directs (DM) */
export interface DirectMessage {
  id: number
  sender_id: number
  receiver_id: number
  content: string
  created_at: string
}

/** Vues principales de l'application (navigation) */
export type View = 'feed' | 'chat' | 'profile' | 'admin'

/** Type d'un média de publication */
export type MediaType = 'image' | 'video'

/** Un média (image ou vidéo) d'une publication */
export interface MediaItem {
  /** Chemin (/upload/...) ou URL absolue */
  url: string
  type: MediaType
}

/** Publication telle qu'affichée dans le fil d'actualité (données formatées pour l'UI) */
export interface FeedPost {
  id: string
  author: string
  authorAvatar: string
  /** Chemin ou URL de la 1re image (miniature/compatibilité) ; chaîne vide = pas d'image */
  image: string
  /** Tous les médias de la publication (images + vidéos). Vide = publication texte seule */
  media?: MediaItem[]
  caption: string
  likes: number
  comments: number
  timestamp: string
  liked: boolean
  saved?: boolean
}
