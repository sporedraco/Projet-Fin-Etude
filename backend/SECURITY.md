# Sécurité – Backend

## Clés et secrets

- **JWT_SECRET** : En production (`NODE_ENV=production`), doit être défini dans `backend/.env` avec **au moins 32 caractères**. Génération recommandée : `openssl rand -base64 48`.
- Ne **jamais** commiter le fichier `.env` (il est dans `.gitignore`).
- Utiliser `.env.example` comme modèle sans valeurs réelles.

## Admin

- Aucun compte administrateur n’est créé automatiquement au démarrage. Promouvoir un utilisateur (`role = 'admin'` en base) ou utiliser l’endpoint documenté `POST /api/setup/create-admin` si activé dans votre déploiement.

## Vérification d’e-mail à l’inscription

- Après inscription, le compte est créé avec `email_verified = 0` jusqu’à ce que l’utilisateur ouvre le lien envoyé (`/verify-email?token=...`).
- Sans SMTP, le lien est journalisé côté serveur ; en dev on peut activer `DEV_EXPOSE_EMAIL_VERIFICATION_URL=true` pour recevoir l’URL dans la réponse JSON (ne pas utiliser en production).

## CORS

- L’origine frontend est restreinte via `FRONTEND_URL` dans `.env`.

## Token côté client

- Le JWT est envoyé dans le header `Authorization: Bearer <token>`.
- Le frontend le conserve en `localStorage` ; en cas de risque XSS élevé, envisager des cookies httpOnly (nécessite des changements backend/frontend).
