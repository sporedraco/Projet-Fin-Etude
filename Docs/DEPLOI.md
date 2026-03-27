# Déploiement : Netlify (front) + Backend

Netlify sert uniquement le **frontend** (fichiers statiques). Le **backend** (Node.js + Express + MySQL) doit être hébergé ailleurs et le front doit pointer vers son URL.

---

## 1. Frontend sur Netlify

### Build
- **Build command :** `npm run build`
- **Publish directory :** `dist`
- **Base directory :** (laisser vide si le repo = racine du projet)

### Variable d’environnement obligatoire
Dans Netlify : **Site settings → Environment variables** :

| Variable        | Valeur                                      | Exemple |
|----------------|---------------------------------------------|---------|
| `VITE_API_URL` | URL complète de ton API **sans** slash final | `https://ton-api.railway.app/api` |

Le front appelle cette URL pour login, posts, upload, etc. Sans cette variable, le site tourne en mode démo (sans vraie BDD).

### Optionnel : SPA (react-router)
Si tu as un `netlify.toml`, ajoute (ou crée le fichier) :

```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Comme ça, les routes comme `/profile` ou `/messages` ne renvoient pas 404.

---

## 2. Backend : où l’héberger ?

Netlify ne fait **pas** tourner un serveur Node.js. Il faut déployer le dossier `backend/` sur un service qui exécute Node 24/7.

### Option A : Railway (recommandé, gratuit au début)
1. [railway.app](https://railway.app) → Login avec GitHub.
2. **New Project** → **Deploy from GitHub repo** → choisis ton repo.
3. Railway détecte souvent le projet root. Il faut lui dire d’utiliser le **backend** :
   - **Settings** du service → **Root Directory** : `backend`
   - **Build Command** : (vide, pas de build)
   - **Start Command** : `node server.js`
4. **Variables** (Railway → Variables) :
   - `PORT` : Railway le fournit souvent automatiquement.
   - `FRONTEND_URL` : `https://ton-site.netlify.app` (ton URL Netlify, pour CORS).
   - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` : si tu utilises **Railway MySQL** (add MySQL plugin), sinon une BDD externe (PlanetScale, etc.).
   - `JWT_SECRET` : une chaîne aléatoire longue (production).
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` : mot de passe conforme (7+ car., maj, min, chiffre, caractère spécial).
5. Après le déploiement, récupère l’URL du service (ex. `https://xxx.railway.app`). L’API est sur `/api` : donc **VITE_API_URL** sur Netlify = `https://xxx.railway.app/api`.

### Option B : Render
1. [render.com](https://render.com) → **New** → **Web Service**.
2. Connecte le repo, **Root Directory** : `backend`.
3. **Build** : vide. **Start** : `node server.js`.
4. Variables : comme ci‑dessus (`FRONTEND_URL`, BDD, `JWT_SECRET`, etc.).
5. URL du service → sur Netlify, `VITE_API_URL` = `https://ton-service.onrender.com/api`.

### Option C : VPS (OVH, DigitalOcean, etc.)
- Tu installes Node + MySQL sur le serveur.
- Tu clones le repo, tu exécutes `node server.js` (ou avec PM2).
- Tu configures `FRONTEND_URL` et les variables dans `.env`.
- Tu exposes le port (souvent derrière Nginx en reverse proxy). L’URL du backend sera par ex. `https://api.tondomaine.com` → **VITE_API_URL** = `https://api.tondomaine.com/api`.

---

## 3. CORS et URL

Le backend lit `FRONTEND_URL` (défaut : `http://localhost:4004`) pour autoriser les requêtes du front. En production :

- **Backend** : `FRONTEND_URL=https://ton-site.netlify.app`
- **Frontend (Netlify)** : `VITE_API_URL=https://ton-backend.railway.app/api` (ou l’URL de ton backend)

Pas de slash final pour `VITE_API_URL`.

---

## 4. Base de données en production

- **Railway / Render** : proposent des bases MySQL (ou Postgres ; dans ce cas il faudrait adapter le code).
- **PlanetScale** : MySQL compatible, tu récupères une URL de connexion et tu peux adapter `backend` pour utiliser une URL au lieu de host/port/user/password si besoin.

Assure-toi que le backend peut joindre la BDD depuis le cloud (IP autorisée, pas seulement `localhost`).

---

## 5. Récap

| Où          | Rôle                          | À configurer |
|------------|--------------------------------|--------------|
| **Netlify** | Front (build `dist`, SPA)     | `VITE_API_URL` = URL de l’API (ex. `https://xxx.railway.app/api`) |
| **Railway / Render / VPS** | Backend Node + BDD | `FRONTEND_URL` = URL Netlify, BDD, `JWT_SECRET`, admin, etc. |

Une fois le backend déployé et l’URL connue, tu mets **exactement cette URL** (avec `/api` si tes routes sont sous `/api`) dans **VITE_API_URL** sur Netlify, puis tu redéploies le site. Le front utilisera alors ton API en production.
