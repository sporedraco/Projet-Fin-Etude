# Cahier des Charges

## SauccisApp - Plateforme Sociale Inspirée d'Instagram et Discord

---

## Table des Matières

1. [Présentation du Projet](#1-présentation-du-projet)
2. [Contexte et Objectifs](#2-contexte-et-objectifs)
3. [Spécifications Fonctionnelles](#3-spécifications-fonctionnelles)
4. [Spécifications Techniques](#4-spécifications-techniques)
5. [Architecture du Système](#5-architecture-du-système)
6. [Modèle de Données](#6-modèle-de-données)
7. [Diagrammes](#7-diagrammes)
8. [Planning Prévisionnel](#8-planning-prévisionnel)
9. [Contraintes et Risques](#9-contraintes-et-risques)
10. [Livrables](#10-livrables)

---

## 1. Présentation du Projet

### 1.1 Titre du Projet

**SauccisApp** - Plateforme sociale hybride combinant les fonctionnalités de partage de contenu (style Instagram) et de communication en temps réel (style Discord).

### 1.2 Description Générale

SauccisApp est une application web moderne permettant aux utilisateurs de :

- Partager des publications avec images (similaire à Instagram)
- Communiquer via des serveurs et salons (similaire à Discord)
- Effectuer des appels vocaux/vidéo avec partage d'écran

### 1.3 Public Cible

- Utilisateurs de réseaux sociaux (18-35 ans principalement)
- Communautés en ligne souhaitant un espace de partage et d'échange
- Groupes d'amis et professionnels

---

## 2. Contexte et Objectifs

### 2.1 Contexte

Ce projet est développé dans le cadre d'un projet de fin d'études. L'application combine les meilleures fonctionnalités de deux plateformes populaires pour offrir une expérience utilisateur unifiée.

### 2.2 Objectifs Principaux

| Objectif                         | Description                                                     |
| -------------------------------- | --------------------------------------------------------------- |
| **Partage de contenu**     | Permettre aux utilisateurs de publier des images avec légendes |
| **Messagerie temps réel** | Offrir un système de communication instantanée                |
| **Communautés**           | Créer et gérer des serveurs avec salons                       |
| **Communication vocale**   | Permettre les appels audio/vidéo avec partage d'écran         |
| **Sécurité**             | Authentification obligatoire pour les actions sensibles         |

### 2.3 Périmètre du Projet

#### Inclus dans le périmètre

- Système d'authentification (inscription/connexion)
- Fil d'actualité avec publications
- Système de serveurs et salons
- Messagerie directe
- Appels vocaux/vidéo
- Partage d'écran
- Gestion de profil utilisateur

#### Hors périmètre (v1)

- Application mobile native
- Système de monétisation
- Intelligence artificielle
- Stories éphémères

---

## 3. Spécifications Fonctionnelles

### 3.1 Module Authentification

```
┌─────────────────────────────────────────────────────────────┐
│                    AUTHENTIFICATION                         │
├─────────────────────────────────────────────────────────────┤
│ • Inscription avec email/mot de passe/nom d'utilisateur     │
│ • Connexion avec email/mot de passe                         │
│ • Déconnexion                                               │
│ • Récupération de mot de passe (optionnel v2)               │
│ • Session persistante via JWT Token                         │
└─────────────────────────────────────────────────────────────┘
```

**Règles métier :**

- Email unique dans le système
- Mot de passe : minimum 6 caractères
- Nom d'utilisateur : 3-20 caractères, alphanumérique

### 3.2 Module Publications (Style Instagram)

| Fonctionnalité    | Description               | Authentification       |
| ------------------ | ------------------------- | ---------------------- |
| Voir le fil        | Afficher les publications | Non requis             |
| Créer publication | Ajouter image + légende  | Requis                 |
| Liker              | Aimer une publication     | Requis                 |
| Sauvegarder        | Mettre en favoris         | Requis                 |
| Modifier           | Éditer sa publication    | Requis (propriétaire) |
| Supprimer          | Retirer sa publication    | Requis (propriétaire) |
| Signaler           | Reporter un contenu       | Requis                 |
| Commenter          | Ajouter un commentaire    | Requis                 |

### 3.3 Module Messages (Style Discord)

#### 3.3.1 Gestion des Serveurs

| Fonctionnalité     | Description                       |
| ------------------- | --------------------------------- |
| Créer serveur      | Nom + icône (optionnel)          |
| Supprimer serveur   | Propriétaire uniquement          |
| Rejoindre serveur   | Via invitation (v2)               |
| Quitter serveur     | Membre uniquement et Propiétaire |
| Paramètres serveur | Modifier nom/icône               |

#### 3.3.2 Gestion des Salons

| Type              | Description         | Fonctionnalités              |
| ----------------- | ------------------- | ----------------------------- |
| **Textuel** | Chat écrit         | Messages, images, réactions  |
| **Vocal**   | Communication audio | Micro, sourdine, participants |

#### 3.3.3 Messages Directs (DM)

- Conversation privée 1-à-1
- Liste d'amis avec statut (en ligne/absent/hors ligne)
- Historique des conversations

### 3.4 Module Appels

```
┌─────────────────────────────────────────────────────────────┐
│                    FONCTIONNALITÉS APPEL                    │
├─────────────────────────────────────────────────────────────┤
│ Microphone      : Activer/Désactiver                        │
│ Audio           : Activer/Désactiver (sourdine)             │
│ Vidéo           : Activer/Désactiver la caméra              │
│ Partage d'écran : Diffuser son écran                        │
│ Raccrocher      : Quitter l'appel                           │
└─────────────────────────────────────────────────────────────┘
```

### 3.5 Module Profil

| Élément         | Description                     |
| ----------------- | ------------------------------- |
| Avatar            | Photo de profil                 |
| Nom d'utilisateur | Identifiant public              |
| Biographie        | Description personnelle         |
| Publications      | Grille des posts                |
| Sauvegardes       | Posts sauvegardés (privé)     |
| Statistiques      | Abonnés, abonnements, posts    |
| Paramètres       | Confidentialité, notifications |

---

## 4. Spécifications Techniques

### 4.1 Stack Technologique

```
┌─────────────────────────────────────────────────────────────┐
│                      ARCHITECTURE                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ┌─────────────┐         ┌─────────────────────────────┐   │
│   │   FRONTEND  │   API   │      DOCKER COMPOSE         │   │
│   │    React    │◄───────►│  ┌─────────────────────┐    │   │
│   │    Vite     │  REST   │  │   PHP 8.2 + Symfony │    │   │
│   │  TypeScript │         │  │      (Backend)      │    │   │
│   └─────────────┘         │  └──────────┬──────────┘    │   │
│                           │             │               │   │
│                           │  ┌──────────▼──────────┐    │   │
│                           │  │    MySQL 8.0        │    │   │
│                           │  │    (Database)       │    │   │
│                           │  └─────────────────────┘    │   │
│                           │                             │   │
│                           │  ┌─────────────────────┐    │   │
│                           │  │   Mercure Hub       │    │   │
│                           │  │   (Temps réel)      │    │   │
│                           │  └─────────────────────┘    │   │
│                           └─────────────────────────────┘   │
│                                                             │
│   ┌─────────────────────────────────────────────────────┐   │
│   │              APPELS VIDÉO (WebRTC)                  │   │
│   │               PeerJS / SimplePeer                   │   │
│   └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 Frontend (React)

| Technologie     | Version | Usage                  |
| --------------- | ------- | ---------------------- |
| React           | 18.3.1  | Framework UI           |
| Vite            | 6.3.5   | Build tool             |
| TypeScript      | -       | Typage statique        |
| Tailwind CSS    | -       | Styling                |
| Radix UI        | -       | Composants accessibles |
| Lucide React    | 0.487.0 | Icônes                |
| React Hook Form | 7.55.0  | Formulaires            |
| Sonner          | 2.0.3   | Notifications toast    |

### 4.3 Backend (Docker + Symfony)

| Technologie    | Version | Usage                      |
| -------------- | ------- | -------------------------- |
| Docker         | 24+     | Conteneurisation           |
| Docker Compose | 2.x     | Orchestration des services |
| PHP            | 8.2+    | Langage serveur            |
| Symfony        | 6.4 LTS | Framework backend          |
| Doctrine ORM   | -       | Mapping BDD                |
| API Platform   | -       | API REST                   |
| JWT Auth       | -       | Authentification           |
| Mercure        | -       | WebSockets                 |

#### Services Docker

| Container         | Image           | Port | Description         |
| ----------------- | --------------- | ---- | ------------------- |
| **php**     | php:8.2-fpm     | -    | Application Symfony |
| **nginx**   | nginx:alpine    | 8000 | Serveur web         |
| **mysql**   | mysql:8.0       | 3306 | Base de données    |
| **mercure** | dunglas/mercure | 3000 | Hub temps réel     |

### 4.4 Base de Données

| Phase          | Technologie        | Description                              |
| -------------- | ------------------ | ---------------------------------------- |
| Développement | Docker (MySQL 8.0) | Container isolé, portable               |
| Production     | MySQL/MariaDB      | Container Docker ou hébergement dédié |

### 4.5 Communication Temps Réel

| Fonctionnalité      | Technologie            |
| -------------------- | ---------------------- |
| Chat temps réel     | Mercure (SSE)          |
| Notifications        | Mercure                |
| Appels vocaux/vidéo | WebRTC                 |
| Partage d'écran     | WebRTC getDisplayMedia |

---

## 5. Architecture du Système

### 5.1 Architecture Globale

```
                                    ┌──────────────────┐
                                    │    NAVIGATEUR    │
                                    │    (Client)      │
                                    └────────┬─────────┘
                                             │
                    ┌────────────────────────┼────────────────────────┐
                    │                        │                        │
                    ▼                        ▼                        ▼
           ┌───────────────┐       ┌───────────────┐       ┌───────────────┐
           │   HTTP/REST   │       │   WebSocket   │       │    WebRTC     │
           │     (API)     │       │   (Mercure)   │       │   (P2P)       │
           └───────┬───────┘       └───────┬───────┘       └───────────────┘
                   │                       │
                   ▼                       ▼
           ┌───────────────────────────────────────┐
           │            SYMFONY BACKEND            │
           │  ┌─────────┐  ┌─────────┐  ┌───────┐  │
           │  │ Auth    │  │ Posts   │  │ Chat  │  │
           │  │ Service │  │ Service │  │Service│  │
           │  └─────────┘  └─────────┘  └───────┘  │
           └───────────────────┬───────────────────┘
                               │
                               ▼
                    ┌───────────────────┐
                    │      MySQL        │
                    │    Database       │
                    └───────────────────┘
```

### 5.2 Structure des Dossiers

#### Frontend (React)

```
src/
├── components/
│   ├── ui/              # Composants UI réutilisables
│   ├── Feed.tsx         # Fil d'actualité
│   ├── PostCard.tsx     # Carte publication
│   ├── Profile.tsx      # Page profil
│   ├── Login.tsx        # Authentification
│   ├── DiscordView.tsx  # Vue messages
│   ├── ServerList.tsx   # Liste serveurs
│   ├── ChannelSidebar.tsx # Sidebar salons
│   ├── ChatView.tsx     # Zone de chat
│   └── AuthContext.tsx  # Contexte auth
├── hooks/               # Hooks personnalisés
├── services/            # Services API
├── types/               # Types TypeScript
├── styles/              # Styles globaux
└── App.tsx              # Composant racine
```

#### Backend (Symfony)

```
src/
├── Controller/
│   ├── AuthController.php
│   ├── PostController.php
│   ├── ServerController.php
│   ├── ChannelController.php
│   ├── MessageController.php
│   └── UserController.php
├── Entity/
│   ├── User.php
│   ├── Post.php
│   ├── Server.php
│   ├── Channel.php
│   ├── Message.php
│   └── Friend.php
├── Repository/
├── Service/
│   ├── AuthService.php
│   ├── FileUploadService.php
│   └── NotificationService.php
└── EventSubscriber/
```

---

## 6. Modèle de Données

### 6.1 Schéma Entité-Relation (MCD)

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│      USER       │       │      POST       │       │    COMMENT      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │       │ id (PK)         │
│ username        │       │ image_url       │       │ content         │
│ email           │◄──────│ caption         │◄──────│ created_at      │
│ password_hash   │  1:N  │ likes_count     │  1:N  │ user_id (FK)    │
│ avatar_url      │       │ created_at      │       │ post_id (FK)    │
│ bio             │       │ user_id (FK)    │       └─────────────────┘
│ created_at      │       └─────────────────┘
└────────┬────────┘
         │
         │ 1:N
         ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     SERVER      │       │    CHANNEL      │       │    MESSAGE      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │       │ id (PK)         │
│ name            │◄──────│ name            │◄──────│ content         │
│ icon            │  1:N  │ type            │  1:N  │ image_url       │
│ owner_id (FK)   │       │ server_id (FK)  │       │ created_at      │
│ created_at      │       │ created_at      │       │ user_id (FK)    │
└─────────────────┘       └─────────────────┘       │ channel_id (FK) │
                                                    └─────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│   SERVER_USER   │       │     FRIEND      │       │    POST_LIKE    │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ server_id (FK)  │       │ user_id (FK)    │       │ user_id (FK)    │
│ user_id (FK)    │       │ friend_id (FK)  │       │ post_id (FK)    │
│ role            │       │ status          │       │ created_at      │
│ joined_at       │       │ created_at      │       └─────────────────┘
└─────────────────┘       └─────────────────┘

┌─────────────────┐       ┌─────────────────┐
│   POST_SAVE     │       │  DIRECT_MSG     │
├─────────────────┤       ├─────────────────┤
│ user_id (FK)    │       │ id (PK)         │
│ post_id (FK)    │       │ sender_id (FK)  │
│ created_at      │       │ receiver_id(FK) │
└─────────────────┘       │ content         │
                          │ created_at      │
                          └─────────────────┘
```

### 6.2 Dictionnaire de Données

#### Table USER

| Champ         | Type         | Contraintes        | Description          |
| ------------- | ------------ | ------------------ | -------------------- |
| id            | INT          | PK, AUTO_INCREMENT | Identifiant unique   |
| username      | VARCHAR(50)  | UNIQUE, NOT NULL   | Nom d'utilisateur    |
| email         | VARCHAR(255) | UNIQUE, NOT NULL   | Adresse email        |
| password_hash | VARCHAR(255) | NOT NULL           | Mot de passe hashé  |
| avatar_url    | VARCHAR(500) | NULL               | URL de l'avatar      |
| bio           | TEXT         | NULL               | Biographie           |
| created_at    | DATETIME     | NOT NULL           | Date de création    |
| updated_at    | DATETIME     | NOT NULL           | Date de modification |

#### Table POST

| Champ          | Type         | Contraintes        | Description              |
| -------------- | ------------ | ------------------ | ------------------------ |
| id             | INT          | PK, AUTO_INCREMENT | Identifiant unique       |
| user_id        | INT          | FK → USER         | Auteur du post           |
| image_url      | VARCHAR(500) | NOT NULL           | URL de l'image           |
| caption        | TEXT         | NULL               | Légende                 |
| likes_count    | INT          | DEFAULT 0          | Compteur de likes        |
| comments_count | INT          | DEFAULT 0          | Compteur de commentaires |
| created_at     | DATETIME     | NOT NULL           | Date de création        |

#### Table SERVER

| Champ      | Type         | Contraintes        | Description        |
| ---------- | ------------ | ------------------ | ------------------ |
| id         | INT          | PK, AUTO_INCREMENT | Identifiant unique |
| name       | VARCHAR(100) | NOT NULL           | Nom du serveur     |
| icon       | VARCHAR(10)  | NOT NULL           | Emoji icône       |
| owner_id   | INT          | FK → USER         | Propriétaire      |
| created_at | DATETIME     | NOT NULL           | Date de création  |

#### Table CHANNEL

| Champ      | Type         | Contraintes        | Description        |
| ---------- | ------------ | ------------------ | ------------------ |
| id         | INT          | PK, AUTO_INCREMENT | Identifiant unique |
| server_id  | INT          | FK → SERVER       | Serveur parent     |
| name       | VARCHAR(100) | NOT NULL           | Nom du salon       |
| type       | ENUM         | 'text', 'voice'    | Type de salon      |
| created_at | DATETIME     | NOT NULL           | Date de création  |

#### Table MESSAGE

| Champ      | Type         | Contraintes        | Description        |
| ---------- | ------------ | ------------------ | ------------------ |
| id         | INT          | PK, AUTO_INCREMENT | Identifiant unique |
| channel_id | INT          | FK → CHANNEL      | Salon parent       |
| user_id    | INT          | FK → USER         | Auteur             |
| content    | TEXT         | NOT NULL           | Contenu du message |
| image_url  | VARCHAR(500) | NULL               | Image jointe       |
| created_at | DATETIME     | NOT NULL           | Date d'envoi       |

---

## 7. Diagrammes

### 7.1 Diagramme de Cas d'Utilisation

```
                              ┌────────────────────────────────────────┐
                              │            SOCIALAPP                   │
                              │                                        │
    ┌─────────┐               │  ┌─────────────────────────────────┐   │
    │Visiteur │───────────────┼─►│ Voir le fil d'actualité         │   │
    └─────────┘               │  └─────────────────────────────────┘   │
         │                    │                                        │
         │                    │  ┌─────────────────────────────────┐   │
         │ <<include>>        │  │ S'inscrire                      │   │
         ├────────────────────┼─►│                                 │   │
         │                    │  └─────────────────────────────────┘   │
         │                    │                                        │
         │                    │  ┌─────────────────────────────────┐   │
         └────────────────────┼─►│ Se connecter                    │   │
                              │  └─────────────────────────────────┘   │
                              │                                        │
    ┌─────────┐               │  ┌─────────────────────────────────┐   │
    │Utilisat-│───────────────┼─►│ Créer une publication           │   │
    │eur      │               │  └─────────────────────────────────┘   │
    │Connecté │               │                                        │
    └─────────┘               │  ┌─────────────────────────────────┐   │
         │                    │  │ Liker/Sauvegarder un post       │   │
         ├────────────────────┼─►│                                 │   │
         │                    │  └─────────────────────────────────┘   │
         │                    │                                        │
         │                    │  ┌─────────────────────────────────┐   │
         ├────────────────────┼─►│ Créer/Gérer un serveur          │   │
         │                    │  └─────────────────────────────────┘   │
         │                    │                                        │
         │                    │  ┌─────────────────────────────────┐   │
         ├────────────────────┼─►│ Envoyer des messages            │   │
         │                    │  └─────────────────────────────────┘   │
         │                    │                                        │
         │                    │  ┌─────────────────────────────────┐   │
         ├────────────────────┼─►│ Rejoindre un salon vocal        │   │
         │                    │  └─────────────────────────────────┘   │
         │                    │                                        │
         │                    │  ┌─────────────────────────────────┐   │
         ├────────────────────┼─►│ Passer un appel vidéo           │   │
         │                    │  └─────────────────────────────────┘   │
         │                    │                                        │
         │                    │  ┌─────────────────────────────────┐   │
         ├────────────────────┼─►│ Partager son écran              │   │
         │                    │  └─────────────────────────────────┘   │
         │                    │                                        │
         │                    │  ┌─────────────────────────────────┐   │
         └────────────────────┼─►│ Gérer son profil                │   │
                              │  └─────────────────────────────────┘   │
                              │                                        │
                              └────────────────────────────────────────┘
```

### 7.2 Diagramme de Séquence - Authentification

```
    ┌─────────┐          ┌─────────┐          ┌─────────┐          ┌─────────┐
    │ Client  │          │ React   │          │ Symfony │          │  MySQL  │
    │(Browser)│          │Frontend │          │ Backend │          │   DB    │
    └────┬────┘          └────┬────┘          └────┬────┘          └────┬────┘
         │                    │                    │                    │
         │ 1. Saisie email/pwd│                    │                    │
         │───────────────────►│                    │                    │
         │                    │                    │                    │
         │                    │ 2. POST /api/login │                    │
         │                    │───────────────────►│                    │
         │                    │                    │                    │
         │                    │                    │ 3. SELECT user     │
         │                    │                    │───────────────────►│
         │                    │                    │                    │
         │                    │                    │ 4. User data       │
         │                    │                    │◄───────────────────│
         │                    │                    │                    │
         │                    │                    │ 5. Vérif password  │
         │                    │                    │     (bcrypt)       │
         │                    │                    │                    │
         │                    │ 6. JWT Token       │                    │
         │                    │◄───────────────────│                    │
         │                    │                    │                    │
         │ 7. Stockage Token  │                    │                    │
         │◄───────────────────│                    │                    │
         │    (localStorage)  │                    │                    │
         │                    │                    │                    │
         │ 8. Redirect to Feed│                    │                    │
         │◄───────────────────│                    │                    │
         │                    │                    │                    │
    └────┴────┘          └────┴────┘          └────┴────┘          └────┴────┘
```

### 7.3 Diagramme de Séquence - Envoi de Message

```
    ┌─────────┐          ┌─────────┐          ┌─────────┐          ┌─────────┐
    │ User A  │          │ Symfony │          │ Mercure │          │ User B  │
    │(Browser)│          │ Backend │          │  Hub    │          │(Browser)│
    └────┬────┘          └────┬────┘          └────┬────┘          └────┬────┘
         │                    │                    │                    │
         │ 1. POST /message   │                    │                    │
         │───────────────────►│                    │                    │
         │                    │                    │                    │
         │                    │ 2. Save to DB      │                    │
         │                    │────────┐           │                    │
         │                    │◄───────┘           │                    │
         │                    │                    │                    │
         │                    │ 3. Publish event   │                    │
         │                    │───────────────────►│                    │
         │                    │                    │                    │
         │ 4. 201 Created     │                    │                    │
         │◄───────────────────│                    │                    │
         │                    │                    │                    │
         │                    │                    │ 5. SSE Push        │
         │                    │                    │───────────────────►│
         │                    │                    │                    │
         │                    │                    │   6. Update UI     │
         │                    │                    │                    │
    └────┴────┘          └────┴────┘          └────┴────┘          └────┴────┘
```

### 7.4 Diagramme de Séquence - Appel Vidéo (WebRTC)

```
    ┌─────────┐          ┌─────────┐          ┌─────────┐          ┌─────────┐
    │Caller A │          │ Signal  │          │ STUN/   │          │Callee B │
    │         │          │ Server  │          │ TURN    │          │         │
    └────┬────┘          └────┬────┘          └────┬────┘          └────┬────┘
         │                    │                    │                    │
         │ 1. Initiate Call   │                    │                    │
         │───────────────────►│                    │                    │
         │                    │                    │                    │
         │                    │ 2. Call request    │                    │
         │                    │────────────────────────────────────────►│
         │                    │                    │                    │
         │                    │                    │   3. Accept Call   │
         │                    │◄────────────────────────────────────────│
         │                    │                    │                    │
         │ 4. Create Offer    │                    │                    │
         │    (SDP)           │                    │                    │
         │───────────────────►│                    │                    │
         │                    │                    │                    │
         │                    │ 5. Forward Offer   │                    │
         │                    │───────────────────────────────────────► │
         │                    │                    │                    │
         │                    │                    │   6. Create Answer │
         │                    │◄────────────────────────────────────────│
         │                    │                    │                    │
         │ 7. Receive Answer  │                    │                    │
         │◄───────────────────│                    │                    │
         │                    │                    │                    │
         │ 8. ICE Candidates  │                    │                    │
         │───────────────────►│───────────────────►│◄───────────────────│
         │                    │                    │                    │
         │══════════════════════════════════════════════════════════════│
         │            9. P2P Media Stream Established                   │
         │══════════════════════════════════════════════════════════════│
         │                    │                    │                    │
    └────┴────┘          └────┴────┘          └────┴────┘          └────┴────┘
```

### 7.5 Diagramme de Navigation

```
                                    ┌─────────────┐
                                    │   ACCUEIL   │
                                    │   (Feed)    │
                                    └──────┬──────┘
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    │                      │                      │
                    ▼                      ▼                      ▼
            ┌───────────────┐      ┌───────────────┐      ┌───────────────┐
            │   MESSAGES    │      │   PROFIL      │      │   LOGIN/      │
            │   (Discord)   │      │               │      │   SIGNUP      │
            └───────┬───────┘      └───────┬───────┘      └───────────────┘
                    │                      │
         ┌──────────┼──────────┐    ┌──────┴──────┐
         │          │          │    │             │
         ▼          ▼          ▼    ▼             ▼
    ┌─────────┐┌─────────┐┌─────────┐ ┌─────────┐┌─────────┐
    │ Server  ││  DM     ││ Vocal   │ │  Mes    ││Settings │
    │ Chat    ││ Chat    ││ Channel │ │  Posts  ││         │
    └─────────┘└─────────┘└────┬────┘ └─────────┘└─────────┘
                               │
                    ┌──────────┴──────────┐
                    │                     │
                    ▼                     ▼
              ┌───────────┐         ┌───────────┐
              │   Voice   │         │   Video   │
              │   Call    │         │   Call    │
              └───────────┘         └─────┬─────┘
                                          │
                                          ▼
                                    ┌───────────┐
                                    │  Screen   │
                                    │  Share    │
                                    └───────────┘
```

### 7.6 Diagramme de Déploiement

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              ENVIRONNEMENT                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │                     DÉVELOPPEMENT (Local)                           │   │
│   │                                                                     │   │
│   │   ┌─────────────┐    ┌─────────────────────────────────────────┐    │   │
│   │   │    Vite     │    │           DOCKER COMPOSE                │    │   │
│   │   │  Dev Server │    │                                         │    │   │
│   │   │  :4004      │    │  ┌─────────┐ ┌─────────┐ ┌─────────┐    │    │   │
│   │   └─────────────┘    │  │  Nginx  │ │ PHP-FPM │ │  MySQL  │    │    │   │
│   │         │            │  │  :8000  │ │ Symfony │ │  :3306  │    │    │   │
│   │         │ API        │  └────┬────┘ └────┬────┘ └────┬────┘    │    │   │
│   │         └───────────►│       └───────────┴───────────┘         │    │   │
│   │                      │                                         │    │   │
│   │                      │  ┌─────────────────────────────────┐    │    │   │
│   │                      │  │     Mercure Hub  :3000          │    │    │   │
│   │                      │  │     (WebSocket / SSE)           │    │    │   │
│   │                      │  └─────────────────────────────────┘    │    │   │
│   │                      └─────────────────────────────────────────┘    │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │                     PRODUCTION (Futur)                              │   │
│   │                                                                     │   │
│   │   ┌─────────────────────────────────────────────────────────────┐   │   │
│   │   │                  DOCKER COMPOSE (Production)                │   │   │
│   │   │                                                             │   │   │
│   │   │   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐     │   │   │
│   │   │   │   Nginx     │    │  PHP-FPM    │    │   MySQL     │     │   │   │
│   │   │   │  + Build    │    │  Symfony    │    │  (Volume)   │     │   │   │
│   │   │   │  React :80  │    │             │    │             │     │   │   │
│   │   │   └─────────────┘    └─────────────┘    └─────────────┘     │   │   │
│   │   │                                                             │   │   │
│   │   │   ┌─────────────┐    ┌─────────────┐                        │   │   │
│   │   │   │  Mercure    │    │ TURN/STUN   │                        │   │   │
│   │   │   │    Hub      │    │   Server    │                        │   │   │
│   │   │   └─────────────┘    └─────────────┘                        │   │   │
│   │   └─────────────────────────────────────────────────────────────┘   │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Commandes Docker

```bash
# Démarrer l'environnement de développement
docker-compose up -d

# Voir les logs
docker-compose logs -f

# Arrêter les containers
docker-compose down

# Reconstruire les images
docker-compose build --no-cache
```

---

## 8. Planning Prévisionnel

### 8.1 Phases du Projet

```
┌────────────────────────────────────────────────────────────────────────────┐
│                          PLANNING PROJET                                   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  Phase 1: Setup & Auth          ████████░░░░░░░░░░░░░░░░░░░░  Sem 1-2      │
│  Phase 2: Publications          ░░░░░░░░████████░░░░░░░░░░░░  Sem 3-4      │
│  Phase 3: Serveurs/Salons       ░░░░░░░░░░░░░░░░████████░░░░  Sem 5-6      │
│  Phase 4: Messagerie            ░░░░░░░░░░░░░░░░░░░░░░░░████  Sem 7-8      │
│  Phase 5: Appels Vidéo          ░░░░░░░░░░░░░░░░░░░░░░░░░░░░  Sem 9-10     │
│  Phase 6: Tests & Debug         ░░░░░░░░░░░░░░░░░░░░░░░░░░░░  Sem 11-12    │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

### 8.2 Détail des Phases

| Phase             | Durée     | Livrables                                  |
| ----------------- | ---------- | ------------------------------------------ |
| **Phase 1** | 2 semaines | Configuration environnement, API Auth, JWT |
| **Phase 2** | 2 semaines | CRUD Publications, Upload images, Likes    |
| **Phase 3** | 2 semaines | CRUD Serveurs/Salons, Membres              |
| **Phase 4** | 2 semaines | Messagerie temps réel, DM                 |
| **Phase 5** | 2 semaines | WebRTC, Appels, Partage d'écran           |
| **Phase 6** | 2 semaines | Tests, corrections, documentation          |

### 8.3 Jalons (Milestones)

| Jalon | Date       | Critère de validation         |
| ----- | ---------- | ------------------------------ |
| M1    | Fin Sem 2  | Authentification fonctionnelle |
| M2    | Fin Sem 4  | Publications opérationnelles  |
| M3    | Fin Sem 6  | Système serveurs complet      |
| M4    | Fin Sem 8  | Chat temps réel               |
| M5    | Fin Sem 10 | Appels vidéo                  |
| M6    | Fin Sem 12 | Livraison finale               |

---

## 9. Contraintes et Risques

### 9.1 Contraintes Techniques

| Contrainte      | Impact  | Solution                     |
| --------------- | ------- | ---------------------------- |
| WebRTC complexe | Élevé | Utiliser librairies (PeerJS) |
| Temps réel     | Moyen   | Mercure préconfiguré       |
| CORS            | Moyen   | Configuration Symfony        |
| Upload fichiers | Faible  | Symfony VichUploaderBundle   |

### 9.2 Contraintes de Sécurité

```
┌─────────────────────────────────────────────────────────────┐
│                     SÉCURITÉ                                │
├─────────────────────────────────────────────────────────────┤
│ ✓ Authentification JWT obligatoire                          │
│ ✓ Hashage des mots de passe (bcrypt)                        │
│ ✓ Protection CSRF                                           │
│ ✓ Validation des entrées                                    │
│ ✓ Rate limiting API                                         │
│ ✓ HTTPS en production                                       │
│ ✓ Sanitization des uploads                                  │
└─────────────────────────────────────────────────────────────┘
```

### 9.3 Matrice des Risques

| Risque                  | Probabilité | Impact  | Mitigation               |
| ----------------------- | ------------ | ------- | ------------------------ |
| Complexité WebRTC      | Haute        | Élevé | POC précoce, librairies |
| Performance temps réel | Moyenne      | Moyen   | Optimisation, caching    |
| Sécurité données     | Faible       | Élevé | Best practices, audits   |
| Dépassement délais    | Moyenne      | Moyen   | Buffer, priorisation MVP |

---

## 10. Livrables

### 10.1 Liste des Livrables

| Livrable             | Format          | Description                    |
| -------------------- | --------------- | ------------------------------ |
| Code source Frontend | Git             | Application React              |
| Code source Backend  | Git             | API Symfony                    |
| Base de données     | SQL             | Scripts création + migrations |
| Documentation API    | OpenAPI/Swagger | Spécifications endpoints      |
| Guide installation   | Markdown        | Instructions déploiement      |
| Cahier des charges   | Markdown        | Ce document                    |

### 10.2 Critères d'Acceptation

#### Fonctionnels

- [ ] Un utilisateur peut s'inscrire et se connecter
- [ ] Un utilisateur peut créer, modifier, supprimer ses publications
- [ ] Un utilisateur peut liker et sauvegarder des publications
- [ ] Un utilisateur peut créer et gérer des serveurs
- [ ] Un utilisateur peut envoyer des messages en temps réel
- [ ] Un utilisateur peut rejoindre un salon vocal
- [ ] Un utilisateur peut passer un appel vidéo
- [ ] Un utilisateur peut partager son écran

#### Non-Fonctionnels

- [ ] Temps de réponse API < 500ms
- [ ] Application responsive (desktop/mobile)
- [ ] Compatibilité navigateurs modernes
- [ ] Données utilisateur sécurisées

---

## Annexes

### A. Glossaire

| Terme            | Définition                                                 |
| ---------------- | ----------------------------------------------------------- |
| **JWT**    | JSON Web Token - Standard pour l'authentification           |
| **WebRTC** | Web Real-Time Communication - API pour la communication P2P |
| **SSE**    | Server-Sent Events - Technologie de push serveur            |
| **CRUD**   | Create, Read, Update, Delete                                |
| **ORM**    | Object-Relational Mapping                                   |
| **DM**     | Direct Message - Message privé                             |
