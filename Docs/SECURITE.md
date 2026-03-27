# Vérifications de sécurité – SauccisApp

## Commandes à lancer

```bash
# Tests (build front + syntaxe backend)
npm run test

# Audits de vulnérabilités npm (front + backend)
npm run audit:all

# Tout en une fois
npm run test && npm run audit:all
```

## Ce qui est vérifié

### 1. Tests
- **Front** : `tsc -b && vite build` (TypeScript + build)
- **Back** : `node -c server.js` (syntaxe du serveur)

### 2. Audits npm
- `npm audit` à la racine (frontend)
- `npm audit` dans `backend/`
- Les vulnérabilités **critical** font échouer le script. Pour afficher tout le rapport :  
  `npm audit` et `cd backend && npm audit`.

### 3. Protection contre les injections SQL

Toutes les requêtes sont protégées :

- **Requêtes paramétrées** : utilisation exclusive de `pool.execute(sql, [param1, param2, ...])` avec des placeholders `?`. Les valeurs utilisateur (noms, emails, contenus, etc.) ne sont **jamais** concaténées dans la chaîne SQL.
- **IDs en paramètres** : tous les identifiants (URL, body) passent par `parsePositiveId()` qui retourne un entier strictement positif ou `null`, ce qui évite les valeurs malformées ou du code SQL injecté dans un ID.
- **UPDATE dynamique (admin)** : la seule requête qui construit du SQL « dynamique » est `UPDATE user SET ... WHERE id = ?`. Les noms de colonnes sont des chaînes **en dur** dans le code (`'username = ?'`, `'bio = ?'`, `'role = ?'`), pas des entrées utilisateur. Les valeurs passent par le tableau de paramètres.

En résumé : **aucune donnée utilisateur n’est concaténée dans le SQL** ; tout passe par les paramètres du driver MySQL, ce qui neutralise les attaques par injection SQL.

### 4. Autres mesures backend

| Point | Statut |
|--------|--------|
| **IDs** | `parsePositiveId()` pour tous les paramètres numériques (évite NaN et injection) |
| **Mot de passe** | Règles : 8 car. min, majuscule, minuscule, chiffre, caractère spécial |
| **Auth** | JWT sur les routes protégées, `authMiddleware` + `adminMiddleware` pour l’admin |
| **Upload** | Limite 5 Mo par fichier (multer) |
| **Contenu** | Messages : max 10 000 caractères ; commentaires : max 5 000 caractères |

### 5. Recommandations

- Lancer régulièrement `npm audit` et `npm audit --prefix backend`. Pour corriger sans changement majeur : `npm audit fix` (et `npm audit fix --force` uniquement si vous acceptez les changements de versions).
- En production : utiliser des variables d’environnement pour `JWT_SECRET`, `DB_*`, `FRONTEND_URL`, etc. (voir `backend/.env.example`).
- Ne pas exposer le backend sans CORS configuré (vérifier `FRONTEND_URL`).
