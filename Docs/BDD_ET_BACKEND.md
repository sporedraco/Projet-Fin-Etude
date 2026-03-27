# Pourquoi rien ne s’enregistre dans la BDD ?

## Comportement actuel (mode local)

L’application tourne en **mode local** :

- **Authentification** : les comptes sont stockés dans le **localStorage** du navigateur (pas en base).
- **Publications** : les posts sont gardés uniquement dans le **state React** (mémoire du navigateur). Ils disparaissent au rechargement de la page.

Donc **aucune donnée n’est envoyée à MySQL** tant qu’il n’y a pas de **backend** qui lit/écrit en base.

## Que faire pour enregistrer en BDD ?

1. **Lancer la BDD** (déjà en place avec Docker) :
   ```bash
   docker compose up -d
   ```
2. **Ajouter un backend** (API) qui :
   - se connecte à MySQL (ex. `mysql://socialapp:socialapp@localhost:3306/socialapp`) ;
   - expose des routes (ex. `POST /api/register`, `POST /api/login`, `POST /api/posts`, etc.) ;
   - enregistre et lit les utilisateurs, posts, etc. en base.

3. **Dans le frontend** :
   - Créer un fichier `.env.local` avec : `VITE_API_URL=http://localhost:8000/api` (ou l’URL de votre API).
   - Dans `src/components/AuthContext.tsx`, passer en mode API :
     ```ts
     const AUTH_MODE: 'api' | 'local' = 'api'
     ```
   - Adapter le Feed (et le reste de l’app) pour créer/lire les posts via l’API au lieu du state local.

Tant que ces étapes ne sont pas faites, **la BDD reste vide** : le frontend ne s’y connecte pas, seul un backend peut écrire en MySQL.

## Images et dossier `upload`

Les images sélectionnées dans « Nouvelle publication » sont pour l’instant soit en **base64** en mémoire, soit une URL par défaut. Elles ne sont pas enregistrées sur le disque.

Pour avoir des images dans un dossier **upload** :

- Le **backend** doit proposer une route d’upload (ex. `POST /api/upload`) qui enregistre les fichiers dans un dossier `upload` et renvoie l’URL (ex. `/upload/nom-du-fichier.jpg`).
- Le frontend envoie le fichier à cette route et utilise l’URL renvoyée pour l’image du post.

Le dossier **`public/upload`** existe dans le projet : c’est le dossier prévu pour les images d’upload. En développement avec Vite, les fichiers placés dans `public/upload` sont accessibles à l’URL `/upload/nom-fichier.jpg`. Dès que vous avez un backend (Symfony, Node, etc.), configurez-le pour enregistrer les fichiers reçus (ex. `POST /api/upload`) dans un dossier nommé **upload** et pour servir les images depuis `/upload/...`.
