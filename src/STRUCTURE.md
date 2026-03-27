# Structure du projet (sauccisapp)

## Comparaison des concepts (vite-project vs site actuel)

Le **vite-project** illustre des patterns React (useState, useEffect, routage, layout, composants, services, custom hooks). Voici ce qui est utilisé ou non dans le **site actuel** :

| Concept | vite-project | Site actuel (sauccisapp) |
|--------|---------------|---------------------------|
| **useState** | Oui (Counter, usePosts, useCounter) | Oui — utilisé partout (App, Feed, DiscordView, AuthContext, Profile, etc.) |
| **useEffect** | Oui (usePosts pour charger les posts) | Oui — chargement données, sync URL, luminosité fond, etc. |
| **Routage** | `<BrowserRouter>`, `<Routes>`, `<Route path="..." element={...} />`, `<Link to="..." />` | `BrowserRouter` dans `main.tsx` + `useLocation` / `navigate` + `pathToView` / `viewToPath`. Pas de `<Route>` : la vue est pilotée par l’onglet (Tabs) avec URL synchronisée. |
| **Layout** | `Defaults.tsx` qui enveloppe les pages (Navbar + children + footer) | Composant `Layout.tsx` présent sous `components/layout/` mais **non utilisé** : la structure (header + tabs + contenu) est directement dans `App.tsx`. |
| **Composants** | Pages (Home, About, Vlog…), Navbar, Counter, Clock, Loading | Beaucoup de composants par domaine : feed, messages, profile, admin, auth, ui, layout, common. |
| **Services** | `axios.get('https://jsonplaceholder...')` dans usePosts | Dossier `services/` : `upload.ts`, `api.ts` (client HTTP générique), `storage.ts`. Les composants appellent surtout **fetch** directement (pas le service `api.ts`). |
| **Custom hooks** | `useCounter`, `usePosts` (état + chargement API) | `useServers`, `usePosts` présents dans `hooks/` mais **non utilisés** par l’app : le fil et les messages utilisent des `fetch` + `useState`/`useEffect` dans les composants. |

**En résumé** : le site actuel utilise bien **useState**, **useEffect** et des **composants**, mais il ne réutilise pas le **routage par Routes**, le **Layout** ni les **custom hooks** du projet de démo ; les **services** sont définis mais peu centralisés (beaucoup d’appels `fetch` directs).

### Pour réutiliser les mêmes patterns que le vite-project

- **Routage** : on peut garder le système onglets + URL actuel, ou introduire des `<Route path="/feed" element={...} />` et utiliser `<Link to="/feed">` pour que la navigation soit gérée par React Router comme dans le zip.
- **Layout** : utiliser le composant `Layout` (ou un équivalent avec tabs + header) dans `App` pour envelopper le contenu des pages, au lieu de tout mettre dans `App.tsx`.
- **Services** : centraliser les appels API dans `services/api.ts` (ou un service dédié par domaine) et les appeler depuis les composants ou des hooks, plutôt que des `fetch` dispersés.
- **Custom hooks** : les hooks `useServers` et `usePosts` dans `hooks/` sont prévus pour un mode “local” (storage). Pour le mode API, on peut soit les étendre (chargement via API), soit créer des hooks dédiés (ex. `useFeedPosts`, `useMessages`) qui utilisent le service API et sont utilisés par les pages.

---

## Organisation du code sous `src/`

```
src/
├── app/                    # Point d'entrée (optionnel)
│   └── App.tsx             # Peut rester à la racine ou être déplacé ici
├── pages/                  # Écrans / vues principales (une par onglet ou route)
│   ├── FeedPage.tsx        # Fil d'actualité
│   ├── MessagesPage.tsx    # Vue Messages (Discord-like)
│   ├── ProfilePage.tsx     # Profil utilisateur
│   └── AdminPage.tsx       # Administration
├── features/               # Fonctionnalités métier (composants + logique par domaine)
│   ├── feed/               # Fil d'actualité (Feed, PostCard, CreatePost, CommentList, EditPost)
│   ├── messages/           # Messages + salons (DiscordView, ServerList, ChannelSidebar, ChatView, FriendsPanel)
│   │   └── calls/          # Appels vocaux (VoiceCallView)
│   ├── profile/            # Profil (Profile)
│   └── admin/              # Admin (AdminDashboard)
├── auth/                   # Authentification
│   ├── Login.tsx
│   └── AuthContext.tsx     # (ou dans contexts/)
├── shared/                 # Partagé entre plusieurs features
│   ├── components/         # UI générique (button, input, dialog, tabs, avatar…)
│   ├── layout/             # Layout réutilisable
│   └── common/             # Composants communs (ImageWithFallback)
├── contexts/               # Contexte React global (Auth)
├── hooks/                  # Hooks réutilisables (useServers, usePosts)
├── lib/                    # Utilitaires (utils, backgroundLuminance, passwordValidation, wsUrl)
├── services/               # Appels API (upload, api, storage)
├── config/                 # Configuration (routes, api)
├── types/                  # Types TypeScript globaux
└── data/                   # Données mock (mockPosts)
```

Organisation actuelle sous `src/` :

| Dossier        | Rôle |
|----------------|------|
| **pages/**     | Écrans principaux (FeedPage, MessagesPage, ProfilePage, AdminPage). Point d’entrée du contenu par onglet. |
| **components/** | Composants par domaine : `feed/`, `messages/`, `calls/`, `profile/`, `admin/`, `auth/`, `ui/`, `layout/`, `common/` |
| **contexts/**  | Contexte React global (AuthContext). |
| **hooks/**     | Hooks réutilisables (useServers, usePosts). |
| **lib/**       | Utilitaires (utils, backgroundLuminance, passwordValidation, wsUrl). |
| **services/**  | Appels API (upload, api, storage). |
| **config/**    | Configuration (routes, api). |
| **types/**     | Types TypeScript globaux. |
| **data/**      | Données mock (mockPosts). |

L’application utilise les **pages** pour afficher chaque vue ; les **components** contiennent la logique et l’UI par fonctionnalité.
