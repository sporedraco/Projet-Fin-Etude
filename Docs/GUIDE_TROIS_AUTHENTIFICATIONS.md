# Les trois modes d’authentification — SauccisApp

Ce document explique **comment fonctionnent** les trois façons de s’authentifier dans l’application : connexion **e-mail + mot de passe**, **double authentification par e-mail** (2FA), et **connexion par téléphone** (SMS).

---

## 1. Vue d’ensemble

| # | Mode | Résumé en une phrase |
|---|------|----------------------|
| **1** | **Mot de passe** | L’utilisateur s’identifie avec son adresse e-mail et son mot de passe ; si la 2FA e-mail est désactivée côté serveur, il reçoit tout de suite une **session** (token JWT). |
| **2** | **Double authentification (2FA) par e-mail** | Après un **bon mot de passe**, le serveur envoie un **code à 6 chiffres** par e-mail ; l’utilisateur le saisit pour obtenir le **JWT**. |
| **3** | **Connexion par numéro de téléphone** | Sans mot de passe : l’utilisateur saisit un **numéro déjà enregistré** sur son compte, reçoit un **code par SMS**, le saisit pour obtenir le **JWT**. |

Les modes **2** et **3** partagent la **même étape de vérification** côté API : `POST /api/login/verify` avec `sessionId` + `code`.

---

## 2. Authentification n°1 : e-mail + mot de passe (classique)

### Déroulement

1. L’utilisateur ouvre la modale **Connexion** et remplit **e-mail** et **mot de passe**.
2. Le frontend envoie `POST /api/login` avec `{ email, password }`.
3. Le backend vérifie le couple dans la base (hash bcrypt).
4. **Si `USE_EMAIL_2FA=false`** dans le `.env` du backend : la réponse contient directement **`token`** + **`user`** → l’utilisateur est connecté (mode le plus simple, une seule étape).

### Fichiers / concepts utiles

- Frontend : `AuthContext` (`login`), composant `Login.tsx`.
- Backend : `backend/routes/auth.js` — route `POST /api/login`.

### Quand la « méthode 1 seule » s’applique

Dès que la **2FA e-mail est désactivée** (`USE_EMAIL_2FA=false`), la connexion e-mail + mot de passe se termine **sans code** : c’est l’authentification « classique » en **un** écran.

### Limite de tentatives de mot de passe (blocage du compte)

- Après **5** mauvais mots de passe (configurable : `MAX_FAILED_LOGIN_ATTEMPTS` dans `backend/.env`), le **compte est verrouillé** pour une durée définie (défaut **24 h** : `ACCOUNT_LOCK_DURATION_MINUTES=1440`).
- Un **e-mail** est envoyé (si SMTP est configuré) avec un **lien** du type `…/unlock-account?token=…` : l’utilisateur ouvre la page, qui appelle `POST /api/auth/unlock-account` pour **réactiver** le compte sans attendre la fin du délai. Le lien reste valable plusieurs jours (`UNLOCK_ACCOUNT_TOKEN_TTL_HOURS`, défaut 168 h).
- Sans SMTP, le lien est affiché dans le **terminal du backend** (comme pour le code 2FA).
- Tant que le compte est verrouillé **et** non réactivé par le lien, `POST /api/login` répond **403** (même avec le bon mot de passe), sauf après expiration naturelle du verrou.
- Un administrateur peut aussi exécuter en SQL : `UPDATE user SET failed_login_attempts = 0, locked_until = NULL, unlock_token = NULL, unlock_token_expires = NULL WHERE email = '…'`.

---

## 3. Authentification n°2 : double authentification par e-mail (2FA)

### Déroulement

1. Même saisie **e-mail + mot de passe** et même appel `POST /api/login`.
2. Si le mot de passe est correct **et** que **`USE_EMAIL_2FA=true`** (valeur par défaut) :
   - le serveur **ne renvoie pas** le JWT tout de suite ;
   - il crée une **session temporaire** (`sessionId`) et un **code à 6 chiffres** (valide **5 minutes** par défaut, voir `LOGIN_CODE_TTL_MINUTES`) ;
   - le code est envoyé par **SMTP** (e-mail), ou affiché dans les **logs du serveur** si SMTP n’est pas configuré.
