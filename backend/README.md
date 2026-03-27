# API SauccisApp

Backend Node.js (Express) : auth (JWT), publications, **upload d’images dans le dossier `upload`**, URL des images en BDD.

## Prérequis

- Node.js 18+
- MySQL (installé localement ou autre conteneur ; le `docker compose` à la racine ne lance que **Grafana + Loki**)
- Base créée : `scripts/init-db.sql` exécuté

## Installation

```bash
cd backend
cp .env.example .env
# Éditer .env (DB_*, JWT_SECRET, FRONTEND_URL)
npm install
npm run dev
```

API sur **http://localhost:8001**.

## Variables .env

- `PORT`, `FRONTEND_URL`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`, `JWT_EXPIRES_IN`

## Endpoints

- `POST /api/register` – Inscription
- `POST /api/login` – Connexion (retourne user + token)
- `POST /api/upload` – Upload image (multipart, champ `image`) → enregistrée dans **upload/** → retourne `{ url: "/upload/xxx" }`
- `GET /api/posts` – Liste des posts (image = URL en BDD, ex. `/upload/xxx`)
- `POST /api/posts` – Créer un post (`image_url`, `caption`) – **URL de l’image en BDD**
- `PUT /api/posts/:id` – Modifier (caption)
- `DELETE /api/posts/:id` – Supprimer
- `POST /api/posts/:id/like` – Liker

Les **images** sont stockées dans le dossier **`upload`** ; en base, seul le **chemin/URL** est enregistré (`image_url`).
