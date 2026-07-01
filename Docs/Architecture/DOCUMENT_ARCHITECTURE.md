# Document d’architecture — SauccisApp

**Version :** 1.0  
**Date :** mars 2025  
**Périmètre :** application web « réseau social » (fil type Instagram, messagerie type Discord), API Node.js, base MySQL, observabilité optionnelle (Grafana / Loki).

---

## Table des matières

1. [Introduction et objectifs](#1-introduction-et-objectifs)  
2. [Contexte système et acteurs](#2-contexte-système-et-acteurs)  
3. [Vue d’ensemble logique et physique](#3-vue-densemble-logique-et-physique)  
4. [Diagrammes UML](#4-diagrammes-uml)  
5. [Flux d’authentification](#5-flux-dauthentification)  
6. [Modèle de menaces STRIDE](#6-modèle-de-menaces-stride)  
7. [Synthèse et évolutions possibles](#7-synthèse-et-évolutions-possibles)

---

## 1. Introduction et objectifs

Ce document décrit l’architecture logicielle de **SauccisApp** : découpage client / serveur, persistance, communication temps réel, et mécanismes de sécurité autour de l’identité. Il s’appuie sur l’implémentation actuelle (frontend React + Vite, backend Express, MySQL, WebSocket).

**Objectifs du document :**

- Fournir une vue partagée pour l’équipe (développement, déploiement, audit).  
- Documenter les flux d’authentification (inscription, vérification e-mail, connexion, second facteur, WebSocket).  
- Formaliser une analyse de menaces au format **STRIDE** pour guider les décisions de durcissement.

---

## 2. Contexte système et acteurs

### 2.1 Acteurs

| Acteur | Rôle |
|--------|------|
| **Utilisateur final** | Navigue dans le navigateur, s’authentifie, consulte le fil, les serveurs/canaux, les messages. |
| **Administrateur** | Compte avec `role = admin` en base ; accès aux fonctionnalités d’administration côté API (middleware dédié). |
| **Services externes** | SMTP (e-mails : vérification, 2FA, déverrouillage), fournisseur SMS (OTP selon configuration), éventuellement pile d’observabilité (Promtail → Loki → Grafana). |

### 2.2 Diagramme de contexte (niveau système)

Vue **C4 – contexte** (équivalent textuel) : l’utilisateur et l’administrateur interagissent avec la SPA et l’API ; le backend dépend de MySQL, SMTP, SMS et éventuellement d’une pile de journaux.

```mermaid
flowchart TB
  U[Utilisateur - navigateur]
  ADM[Administrateur - rôle en base]
  SA[SauccisApp - React + Express + WS]
  MY[(MySQL)]
  SM[SMTP]
  SG[SMS]
  OB[Logs - Loki Grafana - optionnel]

  U -->|HTTPS WSS| SA
  ADM -->|HTTPS| SA
  SA --> MY
  SA --> SM
  SA --> SG
  SA -.-> OB
```

---

## 3. Vue d’ensemble logique et physique

### 3.1 Architecture client — API — services externes

```mermaid
flowchart LR
  subgraph Clients
    U[Navigateur - SPA React Vite]
  end
  subgraph SauccisApp
    FE[Frontend statique]
    API[API Express]
    WS[WebSocket /ws]
  end
  DB[(MySQL)]
  Mail[SMTP]
  SMS[SMS Gateway]

  U --> FE
  FE -->|HTTPS REST /api| API
  FE -->|WSS| WS
  API --> DB
  WS --> DB
  API --> Mail
  API --> SMS
```

### 3.2 Déploiement logique (conteneurs)

```mermaid
flowchart TB
  subgraph Machine_hôte
    subgraph Processus_backend
      NODE[Node.js - server.js]
    end
    subgraph Fichiers
      UP[/upload/]
    end
    MYSQL[(MySQL)]
  end
  BROWSER[Navigateur]

  BROWSER -->|VITE dev ou build statique| NODE
  BROWSER -->|fetch /api| NODE
  BROWSER -->|WebSocket| NODE
  NODE --> MYSQL
  NODE --> UP
```

Le backend expose notamment : routes REST sous `/api/*`, fichiers uploadés sous `/upload`, et un canal **WebSocket** sur le chemin `/ws` (même serveur HTTP).

### 3.3 Modules principaux du backend

Ordre d’enregistrement documenté dans `server.js` : santé, setup, auth, users, upload, friends, servers, messages, posts, admin. Chaque module « monte » ses routes sur l’application Express.

### 3.4 Couche données (vue conceptuelle)

Entités principales déduites du code et des migrations : **user** (profil, hash mot de passe, rôle, verrouillage, vérification e-mail, 2FA), **post**, **server**, **channel**, relations **amis** et **messages directs**, etc. Les migrations au démarrage ajoutent des colonnes ou tables manquantes sans remplacer un schéma initial complet.

### 3.5 Déploiement typique (production)

En production courante pour ce type de projet, le **frontend** est servi en fichiers statiques (par exemple **Netlify** après `npm run build`), tandis que le **backend** Node.js tourne sur un **PaaS** (Railway, Render, etc.) avec variables `PORT`, `FRONTEND_URL` (CORS), `JWT_SECRET`, chaîne MySQL, SMTP. Le client configure `VITE_API_URL` vers l’URL publique de l’API (suffixe `/api`). Cette séparation impose une origine distincte pour le front et l’API : le CORS restreint explicitement l’origine autorisée.

```mermaid
flowchart LR
  subgraph Internet
    U[Utilisateur]
  end
  subgraph Hébergement_front
    CDN[Netlify ou équivalent\n- dist SPA]
  end
  subgraph Hébergement_API
    RUN[Node server.js]
  end
  subgraph Données
    SQL[(MySQL managé)]
  end

  U -->|HTTPS| CDN
  U -->|HTTPS API + WSS| RUN
  CDN -->|VITE_API_URL| RUN
  RUN --> SQL
```

### 3.6 Observabilité (optionnelle)

Le dépôt prévoit une stack **Grafana + Loki + Promtail** pour centraliser les journaux et faciliter la recherche (approche de type SIEM léger). Ce composant n’est pas indispensable au fonctionnement métier mais renforce la **traçabilité** (dimension *Repudiation* / audit, voir §6).

---

## 4. Diagrammes UML

### 4.1 Diagramme de composants (backend)

```mermaid
flowchart LR
  subgraph Express_App
    H[health]
    S[setup]
    A[auth]
    U[users]
    UP[upload]
    F[friends]
    SV[servers]
    M[messages]
    P[posts]
    AD[admin]
    MW[authMiddleware / adminMiddleware]
    LOG[httpRequestLogger]
  end
  POOL[(pool mysql2)]
  CH[loginChallenge - mémoire]
  JWT[jwt]

  A --> POOL
  A --> CH
  A --> JWT
  U --> POOL
  P --> POOL
  AD --> MW
  MW --> JWT
  MW --> POOL
```

### 4.2 Diagramme de paquets (frontend)

```mermaid
flowchart TB
  subgraph src
    pages[pages]
    components[components]
    contexts[contexts - AuthContext]
    services[services - api feed upload]
    lib[lib - apiBase authStorage]
  end
  contexts --> services
  services --> lib
  pages --> contexts
  pages --> components
```

### 4.3 Diagramme de classes — domaine « identité » (simplifié)

Vue conceptuelle alignée sur les champs manipulés par l’API d’authentification (noms approximatifs selon le schéma réel).

```mermaid
classDiagram
  class User {
    +int id
    +string username
    +string email
    +string password_hash
    +string role
    +string avatar_url
    +string phone
    +int email_verified
    +int failed_login_attempts
    +datetime locked_until
    +int two_factor_enabled
  }

  class LoginChallenge {
    +string sessionId
    +int userId
    +string codeHash
    +datetime expiresAt
  }

  note for LoginChallenge "Stockage en mémoire (Map) côté serveur"
```

### 4.4 Cas d’utilisation — authentification (extrait)

```mermaid
flowchart LR
  Acteur((Utilisateur))
  UC1[S'inscrire]
  UC2[Vérifier l'e-mail]
  UC3[Se connecter]
  UC4[Saisir code 2FA / SMS]
  UC5[Utiliser l'API avec JWT]

  Acteur --> UC1
  Acteur --> UC2
  Acteur --> UC3
  Acteur --> UC4
  Acteur --> UC5
```

### 4.5 Diagramme d’activité — inscription (simplifié)

```mermaid
flowchart TD
  A[Saisie formulaire] --> B{Validation mot de passe}
  B -->|invalide| Z[Erreur 400]
  B -->|valide| C[INSERT user]
  C --> D[Envoi e-mail vérification]
  D --> E[Compte créé - email_verified=0]
  E --> F[Utilisateur clique lien]
  F --> G[POST verify-email]
  G --> H[email_verified=1]
```

### 4.6 Diagramme de séquence — publication sur le fil (vue métier)

Illustration d’un scénario type « création de post » : le client appelle l’API avec JWT ; le middleware d’authentification attache `userId` à la requête.

```mermaid
sequenceDiagram
  participant C as Client React
  participant API as Route posts
  participant MW as authMiddleware
  participant DB as MySQL

  C->>API: POST /api/posts + Bearer JWT
  API->>MW: vérification token
  MW->>API: req.user.userId
  API->>DB: INSERT post ...
  API-->>C: post créé
```

---

## 5. Flux d’authentification

### 5.1 Principes

- **Mots de passe** : hash **bcrypt** à l’enregistrement ; politique de complexité côté serveur (`validatePassword`).  
- **Sessions API** : **JWT** signé avec `JWT_SECRET`, charge utile typiquement `{ userId }`, durée `JWT_EXPIRES`.  
- **Transport** : header `Authorization: Bearer <token>` pour les routes protégées.  
- **Second facteur** : selon `LOGIN_SECOND_FACTOR` et préférences utilisateur, un **code à 6 chiffres** peut être exigé après le mot de passe ; les sessions de challenge sont stockées **en mémoire** (`loginChallenge.js`) avec TTL et limite de tentatives.  
- **WebSocket** : le client envoie un message `type: 'auth'` avec le JWT avant `join` / échanges de messages.

### 5.2 Inscription et vérification d’e-mail

```mermaid
sequenceDiagram
  participant C as Client
  participant API as API POST /api/register
  participant DB as MySQL
  participant SMTP as SMTP

  C->>API: username, email, password, phone?
  API->>API: validatePassword, bcrypt.hash
  API->>DB: INSERT user (email_verified=0, token...)
  API->>SMTP: lien /verify-email?token=...
  API-->>C: 201 verificationRequired
  C->>API: POST /api/verify-email { token }
  API->>DB: UPDATE email_verified=1
  API-->>C: user + JWT
```

### 5.3 Connexion sans second facteur immédiat

Lorsque le 2FA par e-mail n’est pas requis pour ce flux (utilisateur sans 2FA activé ou configuration globale), la réponse peut contenir directement `user` et `token`.

```mermaid
sequenceDiagram
  participant C as Client
  participant API as POST /api/login
  participant DB as MySQL

  C->>API: email, password
  API->>DB: SELECT user par email
  API->>API: bcrypt.compare, contrôle verrouillage
  API-->>C: JWT + user
```

### 5.4 Connexion avec second facteur (e-mail ou SMS)

```mermaid
sequenceDiagram
  participant C as Client
  participant API as POST /api/login
  participant DB as MySQL
  participant CH as Challenge mémoire
  participant EXT as Email ou SMS

  C->>API: email, password
  API->>DB: utilisateur valide
  API->>CH: createChallenge(sessionId, code hash)
  API->>EXT: envoi code en clair (usage unique)
  API-->>C: twoFactorRequired, sessionId
  C->>API: POST /api/login/verify
  API->>CH: verifyChallenge
  API-->>C: JWT + user
```

> Les chemins exacts des endpoints de vérification / renvoi de code sont ceux définis dans `backend/routes/auth.js` (y compris alias `/api/resend-login-code`).

### 5.5 Accès aux routes protégées

```mermaid
sequenceDiagram
  participant C as Client
  participant MW as authMiddleware
  participant R as Route métier

  C->>MW: Authorization: Bearer JWT
  MW->>MW: jwt.verify(secret)
  MW->>R: req.user = { userId }
  R-->>C: JSON
```

### 5.6 Flux administrateur

Pour les routes admin, après validation du JWT, **`adminMiddleware`** interroge la base (`SELECT role FROM user WHERE id = ?`) et refuse avec **403** si le rôle n’est pas `admin`.

### 5.7 Authentification WebSocket

```mermaid
sequenceDiagram
  participant C as Client WS
  participant WS as Serveur /ws

  C->>WS: message { type: auth, token }
  WS->>WS: jwt.verify(token)
  WS->>WS: SELECT username (optionnel)
  WS-->>C: { type: auth_ok, socketId }
  Note over C,WS: Les messages suivants exigent clientUserId défini
```

---

## 6. Modèle de menaces STRIDE

STRIDE classe les menaces par catégorie : **Spoofing**, **Tampering**, **Repudiation**, **Information Disclosure**, **Denial of Service**, **Elevation of Privilege**. Le tableau ci-dessous cible le périmètre SauccisApp (web + API + MySQL + services externes).

### 6.1 Table STRIDE

| Catégorie | Menace illustrative | Surface / composant | Mitigations existantes ou recommandées |
|-----------|---------------------|---------------------|----------------------------------------|
| **S** Spoofing | Usurpation de session par vol de JWT | Navigateur (`localStorage`), XSS | Durcissement XSS (CSP, échappement) ; à terme cookies **httpOnly** + SameSite (changement d’architecture) ; secret JWT fort en prod (`SECURITY.md`) |
| **S** | Fausse identité sur WebSocket | Connexion `/ws` sans auth préalable | Obligation d’envoyer `auth` avec JWT valide avant usage |
| **T** Tampering | Modification de requêtes ou de fichiers uploadés | HTTP, fichiers sous `/upload` | HTTPS en prod ; validation types/tailles côté serveur (`multer` limits) ; ne pas faire confiance aux noms de fichiers pour la logique métier |
| **T** | Altération de données en base | Injection SQL | Requêtes paramétrées (`pool.execute` avec placeholders) |
| **R** Repudiation | Nier une action sensible (suppression, admin) | Logs applicatifs | `httpRequestLogger` ; corrélation avec Grafana/Loki si déployé ; horodatage serveur |
| **I** Information disclosure | Fuite de JWT, mots de passe, codes 2FA | Réponses API, logs, erreurs | Ne pas exposer stack traces aux clients en prod ; limiter `DEV_EXPOSE_2FA_CODE` / URLs de dev au développement |
| **I** | Fuite d’e-mails / données personnelles | Exports, profils | Principe du moindre privilège ; champs renvoyés selon besoin |
| **D** Denial of Service | Surcharge API ou WebSocket | Node, MySQL | Limitation de débit (à ajouter en bordure si besoin) ; taille max upload ; purge des challenges expirés |
| **D** | Renvois répétés de codes 2FA | `/resend-login-code` | Cooldown `RESEND_COOLDOWN_MS` côté `loginChallenge` |
| **E** Elevation of privilege | Accès aux routes admin sans rôle | `/api/admin/*` | `adminMiddleware` + vérification `role` en base |
| **E** | Compte verrouillé contourné | Login | Compteurs `failed_login_attempts`, `locked_until` |

### 6.2 Matrice courte — priorisation (exemple)

| Menace | Gravité indicative | Probabilité indicative | Action |
|--------|-------------------|------------------------|--------|
| XSS menant au vol de JWT | Élevée | Moyenne | Hygiène front, CSP, revue des `dangerouslySetInnerHTML` si présents |
| Brute force mot de passe | Moyenne | Moyenne | Verrouillage compte + limitation débit bordure |
| Fuite secret `.env` | Critique | Faible | Secrets hors dépôt, rotation, droits fichiers |
| Désynchronisation 2FA (multi-serveurs) | Moyenne | Faible tant qu’une seule instance | Magasin partagé si scale-out |

### 6.3 Synthèse des risques résiduels

- **Challenge 2FA en mémoire** : redémarrage du serveur invalide les sessions en cours ; en multi-instances sans magasin partagé, la vérification peut échouer — à prendre en compte pour un déploiement horizontal (Redis, etc.).  
- **JWT en `localStorage`** : exposé aux scripts de la page ; le document `backend/SECURITY.md` mentionne déjà l’alternative cookies httpOnly.  
- **CORS** : limité à `FRONTEND_URL` — correct si l’origine est bien configurée pour chaque environnement.  
- **Referrer** : en-tête `Referrer-Policy: strict-origin-when-cross-origin` réduit la fuite d’URL dans les en-têtes HTTP sortants.

---

## 7. Synthèse et évolutions possibles

L’architecture actuelle sépare clairement **présentation** (React), **API REST** (Express), **état temps réel** (WebSocket sur le même serveur HTTP), et **persistance** (MySQL). L’authentification repose sur **bcrypt**, **JWT**, mécanismes optionnels de **vérification d’e-mail** et de **second facteur** (e-mail/SMS), avec verrouillage de compte et politique de mots de passe.

**Pistes d’évolution** (hors périmètre immédiat) : magasin distribué pour les challenges 2FA, cookies de session httpOnly, limitation globale de débit (reverse proxy ou middleware), rotation des secrets et monitoring des alertes sur les journaux centralisés.

---

## Références internes au dépôt

- `README.md` — vue produit et stack.  
- `backend/server.js` — ordre des routes et WebSocket.  
- `backend/middleware/auth.js` — JWT, admin, mot de passe.  
- `backend/routes/auth.js` — inscription, login, vérifications.  
- `backend/util/loginChallenge.js` — sessions 2FA en mémoire.  
- `backend/websocket.js` — auth WebSocket.  
- `backend/SECURITY.md` — bonnes pratiques secrets et CORS.  
- `src/contexts/AuthContext.tsx` — persistance session côté client.

---

*Fin du document — environ 10–15 pages équivalent papier selon mise en page, polices et taille des diagrammes.*
