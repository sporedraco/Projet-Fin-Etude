# Guide d'installation — SauccisApp

Ce guide explique, étape par étape, comment **installer et ouvrir le site** en local.

**Stack réelle du projet :**

- **Frontend** : React + Vite (port **4004**)
- **Backend** : Node.js + Express + WebSocket (port **8001**)
- **Base de données** : MySQL 8
- **Observabilité (optionnel)** : Grafana + Loki + Promtail via Docker

> Il n'y a **pas** de PHP/Symfony, ni de Mercure, ni de phpMyAdmin fournis par le projet. Si vous avez lu ça dans une ancienne doc, ignorez-le.

---

## 1. Prérequis

| Outil | Version | Rôle |
|-------|---------|------|
| **Node.js** | 18 ou + | Frontend et backend |
| **npm** | fourni avec Node | Installation des dépendances |
| **MySQL** | 8 ou + | Base de données |
| **Docker** | optionnel | Uniquement pour Grafana/Loki (monitoring) |

Vérifier que tout est installé :

```bash
node --version   # v18.x ou supérieur
npm --version
mysql --version
```

---

## 2. Installer les dépendances

À la **racine** du projet, puis dans le dossier **backend** :

```bash
npm install
npm install --prefix backend
```

---

## 3. Préparer la base de données MySQL

Le backend se connecte à une base MySQL. Par défaut (voir `backend/.env.example`) :

| Paramètre | Valeur par défaut |
|-----------|-------------------|
| Host | `localhost` |
| Port | `3306` |
| Utilisateur | `socialapp` |
| Mot de passe | `socialapp` |
| Base | `socialapp` |

Créez la base et l'utilisateur, par exemple avec le client MySQL :

```sql
CREATE DATABASE socialapp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'socialapp'@'localhost' IDENTIFIED BY 'socialapp';
GRANT ALL PRIVILEGES ON socialapp.* TO 'socialapp'@'localhost';
FLUSH PRIVILEGES;
```

> Au démarrage, le backend applique des **migrations automatiques** : il crée les tables `channel` et `friend` et ajoute les colonnes manquantes. Les tables principales (`user`, `post`, `server`, `comment`, etc.) doivent exister au préalable dans la base.

---

## 4. Fichiers de configuration (`.env`)

### Backend — `backend/.env`

Copiez le modèle fourni, puis ajustez si besoin :

```powershell
# Windows (PowerShell)
Copy-Item backend\.env.example backend\.env
```

```bash
# Linux / macOS
cp backend/.env.example backend/.env
```

Variables importantes :

| Variable | Rôle | Défaut |
|----------|------|--------|
| `PORT` | Port de l'API | `8001` |
| `FRONTEND_URL` | Origine autorisée (CORS) | `http://localhost:4004` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Connexion MySQL | voir étape 3 |
| `JWT_SECRET` | Signature des jetons | à changer en production |
| `LOGIN_SECOND_FACTOR` | `sms` \| `email` \| `none` | `sms` |

> **Astuce dev** : mettez `LOGIN_SECOND_FACTOR=none` pour vous connecter sans code à 6 chiffres. Sinon, sans SMTP/Twilio configuré, le code s'affiche **dans le terminal du backend**.

### Frontend — `.env.local`

Copiez le modèle (l'URL doit se terminer par `/api`) :

```powershell
Copy-Item env.example .env.local
```

```bash
cp env.example .env.local
```

Contenu attendu pour le développement local :

```env
VITE_API_URL=http://localhost:8001/api
```

---

## 5. Ouvrir le site

### Option A — Tout lancer d'un coup (recommandé)

À la racine :

```bash
npm run dev:all
```

Cette commande démarre **le frontend et le backend en même temps**.

### Option B — Lancer séparément (2 terminaux)

```bash
# Terminal 1 : backend (API sur http://localhost:8001)
npm run start --prefix backend

# Terminal 2 : frontend (site sur http://localhost:4004)
npm run dev
```

### Ouvrir dans le navigateur

➡️ **http://localhost:4004**

> Sans backend lancé (ou sans `VITE_API_URL`), le site tourne en **mode démo** (données locales, sans vraie base).

---

## 6. Créer un compte administrateur

Une fois le backend démarré, créez un compte admin via l'endpoint de setup :

```bash
curl -X POST http://localhost:8001/api/setup/create-admin \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"admin@socialapp.local\", \"password\": \"Admin123!\"}"
```

> Le mot de passe doit respecter la règle : au moins 7 caractères, 1 majuscule, 1 minuscule, 1 chiffre, 1 caractère spécial.

---

## 7. (Optionnel) Monitoring Grafana + Loki

Le fichier `docker-compose.yml` à la racine démarre **uniquement** Grafana, Loki et Promtail (pas MySQL) :

```bash
docker compose up -d
```

- **Grafana** : http://localhost:3001 (identifiants par défaut `admin` / `admin`)
- **Loki** : port `3100` (réception des logs)

---

## 8. Problèmes fréquents

| Problème | Solution |
|----------|----------|
| **Port 8001 déjà utilisé** (Windows) | `netstat -ano | findstr :8001` puis `taskkill /PID <PID> /F` |
| **Base de données indisponible** | Vérifiez que MySQL tourne et que `backend/.env` contient les bons identifiants |
| **Le site ne charge aucune donnée** | Vérifiez que le backend est lancé et que `VITE_API_URL` finit par `/api` |
| **Impossible de se connecter (code 2FA)** | Mettez `LOGIN_SECOND_FACTOR=none` en dev, ou lisez le code dans le terminal du backend |
| **Erreur CORS** | `FRONTEND_URL` (backend) doit valoir exactement `http://localhost:4004` |

---

## 9. Récapitulatif express

```bash
# 1. Dépendances
npm install
npm install --prefix backend

# 2. Config
Copy-Item backend\.env.example backend\.env   # (cp sur Linux/Mac)
Copy-Item env.example .env.local

# 3. Base MySQL "socialapp" créée (voir étape 3)

# 4. Lancer
npm run dev:all

# 5. Ouvrir
# http://localhost:4004
```

---

## Documentation liée

- [`README.md`](../README.md) — vue d'ensemble du projet
- [`backend/README.md`](../backend/README.md) — API et variables
- [`Docs/DEPLOI.md`](DEPLOI.md) — mise en production (Netlify + backend)
- [`Docs/GUIDE_TROIS_AUTHENTIFICATIONS.md`](GUIDE_TROIS_AUTHENTIFICATIONS.md) — modes d'authentification
