# Cahier des Charges

## SauccisApp - Plateforme Sociale Inspirée d'Instagram et Discord

> **Note de version** : ce document a été mis à jour pour refléter **ce qui a réellement été réalisé**. La stack effective est **React + Node.js (Express) + MySQL + WebSocket (ws)**, et non une stack Symfony/PHP/Mercure. Les appels temps réel utilisent **WebRTC natif** (signalisation via WebSocket), sans bibliothèque PeerJS.

---

## Table des Matières

1. [Présentation du Projet](#1-présentation-du-projet)
2. [Contexte et Objectifs](#2-contexte-et-objectifs)
3. [Spécifications Fonctionnelles](#3-spécifications-fonctionnelles)
4. [Spécifications Techniques](#4-spécifications-techniques)
5. [Architecture du Système](#5-architecture-du-système)
6. [Modèle de Données](#6-modèle-de-données)
7. [Sécurité](#7-sécurité)
8. [Observabilité (logs type SIEM)](#8-observabilité-logs-type-siem)
9. [Déploiement](#9-déploiement)
10. [État de Réalisation](#10-état-de-réalisation)
11. [Annexes](#11-annexes)

---

## 1. Présentation du Projet

### 1.1 Titre du Projet

**SauccisApp** — Plateforme sociale hybride combinant le partage de contenu (style Instagram) et la communication en temps réel (style Discord).

### 1.2 Description Générale

SauccisApp est une application web moderne permettant aux utilisateurs de :

- Partager des publications avec images et légendes (fil d'actualité, likes, sauvegardes, commentaires)
- Communiquer via des serveurs et salons textuels et vocaux (style Discord)
- Échanger en messages directs (DM) et gérer une liste d'amis
- Passer des appels vocaux/vidéo avec partage d'écran (WebRTC)
- Personnaliser leur profil (avatar, biographie, fond d'écran)

### 1.3 Public Cible

- Utilisateurs de réseaux sociaux
- Communautés en ligne souhaitant un espace de partage et d'échange
- Groupes d'amis

---

## 2. Contexte et Objectifs

### 2.1 Contexte

Projet développé dans le cadre d'un projet de fin d'études. L'application combine les fonctionnalités de deux types de plateformes (partage d'images + messagerie communautaire) au sein d'une seule interface web responsive.

### 2.2 Objectifs Principaux

| Objectif | Description | État |
|----------|-------------|------|
| **Partage de contenu** | Publier des images avec légendes, liker, sauvegarder, commenter | ✅ Réalisé |
| **Messagerie** | Serveurs, salons textuels, messages directs | ✅ Réalisé |
| **Communautés** | Créer/gérer des serveurs, rôles, membres | ✅ Réalisé |
| **Communication vocale** | Appels audio/vidéo + partage d'écran (WebRTC) | ✅ Réalisé |
| **Sécurité** | JWT, double authentification, verrouillage de compte, vérification e-mail | ✅ Réalisé |
| **Administration** | Tableau de bord admin (utilisateurs, contenus, journaux) | ✅ Réalisé |

### 2.3 Périmètre du Projet

#### Inclus (et réalisé)

- Authentification (inscription, connexion, déconnexion) avec JWT
- Double authentification (2FA) par e-mail ou SMS, activable par utilisateur
- Vérification de l'adresse e-mail à l'inscription
- Verrouillage du compte après plusieurs échecs + réactivation par lien e-mail
- Fil d'actualité (publications, likes, sauvegardes, commentaires)
- Serveurs, salons textuels et vocaux, membres et rôles
- Messages de salon + messages directs (DM) + amis
- Appels vocaux/vidéo et partage d'écran (WebRTC)
- Profil (avatar, bio, fond d'écran personnalisé image)
- Interface d'administration
- Observabilité (Grafana + Loki + Promtail)

#### Hors périmètre (v1)

- Application mobile native
- Système de monétisation
- Intelligence artificielle
- Stories éphémères

---

## 3. Spécifications Fonctionnelles

### 3.1 Module Authentification

- Inscription : nom d'utilisateur + e-mail + mot de passe (+ téléphone si 2FA SMS).
- Connexion : e-mail + mot de passe → JWT, ou étape 2FA si activée.
- Déconnexion : suppression de la session (sessionStorage).
- Vérification e-mail : lien envoyé à l'inscription ; connexion bloquée tant que l'e-mail n'est pas confirmé.
- Verrouillage : après N échecs de mot de passe, compte verrouillé ; réactivation via lien e-mail.

**Règles métier (implémentées) :**

- E-mail unique dans le système.
- **Mot de passe** : minimum **7 caractères**, avec au moins **1 majuscule, 1 minuscule, 1 chiffre, 1 caractère spécial** (voir `src/lib/passwordValidation.ts` et `backend/middleware/auth.js`).
- Téléphone unique (normalisé au format international) — obligatoire si `LOGIN_SECOND_FACTOR=sms`.

**Double authentification (2FA) :**

- Variable serveur `LOGIN_SECOND_FACTOR` : `sms` | `email` | `none`.
- Activation **par utilisateur** via le champ `two_factor_enabled`.
- Code à 6 chiffres, durée de validité et nombre de tentatives limités.
- Envoi par **SMTP** (e-mail) ou **Twilio** (SMS) ; sans configuration, le code s'affiche dans les logs du backend (dev).

### 3.2 Module Publications (Style Instagram)

| Fonctionnalité | Description | Authentification |
|----------------|-------------|------------------|
| Voir le fil | Afficher les publications | Non requis |
| Créer une publication | Image (upload) + légende | Requis |
| Liker | Aimer une publication | Requis |
| Sauvegarder | Mettre en favoris | Requis |
| Commenter | Ajouter un commentaire | Requis |
| Modifier | Éditer la légende de sa publication | Requis (propriétaire) |
| Supprimer | Retirer sa publication | Requis (propriétaire) |

> Rétention : les publications et messages de plus de **3 mois** sont automatiquement supprimés (nettoyage périodique côté backend).

### 3.3 Module Messages (Style Discord)

#### 3.3.1 Gestion des Serveurs

| Fonctionnalité | Description |
|----------------|-------------|
| Créer un serveur | Nom + icône (image, optionnelle) |
| Supprimer un serveur | Propriétaire (`owner`) uniquement |
| Rejoindre un serveur | Devient membre (`member`) |
| Quitter un serveur | Membre |
| Rôles | `owner`, `admin`, `member` (table `server_user`) |

#### 3.3.2 Gestion des Salons

| Type | Description | Fonctionnalités |
|------|-------------|-----------------|
| **Textuel** (`text`) | Chat écrit | Envoi/lecture de messages |
| **Vocal** (`voice`) | Communication audio/vidéo | Rejoindre, micro, caméra, partage d'écran, limite de participants (`user_limit`) |

#### 3.3.3 Messages Directs (DM) et Amis

- Conversation privée 1-à-1 (table `direct_message`).
- Liste d'amis et demandes en attente (table `friend`, statut `pending`/`accepted`).
- Ajout d'un ami par nom d'utilisateur.

### 3.4 Module Appels (WebRTC)

Appels dans les salons vocaux, avec signalisation via WebSocket (`/ws`) :

- **Microphone** : activer/désactiver.
- **Caméra** : activer/désactiver (vidéo).
- **Partage d'écran** : `getDisplayMedia`.
- **Participants** : liste en temps réel des personnes présentes dans le salon.
- **Quitter** : sortie du salon vocal.

### 3.5 Module Profil

| Élément | Description |
|---------|-------------|
| Avatar | Photo de profil (upload) |
| Nom d'utilisateur | Identifiant public |
| Biographie | Description personnelle |
| Publications | Grille des posts de l'utilisateur |
| Fond d'écran | Image personnalisée (le thème s'adapte à la luminosité du fond) |
| Thème | Clair / sombre |
| Paramètres | Téléphone, activation 2FA |

---

## 4. Spécifications Techniques

### 4.1 Stack Technologique

```
┌──────────────────────────────────────────────────────────────┐
│                        ARCHITECTURE                           │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│   ┌─────────────┐   REST/JSON    ┌──────────────────────┐    │
│   │  FRONTEND   │◄──────────────►│   BACKEND (Node.js)  │    │
│   │  React 18   │                │   Express + ws       │    │
│   │  Vite + TS  │◄──WebSocket───►│   (API + signaling)  │    │
│   └─────────────┘   (/ws)        └──────────┬───────────┘    │
│         ▲                                    │                │
│         │ WebRTC (P2P audio/vidéo/écran)     ▼                │
│         │                          ┌──────────────────┐      │
│         └──── autres clients ───── │   MySQL 8.0      │      │
│                                    └──────────────────┘      │
│                                                              │
│   Observabilité : Grafana + Loki + Promtail (Docker)        │
└──────────────────────────────────────────────────────────────┘
```

### 4.2 Frontend (React)

| Technologie | Version | Usage |
|-------------|---------|-------|
| React | 18.3.1 | Framework UI |
| Vite | 6.3.5 | Build tool / dev server |
| TypeScript | ~5.6 | Typage statique |
| Tailwind CSS | 4.x | Styling |
| Radix UI | - | Composants accessibles (dialog, tabs, avatar…) |
| lucide-react | 0.487.0 | Icônes |
| react-router-dom | 6.28 | Routage (`/feed`, `/messages`, `/profile`, `/admin`) |
| react-hook-form | 7.55 | Formulaires |
| Sonner | 2.0.3 | Notifications toast |

### 4.3 Backend (Node.js / Express)

| Technologie | Version | Usage |
|-------------|---------|-------|
| Node.js | 18+ (ES Modules) | Runtime serveur |
| Express | 4.21 | Serveur HTTP / API REST |
| mysql2 | 3.11 | Accès MySQL (pool de connexions) |
| jsonwebtoken | 9.0 | Authentification JWT |
| bcrypt | 5.1 | Hachage des mots de passe |
| multer | 1.4 | Upload de fichiers (avatars, images) |
| nodemailer | 6.10 | Envoi d'e-mails (2FA, vérification, verrouillage) |
| ws | 8.19 | WebSocket (salons vocaux + signalisation WebRTC) |
| cors, dotenv | - | CORS et variables d'environnement |

> Twilio (optionnel) est utilisé pour l'envoi des codes 2FA par **SMS** (via API HTTP).

### 4.4 Services Docker

Le fichier `docker-compose.yml` orchestre :

| Service | Image | Port | Description |
|---------|-------|------|-------------|
| **mysql** | mysql:8.0 | 3306 | Base de données (schéma via `scripts/init-db.sql`) |
| **phpmyadmin** | phpmyadmin:5 | 8080 | Interface web d'administration de la BDD |
| **grafana** | grafana/grafana:10.4.5 | 3001 | Visualisation des journaux |
| **loki** | grafana/loki:2.9.8 | 3100 | Agrégation des journaux |
| **promtail** | grafana/promtail:2.9.8 | - | Collecte des logs des conteneurs → Loki |

> Le **backend Node** et le **frontend Vite** sont lancés hors Docker (`npm run dev:all`). Ports : frontend **4004**, API **8001**.

### 4.5 Communication Temps Réel

| Fonctionnalité | Technologie |
|----------------|-------------|
| Salons vocaux (présence, participants) | WebSocket (`ws`) |
| Signalisation d'appel (offre/réponse/ICE) | WebSocket (`ws`) |
| Flux audio / vidéo / écran | WebRTC (P2P, `getUserMedia` / `getDisplayMedia`) |
| Fil d'actualité | Rafraîchissement périodique (polling ~20 s) |

---

## 5. Architecture du Système

### 5.1 Architecture Globale

```
                         ┌──────────────────┐
                         │    NAVIGATEUR    │
                         │     (Client)     │
                         └────────┬─────────┘
                    ┌─────────────┼─────────────┐
                    ▼             ▼             ▼
            ┌───────────────┐ ┌──────────┐ ┌───────────┐
            │  HTTP / REST  │ │WebSocket │ │  WebRTC   │
            │    (API)      │ │  (/ws)   │ │   (P2P)   │
            └───────┬───────┘ └────┬─────┘ └───────────┘
                    │              │
                    ▼              ▼
            ┌───────────────────────────────┐
            │      BACKEND NODE / EXPRESS    │
            │  health · setup · auth · users │
            │  upload · friends · servers    │
            │  messages · posts · admin      │
            └───────────────┬───────────────┘
                            ▼
                   ┌───────────────────┐
                   │      MySQL        │
                   │    Database       │
                   └───────────────────┘
```

### 5.2 Structure des Dossiers

#### Frontend (`src/`)

```
src/
├── pages/               # Écrans par route (FeedPage, MessagesPage, ProfilePage, AdminPage…)
├── components/
│   ├── feed/            # Feed, PostCard, CreatePost, commentaires
│   ├── messages/        # Vue Discord, serveurs, salons, chat, FriendsPanel
│   ├── calls/           # VoiceCallView (WebRTC audio/vidéo/écran)
│   ├── profile/         # Profil, paramètres
│   ├── admin/           # AdminDashboard
│   ├── auth/            # Login / inscription
│   ├── layout/          # AppLayout, ThemeToggle
│   ├── common/          # Composants partagés
│   └── ui/              # Composants UI (Radix + Tailwind)
├── contexts/            # AuthContext (utilisateur, token, login/logout)
├── hooks/               # useFeedPosts, etc.
├── services/            # api, feed, upload, storage
├── lib/                 # backgroundLuminance, passwordValidation, wsUrl, apiBase…
├── config/             # api (URL), routes (path ↔ vue)
├── types/               # Types TypeScript partagés
└── App.tsx              # Routes + fond personnalisé + modale de connexion
```

#### Backend (`backend/`)

```
backend/
├── server.js            # Express + WebSocket, monte les routes /api/*
├── config.js            # BDD (pool MySQL), JWT, 2FA, SMTP, Twilio, ports
├── bootstrap.js         # Migrations auto (colonnes/tables) + rétention 3 mois
├── websocket.js         # Salons vocaux + signalisation WebRTC
├── middleware/          # auth (JWT), validation, logger HTTP
├── routes/              # health, setup, auth, users, upload, friends,
│                        #   servers, messages, posts, admin
└── util/                # mail, sms, format, phoneNormalize, loginChallenge…
```

### 5.3 Principaux points d'API (`/api`)

| Domaine | Endpoints (extraits) |
|---------|----------------------|
| Santé / setup | `GET /health`, `POST /setup/create-admin` |
| Auth | `POST /register`, `POST /login`, `POST /login/verify`, `POST /login/resend`, `GET /verify-email` |
| Profil | `GET/PUT /me`, `GET /users/:id`, `GET /profile/:username` |
| Upload | `POST /upload` |
| Publications | `GET/POST /posts`, `PUT/DELETE /posts/:id`, like/save, commentaires |
| Serveurs / salons | `GET/POST /servers`, membres, `channels` |
| Messages | `GET/POST /channels/:id/messages` |
| Amis / DM | `/friends…`, `/dm…` |
| Administration | `/admin` (utilisateurs, publications, messages, journaux) |

---

## 6. Modèle de Données

### 6.1 Schéma relationnel

```
user ──1:N──► post ──1:N──► comment
  │            │
  │            ├──N:N (post_like)
  │            └──N:N (post_save)
  │
  ├──1:N──► server ──1:N──► channel ──1:N──► message
  │            └──N:N (server_user, rôle)
  │
  ├──N:N──► user (friend : from/to, statut)
  └──1:N──► direct_message (sender / receiver)
```

Les tables sont créées par `scripts/init-db.sql` (chargé au premier démarrage du conteneur MySQL) et complétées par les migrations automatiques du backend (`bootstrap.js`).

### 6.2 Dictionnaire de Données (principales tables)

#### Table `user`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| id | INT | PK, AUTO_INCREMENT | Identifiant |
| username | VARCHAR(100) | NOT NULL | Nom d'utilisateur |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Adresse e-mail |
| password_hash | VARCHAR(255) | NOT NULL | Mot de passe haché (bcrypt) |
| phone | VARCHAR(32) | UNIQUE, NULL | Téléphone (2FA SMS) |
| avatar_url | VARCHAR(500) | NULL | Avatar |
| bio | TEXT | NULL | Biographie |
| role | VARCHAR(10) | DEFAULT 'user' | `user` / `admin` |
| background_preference | VARCHAR(500) | NULL | Fond d'écran (URL image) |
| two_factor_enabled | TINYINT(1) | DEFAULT 0 | 2FA activée |
| failed_login_attempts | INT | DEFAULT 0 | Échecs de connexion |
| locked_until | DATETIME | NULL | Verrouillage jusqu'à |
| unlock_token / unlock_token_expires | VARCHAR/DATETIME | NULL | Réactivation par e-mail |
| email_verified | TINYINT(1) | DEFAULT 0 | E-mail confirmé |
| email_verification_token / _expires | VARCHAR/DATETIME | NULL | Lien de confirmation |
| created_at / updated_at | DATETIME | - | Dates |

#### Table `post`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| id | INT | PK, AUTO_INCREMENT | Identifiant |
| user_id | INT | FK → user | Auteur |
| image_url | VARCHAR(500) | NULL | Image (publications sans photo possibles) |
| caption | TEXT | NULL | Légende |
| likes_count / comments_count | INT | DEFAULT 0 | Compteurs |
| created_at | DATETIME | NOT NULL | Date de création |

#### Autres tables

- **comment** (`id`, `post_id` FK, `user_id` FK, `content`, `created_at`)
- **post_like** / **post_save** (`user_id` FK, `post_id` FK, PK composite)
- **server** (`id`, `name`, `icon_url`, `owner_id` FK, `created_at`)
- **server_user** (`server_id` FK, `user_id` FK, `role`, `joined_at`, PK composite)
- **channel** (`id`, `server_id` FK, `name`, `type` ENUM `text`/`voice`, `user_limit`, `created_at`)
- **message** (`id`, `channel_id` FK, `user_id` FK, `content`, `image_url`, `created_at`)
- **friend** (`from_user_id` FK, `to_user_id` FK, `status` ENUM `pending`/`accepted`, PK composite)
- **direct_message** (`id`, `sender_id` FK, `receiver_id` FK, `content`, `created_at`, index de pagination)

---

## 7. Sécurité

| Mesure | Implémentation |
|--------|----------------|
| Authentification | JWT (durée 7 j par défaut) |
| Mots de passe | Hachage **bcrypt** ; règles fortes (7+ car., maj/min/chiffre/spécial) |
| Double authentification | Code e-mail (SMTP) ou SMS (Twilio), activable par utilisateur |
| Vérification e-mail | Confirmation obligatoire avant connexion |
| Verrouillage de compte | Après N échecs, blocage temporaire + réactivation par lien e-mail |
| CORS | Restreint à `FRONTEND_URL` |
| En-têtes | `Referrer-Policy: strict-origin-when-cross-origin` |
| Uploads | Taille maximale limitée (Multer), stockés sur disque (BDD ne stocke que le chemin) |
| Journalisation | Middleware de log des requêtes HTTP (consultable côté admin) |
| Rétention | Suppression automatique des posts/messages > 3 mois |
| Secrets | `JWT_SECRET` ≥ 32 caractères imposé en production |

---

## 8. Observabilité (logs type SIEM)

La pile **Grafana + Loki + Promtail** (Docker) centralise les journaux des conteneurs pour faciliter la recherche et la corrélation (approche inspirée d'un SIEM, sans en être une plateforme complète).

- **Grafana** : http://localhost:3001 (Explore → source **Loki**, requêtes LogQL).
- **Loki** : agrégation des logs (port 3100).
- **Promtail** : collecte les logs des conteneurs Docker et les envoie à Loki.

---

## 9. Déploiement

| Où | Rôle | À configurer |
|----|------|--------------|
| **Netlify** | Frontend (build `dist`, SPA) | `VITE_API_URL` = URL de l'API (terminée par `/api`) |
| **Railway / Render / VPS** | Backend Node + MySQL | `FRONTEND_URL`, variables BDD, `JWT_SECRET`, SMTP/Twilio |

Détails : voir [`Docs/DEPLOI.md`](DEPLOI.md) et [`Docs/GUIDE_INSTALLATION.md`](GUIDE_INSTALLATION.md).

---

## 10. État de Réalisation

### 10.1 Critères fonctionnels

- [x] Un utilisateur peut s'inscrire et se connecter (avec vérification e-mail)
- [x] Double authentification (e-mail / SMS) activable
- [x] Verrouillage de compte après échecs + réactivation par e-mail
- [x] Créer, modifier, supprimer ses publications
- [x] Liker, sauvegarder et commenter des publications
- [x] Créer et gérer des serveurs, salons et membres
- [x] Envoyer des messages de salon et des messages directs
- [x] Gérer une liste d'amis
- [x] Rejoindre un salon vocal (audio)
- [x] Passer un appel vidéo et partager son écran (WebRTC)
- [x] Gérer son profil (avatar, bio, fond d'écran, thème)
- [x] Interface d'administration

### 10.2 Critères non-fonctionnels

- [x] Application responsive (desktop / mobile)
- [x] Compatibilité navigateurs modernes
- [x] Données utilisateur sécurisées (voir §7)
- [x] Observabilité des journaux (Grafana/Loki)

---

## 11. Annexes

### A. Glossaire

| Terme | Définition |
|-------|------------|
| **JWT** | JSON Web Token — jeton d'authentification |
| **2FA** | Authentification à deux facteurs |
| **WebRTC** | Communication P2P temps réel (audio/vidéo/écran) |
| **WebSocket** | Canal bidirectionnel persistant (ici via la bibliothèque `ws`) |
| **CRUD** | Create, Read, Update, Delete |
| **DM** | Message direct (privé) |
| **SIEM** | Security Information and Event Management (gestion centralisée des journaux) |
| **SPA** | Single Page Application |

### B. Ports par défaut

| Service | Port |
|---------|------|
| Frontend (Vite) | 4004 |
| API (Express) | 8001 |
| MySQL | 3306 |
| phpMyAdmin | 8080 |
| Grafana | 3001 |
| Loki | 3100 |

### C. Documentation liée

- [`README.md`](../README.md) — vue d'ensemble
- [`Docs/GUIDE_INSTALLATION.md`](GUIDE_INSTALLATION.md) — installation et lancement
- [`Docs/DEPLOI.md`](DEPLOI.md) — mise en production
- [`Docs/GUIDE_TROIS_AUTHENTIFICATIONS.md`](GUIDE_TROIS_AUTHENTIFICATIONS.md) — modes d'authentification
- [`FRONTEND.md`](../FRONTEND.md) — architecture frontend
- [`backend/README.md`](../backend/README.md) — API et variables
