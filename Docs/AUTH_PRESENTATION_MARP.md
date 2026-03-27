---
marp: true
theme: default
paginate: true
header: 'SauccisApp — Authentification'
footer: 'Projet fin / Cours'
style: |
  section { font-size: 28px; }
  h1 { color: #2563eb; }
---

<!-- _class: lead -->
# Les 3 modes d’authentification
## SauccisApp

Guide : e-mail, 2FA e-mail, téléphone (SMS)

---

## Plan

1. **E-mail + mot de passe** (connexion classique)
2. **Double authentification par e-mail** (2FA)
3. **Connexion par numéro de téléphone** (SMS / OTP)

*Les modes 2 et 3 utilisent la même vérification de code (`/api/login/verify`).*

---

## 1 — E-mail + mot de passe

**Une étape** lorsque la 2FA e-mail est **désactivée** (`USE_EMAIL_2FA=false`).

1. Saisie **e-mail** + **mot de passe**
2. `POST /api/login`
3. Réponse : **`token`** + **`user`** → session ouverte

**Sinon** (2FA activée) → passage au **mode 2** automatiquement après le bon mot de passe.

---

## 2 — Double authentification (2FA) e-mail

**Deux étapes** — facteurs : *mot de passe* + *code reçu par mail*

1. `POST /api/login` → identifiants corrects
2. Serveur : code **6 chiffres**, e-mail (SMTP) ou **log serveur**
3. Réponse : `sessionId` (pas encore de JWT)
4. Saisie du code → `POST /api/login/verify`
5. Réponse : **`token`** + **`user`**

---

## 2 — Schéma (2FA e-mail)

```
[Utilisateur] → email + mdp → [API /login]
       ↓ OK
[Code e-mail] ← SMTP ou logs
       ↓
[Utilisateur] → sessionId + code → [API /login/verify] → JWT
```

---

## 3 — Connexion par téléphone (SMS)

**Deux étapes** — **sans mot de passe** pour ce flux

**Prérequis** : numéro **déjà enregistré** sur le compte (inscription ou profil).

1. `POST /api/auth/phone/request` + numéro
2. SMS (**Twilio**) ou **log serveur**
3. Même écran **code 6 chiffres**
4. `POST /api/login/verify` → **JWT**

---

## 3 — Schéma (téléphone)

```
[Utilisateur] → numéro → [API /auth/phone/request]
       ↓
[Code SMS] ← Twilio ou logs
       ↓
[Utilisateur] → sessionId + code → [API /login/verify] → JWT
```

---

## Synthèse

| Mode | Routes principales |
|------|-------------------|
| Classique (sans 2FA) | `POST /login` |
| 2FA e-mail | `POST /login` puis `POST /login/verify` |
| Téléphone | `POST /auth/phone/request` puis `POST /login/verify` |

**Sécurité** : OTP limité dans le temps, tentatives max, mots de passe hachés (bcrypt).

---

## Fin

**Documentation détaillée** : `Docs/GUIDE_TROIS_AUTHENTIFICATIONS.md`

**Configurer** : `AUTH_2FA.md` (SMTP) · `AUTH_PHONE.md` (Twilio)
