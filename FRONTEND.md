# Frontend – SauccisApp

Ce document décrit l’architecture et le fonctionnement du frontend de l’application (React + TypeScript + Vite).

---

## 1. Architecture générale

Le frontend est organisé selon les mêmes idées que le projet de référence (vite-project) :

- **Routage** : React Router avec `<Routes>` / `<Route>` et une URL par vue (`/feed`, `/messages`, `/profile`, `/admin`, `/profile/:username`).
- **Layout** : un layout commun (`AppLayout`) enveloppe toutes les pages (en-tête avec onglets, zone de contenu, barre de navigation mobile).
- **État** : `useState` pour l’état local, `useEffect` pour les effets (chargement, synchronisation).
- **Services** : couche dédiée pour les appels API (ex. `services/feed.ts` pour le fil).
- **Custom hooks** : hooks réutilisables pour la logique métier (ex. `useFeedPosts` pour charger et rafraîchir les publications).

Flux global :

1. **Point d’entrée** : `main.tsx` enveloppe l’app dans `<BrowserRouter>` et rend `<App />`.
2. **App** : fournit `AuthProvider`, puis `AppContent` qui gère le fond personnalisé, la modale de connexion, et les **Routes**.
3. **AppLayout** : affiche l’en-tête (onglets + avatar), la zone principale via `<Outlet />`, et la barre mobile. Les redirections (ex. non connecté sur `/messages`) sont gérées dans le layout.
4. **Pages** : chaque route rend une page (FeedPage, MessagesPage, ProfilePage, AdminPage). Les pages utilisent des **composants** (Feed, DiscordView, Profile, AdminDashboard) et, quand c’est pertinent, des **hooks** (ex. `useFeedPosts`) et des **services**.

---

## 2. Structure des dossiers (`src/`)

