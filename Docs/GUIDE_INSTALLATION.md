# Guide d'Installation - SauccisApp avec Docker

Ce guide vous accompagne dans l'installation et la configuration complète de SauccisApp (Frontend + Backend Docker).

## Prérequis

### Logiciels requis
- **Docker Desktop** (https://www.docker.com/products/docker-desktop/)
- **Node.js** 18+ (https://nodejs.org/) - Pour le frontend
- **Git** (optionnel, pour le versioning)

### Vérifier les installations

```bash
# Vérifier Docker
docker --version  # Doit afficher Docker version 24.x.x ou supérieur
docker-compose --version

# Vérifier Node.js
node --version  # Doit afficher v18.x.x ou supérieur
npm --version
```

---

## Étape 1 : Installation du Frontend (React)

### 1.1 Installer les dépendances

```bash
# À la racine du projet
npm install
```

### 1.2 Configuration

Créez un fichier `.env.local` à la racine :

```bash
# Windows (PowerShell)
Copy-Item env.example .env.local

# Linux/Mac
cp env.example .env.local
```

Le contenu par défaut pointe vers l'API Docker :
```env
VITE_API_URL=http://localhost:8000/api
```

### 1.3 Démarrer le serveur de développement

```bash
npm run dev
```

Le frontend sera accessible sur : **http://localhost:4004**

---

## Étape 2 : Configuration du Backend (Docker)

### 2.1 Préparer l'environnement

```bash
# Naviguer vers le dossier backend
cd backend

# Copier le fichier de configuration
# Windows (PowerShell)
Copy-Item env.example .env

# Linux/Mac
cp env.example .env
```

### 2.2 Démarrer les containers Docker

```bash
# Revenir à la racine du projet
cd ..

# Démarrer tous les services
docker-compose up -d
```

Cette commande démarre :
- **PHP-FPM + Symfony** (backend API)
- **Nginx** (serveur web sur le port 8000)
- **MySQL 8.0** (base de données sur le port 3306)
- **Mercure Hub** (temps réel sur le port 3000)
- **phpMyAdmin** (interface BDD sur le port 8080)

### 2.3 Installer les dépendances PHP

```bash
# Entrer dans le container PHP
docker-compose exec php composer install
```

### 2.4 Générer les clés JWT

Les clés JWT sont nécessaires pour l'authentification :

```bash
# Créer le dossier pour les clés (si nécessaire)
docker-compose exec php mkdir -p config/jwt

# Générer la clé privée
docker-compose exec php openssl genpkey -out config/jwt/private.pem -aes256 -algorithm rsa -pkeyopt rsa_keygen_bits:4096 -pass pass:socialapp_jwt_passphrase

# Générer la clé publique
docker-compose exec php openssl pkey -in config/jwt/private.pem -out config/jwt/public.pem -pubout -passin pass:socialapp_jwt_passphrase
```

### 2.5 Créer les tables de la base de données

```bash
# Créer le schéma de base de données
docker-compose exec php php bin/console doctrine:schema:create

# OU exécuter les migrations (si vous en avez)
docker-compose exec php php bin/console doctrine:migrations:migrate --no-interaction
```

---

## Étape 3 : Activer la connexion API dans le Frontend

Par défaut, le frontend utilise le mode "local" (localStorage) pour fonctionner sans backend.

Pour activer la connexion à l'API Docker :

1. Ouvrez `src/components/AuthContext.tsx`
2. Changez la ligne 5 :

```typescript
// Avant (mode local)
const AUTH_MODE: 'api' | 'local' = 'local';

// Après (mode API)
const AUTH_MODE: 'api' | 'local' = 'api';
```

---

## Étape 4 : Tester l'installation

### 4.1 Vérifier que les containers sont actifs

```bash
docker-compose ps
```

Vous devriez voir tous les services en état "Up" :
```
NAME                  STATUS
socialapp_nginx       Up
socialapp_php         Up
socialapp_mysql       Up
socialapp_mercure     Up
socialapp_phpmyadmin  Up
```

### 4.2 Tester l'API

```bash
# Test de l'inscription
curl -X POST http://localhost:8000/api/register \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "email": "test@example.com", "password": "password123"}'
```

Réponse attendue :
```json
{
  "success": true,
  "message": "Compte créé avec succès",
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com"
  },
  "token": "eyJ0eXAiOiJKV1QiLCJhbGci..."
}
```

### 4.3 Tester le Frontend

1. Ouvrez http://localhost:4004
2. Cliquez sur "Connexion"
3. Allez dans l'onglet "Inscription"
4. Créez un compte
5. Vous devriez être connecté automatiquement

### 4.4 Accéder à phpMyAdmin

Ouvrez http://localhost:8080 pour gérer la base de données visuellement.

---

## Architecture Docker

```
┌─────────────────────────────────────────────────────────────┐
│                     ARCHITECTURE DOCKER                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐         ┌────────────────────────────┐    │
│  │   FRONTEND   │   API   │      DOCKER COMPOSE        │    │
│  │    React     │◄───────►│                            │    │
│  │   :4004      │         │  ┌────────┐  ┌─────────┐   │    │
│  └──────────────┘         │  │ Nginx  │◄─│ PHP-FPM │   │    │
│                           │  │ :8000  │  │ Symfony │   │    │
│                           │  └────────┘  └────┬────┘   │    │
│                           │                   │        │    │
│                           │  ┌────────────────▼─────┐  │    │
│                           │  │     MySQL :3306      │  │    │
│                           │  └──────────────────────┘  │    │
│                           │                            │    │
│                           │  ┌──────────────────────┐  │    │
│                           │  │  Mercure Hub :3000   │  │    │
│                           │  │  (Temps réel)        │  │    │
│                           │  └──────────────────────┘  │    │
│                           │                            │    │
│                           │  ┌──────────────────────┐  │    │
│                           │  │ phpMyAdmin :8080     │  │    │
│                           │  └──────────────────────┘  │    │
│                           └────────────────────────────┘    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Commandes Docker Utiles

### Gestion des containers

```bash
# Démarrer les services
docker-compose up -d

# Arrêter les services
docker-compose down

# Voir les logs
docker-compose logs -f

# Logs d'un service spécifique
docker-compose logs -f php

# Reconstruire les images
docker-compose build --no-cache

# Redémarrer un service
docker-compose restart php
```

### Commandes Symfony (dans le container)

```bash
# Entrer dans le container PHP
docker-compose exec php bash

# Ou exécuter directement des commandes
docker-compose exec php php bin/console cache:clear
docker-compose exec php php bin/console doctrine:schema:update --force
docker-compose exec php php bin/console make:entity
docker-compose exec php php bin/console doctrine:migrations:migrate
```

### Base de données

```bash
# Créer la base de données
docker-compose exec php php bin/console doctrine:database:create

# Supprimer la base de données
docker-compose exec php php bin/console doctrine:database:drop --force

# Mettre à jour le schéma
docker-compose exec php php bin/console doctrine:schema:update --force
```

---

## Résolution des Problèmes

### Les containers ne démarrent pas

1. Vérifiez que Docker Desktop est lancé
2. Vérifiez les logs : `docker-compose logs`
3. Essayez de reconstruire : `docker-compose build --no-cache`

### Erreur de connexion à MySQL

1. Attendez que MySQL soit complètement démarré (peut prendre 30 secondes)
2. Vérifiez les logs MySQL : `docker-compose logs mysql`
3. Vérifiez le `DATABASE_URL` dans `backend/.env`

### Erreur CORS

1. Vérifiez que Nginx est bien configuré
2. Vérifiez le fichier `backend/config/packages/nelmio_cors.yaml`
3. Assurez-vous que l'origine `http://localhost:4004` est autorisée

### Erreur JWT

1. Vérifiez que les clés sont générées dans `backend/config/jwt/`
2. Vérifiez que la passphrase correspond à celle dans `.env`
3. Régénérez les clés si nécessaire

### Le frontend ne se connecte pas au backend

1. Vérifiez que `AUTH_MODE` est sur `'api'` dans `AuthContext.tsx`
2. Vérifiez que le backend est accessible : `curl http://localhost:8000/api/posts`
3. Vérifiez les logs du container PHP

### Port déjà utilisé

Si un port est déjà utilisé, modifiez-le dans `docker-compose.yml` :
```yaml
ports:
  - "8001:80"  # Utiliser 8001 au lieu de 8000
```

---

## Endpoints API Disponibles

### Authentification

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| POST | `/api/register` | Inscription | Non |
| POST | `/api/login` | Connexion | Non |
| GET | `/api/me` | Profil utilisateur | Oui |
| PUT | `/api/me` | Modifier profil | Oui |

### Publications

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/posts` | Liste des publications | Non |
| GET | `/api/posts/{id}` | Détail d'une publication | Non |
| POST | `/api/posts` | Créer une publication | Oui |
| PUT | `/api/posts/{id}` | Modifier une publication | Oui |
| DELETE | `/api/posts/{id}` | Supprimer une publication | Oui |
| GET | `/api/posts/user/{userId}` | Publications d'un utilisateur | Non |

### Likes

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| POST | `/api/posts/{id}/like` | Liker | Oui |
| DELETE | `/api/posts/{id}/unlike` | Unliker | Oui |
| POST | `/api/posts/{id}/toggle-like` | Toggle like | Oui |

### Sauvegardes

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| POST | `/api/posts/{id}/save` | Sauvegarder | Oui |
| DELETE | `/api/posts/{id}/unsave` | Retirer sauvegarde | Oui |
| POST | `/api/posts/{id}/toggle-save` | Toggle sauvegarde | Oui |
| GET | `/api/saved` | Publications sauvegardées | Oui |

### Commentaires

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/posts/{id}/comments` | Liste des commentaires | Non |
| POST | `/api/posts/{id}/comments` | Ajouter un commentaire | Oui |
| DELETE | `/api/posts/{id}/comments/{commentId}` | Supprimer | Oui |

### Utilisateurs

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/users/{id}` | Profil utilisateur | Non |
| GET | `/api/users/search?q=...` | Recherche | Oui |

### Serveurs (Discord-like)

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/servers` | Mes serveurs | Oui |
| GET | `/api/servers/{id}` | Détail serveur + salons | Oui |
| POST | `/api/servers` | Créer un serveur | Oui |
| PUT | `/api/servers/{id}` | Modifier un serveur | Oui (admin) |
| DELETE | `/api/servers/{id}` | Supprimer un serveur | Oui (owner) |
| POST | `/api/servers/join/{code}` | Rejoindre via invitation | Oui |
| POST | `/api/servers/{id}/leave` | Quitter le serveur | Oui |
| GET | `/api/servers/{id}/members` | Liste des membres | Oui |
| POST | `/api/servers/{id}/invite-code` | Régénérer code invitation | Oui (admin) |

### Salons

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/servers/{id}/channels` | Liste des salons | Oui |
| POST | `/api/servers/{id}/channels` | Créer un salon | Oui (admin) |
| PUT | `/api/servers/{id}/channels/{channelId}` | Modifier un salon | Oui (admin) |
| DELETE | `/api/servers/{id}/channels/{channelId}` | Supprimer un salon | Oui (admin) |

### Messages (Salons)

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/channels/{id}/messages` | Messages du salon | Oui |
| POST | `/api/channels/{id}/messages` | Envoyer un message | Oui |
| PUT | `/api/channels/{id}/messages/{msgId}` | Modifier un message | Oui (auteur) |
| DELETE | `/api/channels/{id}/messages/{msgId}` | Supprimer un message | Oui (auteur/modo) |
| POST | `/api/channels/{id}/messages/typing` | Indicateur "en train d'écrire" | Oui |

### Messages Directs (DM)

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/dm/conversations` | Liste des conversations | Oui |
| GET | `/api/dm/users/{userId}` | Messages avec un utilisateur | Oui |
| POST | `/api/dm/users/{userId}` | Envoyer un DM | Oui |
| PUT | `/api/dm/{messageId}` | Modifier un DM | Oui (auteur) |
| DELETE | `/api/dm/{messageId}` | Supprimer un DM | Oui (auteur) |
| POST | `/api/dm/users/{userId}/read` | Marquer comme lus | Oui |
| GET | `/api/dm/unread` | Nombre de messages non lus | Oui |
| POST | `/api/dm/users/{userId}/typing` | Indicateur "en train d'écrire" | Oui |

### Mercure (Temps Réel)

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/mercure/token` | Obtenir un token Mercure | Oui |
| GET | `/api/mercure/hub` | URL du hub Mercure | Non |

---

## Configuration Mercure (Temps Réel)

### Fonctionnement

Mercure permet la communication temps réel via Server-Sent Events (SSE) :

1. Le frontend récupère un token JWT via `/api/mercure/token`
2. Il s'abonne aux topics sur `http://localhost:3000/.well-known/mercure`
3. Quand un message est envoyé via l'API, Mercure le diffuse aux abonnés

### Topics disponibles

| Topic | Description |
|-------|-------------|
| `channel/{id}/messages` | Nouveaux messages dans un salon |
| `channel/{id}/typing` | Indicateurs de frappe dans un salon |
| `channel/{id}/voice` | Événements du salon vocal |
| `user/{id}/dm` | Messages directs reçus |
| `user/{id}/dm/typing` | Indicateur de frappe DM |
| `user/{id}/notifications` | Notifications utilisateur |
| `presence` | Statut de connexion des utilisateurs |

### Types d'événements

```typescript
// Nouveau message dans un salon
{
  type: 'new_message',
  data: { id, channelId, author, content, ... },
  channelId: number
}

// Nouveau DM
{
  type: 'new_dm',
  data: { id, sender, receiver, content, ... },
  conversationKey: string
}

// Indicateur de frappe
{
  type: 'typing',
  data: { userId, username, isTyping }
}
```

### Utilisation dans le Frontend

```typescript
import { useMercure, useChannelChat, useDirectChat } from './hooks';

// Connexion automatique via MercureProvider
function App() {
  return (
    <MercureProvider>
      <ChatComponent />
    </MercureProvider>
  );
}

// Utilisation dans un composant
function ChatComponent() {
  const { mercure } = useMercureContext();
  const { messages, send, typing } = useChannelChat(channelId, mercure);
  
  // Les messages sont automatiquement mis à jour en temps réel
}
```

---

## Prochaines Étapes

Après avoir terminé cette configuration (Phases 1, 2, 3 & 4), la prochaine phase sera :

- **Phase 5** : Appels vidéo (WebRTC) - Audio, Vidéo, Partage d'écran

---

**Bonne installation ! 🚀🐳**
