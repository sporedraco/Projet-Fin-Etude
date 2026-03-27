# SauccisApp

Application web de type réseau social (inspirée d’Instagram et Discord) : frontend **React + Vite**, API **Node.js (Express)**, base **MySQL**, authentification avec **second facteur** (e-mail ou SMS) et pile d’**observabilité** (Grafana, Loki, Promtail) pour centraliser les journaux et faciliter l’analyse de sécurité (approche type **SIEM** : corrélation et recherche dans les logs, sans remplacer une plateforme SIEM d’entreprise).

---

## Prérequis

| Outil | Rôle |
|--------|------|
| **Node.js 18+** et **npm** | Frontend et backend |
| **MySQL 8+** | Données applicatives (utilisateurs, posts, etc.) |
| **Docker Desktop** (ou Docker Engine + Compose) | Optionnel mais recommandé pour **Grafana + Loki + Promtail** |

Vérifications rapides :

```bash
node --version   # v18.x ou supérieur
npm --version
docker --version
docker compose version
```

**Base de données :** créez une base et un utilisateur MySQL cohérents avec `backend/.env` (voir [Configuration](#configuration)). Le backend applique des **migrations au démarrage** (colonnes et tables manquantes) ; un **schéma initial** (tables `user`, `post`, `server`, etc.) doit déjà exister — le projet peut référencer un script SQL ou une procédure documentée dans votre équipe (`backend/README.md` mentionne `scripts/init-db.sql` si ce fichier est fourni).

---

## Installation

### 1. Dépendances

À la **racine** du dépôt :

```bash
npm install
```

Puis le **backend** :

```bash
cd backend
npm install
cd ..
```

### 2. Fichiers d’environnement

**Backend** — copier le modèle et éditer les valeurs :

```powershell
# Windows (PowerShell)
Copy-Item backend\.env.example backend\.env
```

```bash
# Linux / macOS
cp backend/.env.example backend/.env
```

**Frontend** — URL de l’API (doit se terminer par `/api`) :

```powershell
Copy-Item env.example .env.local
```

```bash
cp env.example .env.local
```

Exemple pour le développement local :

```env
VITE_API_URL=http://localhost:8001/api
```

### 3. Lancer l’application

- **Frontend seul :** `npm run dev` → [http://localhost:4004](http://localhost:4004)
- **Frontend + backend :** `npm run dev:all` (Vite + API sur le port défini dans `backend/.env`, par défaut **8001**)

Si le port **8001** est occupé sous Windows :

```powershell
netstat -ano | findstr :8001
taskkill /PID <PID> /F
```

Les fichiers uploadés (avatars, images de posts) sont stockés sur disque (ex. `backend/upload/`) ; la base ne contient que les chemins / URLs.

---

## Configuration

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Port HTTP de l’API (défaut `8001`) |
| `FRONTEND_URL` | Origine autorisée CORS (ex. `http://localhost:4004`) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Connexion MySQL |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Signature des jetons (en **production**, `JWT_SECRET` ≥ 32 caractères — voir `backend/SECURITY.md`) |
| **`LOGIN_SECOND_FACTOR`** | `sms` \| `email` \| `none` — second facteur après e-mail + mot de passe valides |
| **Twilio** (`TWILIO_*`) | Envoi SMS si `LOGIN_SECOND_FACTOR=sms` |
| **SMTP** (`SMTP_SERVICE`, `SMTP_USER`, `SMTP_PASS`, etc.) | Envoi des e-mails (codes 2FA, verrouillage de compte, etc.) |
| `LOGIN_CODE_TTL_MINUTES`, `LOGIN_CODE_MAX_ATTEMPTS` | Durée et tentatives pour le code à 6 chiffres |
| `MAX_FAILED_LOGIN_ATTEMPTS`, `ACCOUNT_LOCK_DURATION_MINUTES` | Verrouillage après échecs de connexion |

**Note :** si `LOGIN_SECOND_FACTOR` est absent, l’ancienne variable `USE_EMAIL_2FA=false` force le mode sans second facteur ; sinon le comportement par défaut est proche d’un second facteur **e-mail**.

Détails du flux 2FA (e-mail, renvoi de code, désactivation) : [`Docs/AUTH_2FA.md`](Docs/AUTH_2FA.md). Vue d’ensemble des trois modes d’authentification : [`Docs/GUIDE_TROIS_AUTHENTIFICATIONS.md`](Docs/GUIDE_TROIS_AUTHENTIFICATIONS.md).

### Frontend (`.env.local`)

- `VITE_API_URL` : base de l’API, **terminée par** `/api` (ex. `http://localhost:8001/api`). Une URL sans `/api` peut provoquer des appels vers de mauvais chemins (`/login/verify` au lieu de `/api/login/verify`).

### Observabilité / « SIEM » (racine)

Le fichier [`docker-compose.yml`](docker-compose.yml) démarre **Loki**, **Promtail** et **Grafana** (pas MySQL). Variables optionnelles : copier [`env.example`](env.example) vers `.env` à la racine et ajuster `LOKI_PORT`, `GRAFANA_PORT`, `GRAFANA_ADMIN_USER`, `GRAFANA_ADMIN_PASSWORD`, etc.

```bash
docker compose up -d
```

- **Grafana :** [http://localhost:3001](http://localhost:3001) (port par défaut ; sinon `GRAFANA_PORT`)
- **Loki :** API de réception des logs (ex. port `3100`)

Promtail envoie les **logs des conteneurs Docker** vers Loki. Les conteneurs `loki`, `promtail` et `grafana` apparaissent dans Explore (source **Loki**). Pour que les logs du **backend lancé avec Node sur la machine hôte** (`npm run start --prefix backend`) soient visibles dans Loki, il faut soit exécuter l’API dans un conteneur, soit étendre `monitoring/promtail-config.yaml` avec une collecte de fichiers ou un autre *scrape config*.

---

## Authentification à deux facteurs (2FA)

1. L’utilisateur envoie **e-mail + mot de passe** à `POST /api/login`.
2. Si le compte a la 2FA activée (`two_factor_enabled` en base) et que `LOGIN_SECOND_FACTOR` n’est pas `none`, l’API renvoie `twoFactorRequired: true` et un `sessionId` (pas de JWT encore).
3. Le code est envoyé par **e-mail** (SMTP) ou **SMS** (Twilio), ou affiché dans le **terminal du backend** si ces services ne sont pas configurés.
4. `POST /api/login/verify` avec `{ "sessionId", "code" }` renvoie le **JWT** et l’**utilisateur** en cas de succès.
5. Renvoi de code : `POST /api/login/resend` avec `{ "sessionId" }` (cooldown entre renvois).

**Désactiver le second facteur pour tous les flux mot de passe :** `LOGIN_SECOND_FACTOR=none`.

**Tests / automatisation (hors production) :** avec `DEV_EXPOSE_2FA_CODE=true` dans `backend/.env`, la réponse de `POST /api/login` peut inclure `devCode` — **à ne jamais activer en production**.

---

## Tests

### Commandes principales

| Commande | Contenu |
|----------|---------|
| `npm test` | Tests unitaires frontend (**Vitest**) + tests backend (**Node test runner**, fichiers `backend/test/*.test.js`) |
| `npm run test:unit` | Uniquement le frontend (`src/**/*.test.ts`) |
| `npm run test:backend:node` | Uniquement le backend |
| `npm run test:security` | `npm test` puis `npm audit` (racine + `backend`) |

Les tests frontend couvrent notamment le **parsing des réponses de connexion** (`src/lib/authLoginResult.test.ts`, `src/lib/apiBase.test.ts`). Les tests backend listés dans `backend/package.json` s’exécutent lorsque des fichiers `*.test.js` sont présents dans `backend/test/` (sinon le rapport indique **0 tests**, ce qui est attendu tant qu’aucun fichier n’est ajouté).

### Vérifications manuelles 2FA

- Sans SMTP : lancer le backend et regarder la console pour le code après `POST /api/login`.
- Avec `DEV_EXPOSE_2FA_CODE=true` : récupérer `devCode` dans la réponse JSON (dev uniquement).

### Observabilité (logs type SIEM)

1. Démarrer la stack : `docker compose up -d`.
2. Ouvrir Grafana → **Explore** → datasource **Loki** (provisionnée sous `monitoring/grafana/provisioning/`).
3. Requêtes **LogQL** du type `{container="socialapp_grafana"}` ou autre label fourni par Promtail selon vos conteneurs.

Pour corréler avec l’activité applicative, les requêtes HTTP sont aussi enregistrées en mémoire côté admin (middleware `httpRequestLogger`, tampon consultable via l’API d’administration si exposée dans votre déploiement).

---

## Documentation complémentaire

- [`backend/README.md`](backend/README.md) — API et variables
- [`backend/SECURITY.md`](backend/SECURITY.md) — secrets, CORS, comptes admin
- [`Docs/AUTH_2FA.md`](Docs/AUTH_2FA.md) — 2FA e-mail
- [`FRONTEND.md`](FRONTEND.md) — frontend

---

## Projet d’origine (maquette)

Maquette Figma de référence : [Site inspiré d’Instagram et Discord](https://www.figma.com/design/pZJisizk81SDafwWuXcHmq/Site-inspir%C3%A9-d'Instagram-et-Discord).