3. La réponse JSON indique `twoFactorRequired: true` et `sessionId`.
4. L’interface affiche un second écran : saisie du **code**.
5. Le frontend appelle `POST /api/login/verify` avec `{ sessionId, code }`.
6. Si le code est bon, la réponse contient **`token`** + **`user`**.

### Points importants

- **Deux facteurs** : *ce que vous savez* (mot de passe) + *ce que vous recevez* (code sur l’e-mail).
- Même mécanisme de **session OTP** que pour le SMS (stockage serveur, limite de tentatives).

### Configuration

- Désactiver la 2FA : `USE_EMAIL_2FA=false` — retour au mode « une seule étape ».
- E-mails réels : variables **SMTP** dans `backend/.env` (voir `Docs/AUTH_2FA.md`).

---

## 4. Authentification n°3 : connexion par numéro de téléphone (SMS)

### Déroulement

1. L’utilisateur choisit **« Connexion par numéro de téléphone »** (pas de mot de passe à cette étape).
2. Il saisit un **numéro** déjà associé à un compte (inscription, paramètres profil, ou API `PUT /api/me`).
3. Le frontend appelle `POST /api/auth/phone/request` avec `{ phone }`.
4. Le serveur normalise le numéro (ex. `06…` → format international `33…`), trouve l’utilisateur, crée une **session OTP** et envoie le code par **SMS** (Twilio) ou l’affiche dans les **logs** si Twilio n’est pas configuré.
5. Réponse : `twoFactorRequired: true`, `sessionId` (comme pour la 2FA e-mail).
6. L’utilisateur saisit le **code à 6 chiffres** sur le même écran de vérification que pour la 2FA.
7. `POST /api/login/verify` avec `{ sessionId, code }` → **`token`** + **`user`**.

### Prérequis

- Le champ **`phone`** doit être renseigné et **unique** en base pour cet utilisateur (inscription optionnelle, ou **Paramètres du profil** dans l’app).

### Configuration SMS

- Variables **Twilio** dans `backend/.env` (voir `Docs/AUTH_PHONE.md`).

---

## 5. Comparaison technique

| Critère | E-mail + mot de passe (sans 2FA) | 2FA e-mail | Téléphone (SMS) |
|--------|-----------------------------------|------------|-------------------|
| **Étapes** | 1 | 2 | 2 |
| **Secrets** | Mot de passe | Mot de passe + code e-mail | Code SMS uniquement |
| **Route 1** | `POST /api/login` | `POST /api/login` | `POST /api/auth/phone/request` |
| **Route 2** | — | `POST /api/login/verify` | `POST /api/login/verify` |
| **Variable clé** | `USE_EMAIL_2FA=false` | `USE_EMAIL_2FA=true` | Numéro enregistré + Twilio (optionnel) |

---

## 6. Côté interface (résumé)

- **Connexion** : onglet *Connexion* — formulaire e-mail / mot de passe **ou** bouton vers le flux **téléphone**.
- Après **2FA e-mail** ou **demande SMS** : même écran **« code à 6 chiffres »** ; le texte indique si le code vient de l’**e-mail** ou du **SMS**.
- **Inscription** : possibilité d’indiquer un **téléphone** pour pouvoir se connecter plus tard par SMS.
- **Profil → Paramètres** : enregistrement / modification du **téléphone**.

---

## 7. Sécurité (rappel)

- Mots de passe **hachés** (bcrypt), jamais en clair en base.
- Codes OTP **à durée limitée**, **nombre de tentatives** limité, session invalidée après échecs.
- **JWT** stocké côté client avec précaution (risque XSS — ne pas exposer le token dans les logs).

---

## 8. Documents liés

- `Docs/AUTH_2FA.md` — détail 2FA e-mail et SMTP.
- `Docs/AUTH_PHONE.md` — détail téléphone, Twilio, normalisation des numéros.
- `Docs/AUTH_PRESENTATION_MARP.md` — diapositives (export PowerPoint possible via Marp).