| Dossier | Rôle |
|--------|------|
| **pages/** | Écrans principaux : `FeedPage`, `MessagesPage`, `ProfilePage`, `AdminPage`. Chaque page correspond à une ou plusieurs routes. |
| **components/** | Composants par domaine : `feed/`, `messages/`, `profile/`, `admin/`, `auth/`, `ui/`, `layout/`, `common/`. |
| **components/layout/** | `AppLayout` (layout principal avec header + `<Outlet />` + barre mobile), et éventuellement `Layout` pour d’autres usages. |
| **contexts/** | Contexte global d’authentification (`AuthContext` : utilisateur, token, login, logout). |
| **hooks/** | Hooks réutilisables : `useFeedPosts` (fil d’actualité), `useServers`, `usePosts` (autres usages). |
| **services/** | Appels API : `feed.ts` (chargement des posts), `api.ts` (client HTTP générique), `upload.ts`, `storage.ts`. |
| **config/** | Configuration : `api.ts` (URL de base de l’API), `routes.ts` (correspondance path ↔ vue). |
| **types/** | Types TypeScript partagés (ex. `FeedPost`, `View`, etc.). |
| **lib/** | Utilitaires (ex. `backgroundLuminance`, `passwordValidation`, `wsUrl`). |
| **data/** | Données mock (ex. `mockPosts` pour le mode sans backend). |

---

## 3. Routage

- **Bibliothèque** : React Router v6.
- **Arborescence des routes** :
  - `/` → redirection vers `/feed`
  - `/feed` → `FeedPage`
  - `/messages` → `MessagesPage`
  - `/profile` → `ProfilePage` (profil de l’utilisateur connecté)
  - `/profile/:username` → `ProfilePage` (profil public)
  - `/admin` → `AdminPage` (réservé aux admins)

La correspondance **chemin ↔ vue** (pour les onglets et la barre mobile) est centralisée dans `config/routes.ts` : `pathToView(pathname)` et `viewToPath(view)`.

---

## 4. Layout

- **AppLayout** (`components/layout/AppLayout.tsx`) :
  - Reçoit une prop `onOpenLogin` pour ouvrir la modale de connexion.
  - Affiche l’en-tête (desktop et mobile) avec onglets et menu utilisateur.
  - Rend le contenu des routes via **`<Outlet />`**.
  - Affiche la barre de navigation en bas sur mobile.
  - Contient la logique de **redirection** : non connecté sur `/messages` ou `/profile` → `/feed` + ouverture du login ; accès `/admin` sans droit admin → `/feed`.

Le fond d’écran personnalisé (couleur ou image) et la modale de connexion sont gérés dans **App** (au-dessus du Router), pas dans le layout.

---

## 5. État et effets (useState / useEffect)

- **useState** : utilisé dans les pages et composants pour l’état local (liste de posts, formulaire, dialogs, etc.). L’état global d’auth est dans `AuthContext`.
- **useEffect** :
  - Chargement initial des données (ex. dans `useFeedPosts` : appel au service `feed` au montage et quand le `token` change).
  - Rafraîchissement à la réapparition de l’onglet (visibility) et polling optionnel dans `useFeedPosts`.
  - Application du thème/fond (classe `dark`, image de fond, luminosité) dans `AppContent`.
  - Redirections selon l’auth dans `AppLayout`.

---

## 6. Services

- **`services/feed.ts`** :  
  - `loadPosts(token)` : appelle l’API `GET /posts`, mappe la réponse en `FeedPost[]`, gère l’absence d’API (mode démo).  
  - Utilisé uniquement par le hook `useFeedPosts`.

- **`services/api.ts`** : client HTTP générique (`get`, `post`, `put`, `delete`) avec base URL et token. Peut être réutilisé pour d’autres endpoints.

- **`services/upload.ts`** / **`services/storage.ts`** : upload d’images et stockage local.

Les composants ne font pas d’appels `fetch` directs pour le fil : ils passent par le hook `useFeedPosts`, qui s’appuie sur le service `feed`.

---

## 7. Custom hooks

- **`useFeedPosts(token, options?)`** (`hooks/useFeedPosts.ts`) :
  - Charge les publications via `services/feed` (et gère le mode sans API avec les posts mock).
  - Retourne `{ posts, setPosts, loading, reload }`.
  - Options : `pollIntervalMs` pour un rafraîchissement périodique (ex. 20 s sur la page feed).
  - Gère aussi le rafraîchissement au retour sur l’onglet (visibility).

Utilisé dans **AppContent** : le hook est appelé une fois, et `posts` / `setPosts` sont passés à `FeedPage` et `ProfilePage`, afin de garder une seule source de vérité pour le fil.

---

## 8. Authentification et double facteur (2FA)

- **Connexion API** : `login(email, password)` peut renvoyer soit une session complète (`kind: 'logged_in'`), soit une étape supplémentaire (`kind: 'need_code'` + `sessionId`) si le backend exige un code e-mail. La fonction `verifyLoginCode(sessionId, code)` termine la connexion.
- **Interface** : le composant `Login` affiche un second écran pour le code à 6 chiffres lorsque nécessaire.
- **Documentation backend / SMTP** : voir `Docs/AUTH_2FA.md`.
- **Connexion par téléphone** : `requestPhoneLogin(phone)` puis `verifyLoginCode` ; voir `Docs/AUTH_PHONE.md`.

## 9. Flux de données (résumé)

- **Authentification** : `AuthContext` fournit `user`, `token`, `isAuthenticated`, `authReady`, `login`, `verifyLoginCode`, `logout`. Les pages et le layout consomment ce contexte.
- **Fil d’actualité** : `AppContent` utilise `useFeedPosts(token)`, passe `posts` et `setPosts` à `FeedPage` et `ProfilePage`. Le chargement, le reload et le polling sont encapsulés dans le hook et le service.
- **Messages / Admin** : les pages correspondantes utilisent le token (et parfois d’autres états) pour les appels API propres à chaque écran.

---

## 10. Alignement avec le vite-project

| Concept | Utilisation dans ce frontend |
|--------|------------------------------|
| **useState** | État local dans les composants et pages ; état global auth dans le contexte. |
| **useEffect** | Chargement des données (hook feed), thème/fond, redirections, visibility, polling. |
| **Routage** | `<BrowserRouter>`, `<Routes>`, `<Route>`, `<Outlet>`, `<Navigate>`, avec une URL par vue. |
| **Layout** | `AppLayout` enveloppe toutes les pages (header + Outlet + barre mobile). |
| **Composants** | Pages + composants par domaine (feed, messages, profile, admin, auth, ui). |
| **Services** | `feed.ts` pour le fil ; `api.ts` pour un client HTTP générique. |
| **Custom hooks** | `useFeedPosts` pour le fil ; autres hooks disponibles dans `hooks/`. |

Ce document peut être complété au fil de l’ajout de nouvelles pages, services ou hooks.
