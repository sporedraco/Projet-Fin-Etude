# Mettre un compte en admin

## Via l’API (recommandé)

Le backend expose `POST /api/setup/create-admin`. Si un compte existe déjà avec l’email envoyé, il est **promu admin**. Le mot de passe envoyé doit respecter les règles (7 car. min, majuscule, minuscule, chiffre, caractère spécial).

**PowerShell :**
```powershell
Invoke-RestMethod -Uri "http://localhost:8001/api/setup/create-admin" -Method Post -ContentType "application/json" -Body '{"email":"ton-email@example.com","password":"TonMotDePasse1!"}'
```

**curl :**
```bash
curl -X POST http://localhost:8001/api/setup/create-admin -H "Content-Type: application/json" -d "{\"email\":\"ton-email@example.com\",\"password\":\"TonMotDePasse1!\"}"
```

Réponse attendue : `{"ok":true,"message":"Compte existant promu admin.","email":"..."}`

## Directement en BDD

En MySQL (client, phpMyAdmin, Docker, etc.) :

```sql
-- Par email (remplace par l’email du compte créé)
UPDATE user SET role = 'admin' WHERE email = 'ton-email@example.com';

-- Ou par id si tu connais l’id
UPDATE user SET role = 'admin' WHERE id = 2;
```

Vérifier les comptes : `SELECT id, username, email, role FROM user;`

Si la colonne `role` n’existe pas :
```sql
ALTER TABLE user ADD COLUMN role VARCHAR(10) NOT NULL DEFAULT 'user';
```
Puis refaire le `UPDATE` ci-dessus et redémarrer le backend.
