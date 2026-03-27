# Base de données avec Docker

Ce guide explique comment lancer **uniquement la base de données** SauccisApp avec Docker (MySQL 8 + phpMyAdmin).

## Prérequis

- **Docker** installé ([Docker Desktop](https://www.docker.com/products/docker-desktop/) sur Windows/Mac, ou Docker Engine sur Linux)
- Vérifier : `docker --version` et `docker compose version`

## 1. Variables d'environnement (optionnel)

Par défaut, les valeurs suivantes sont utilisées. Pour les modifier, créez un fichier `.env` à la racine du projet :

```env
# MySQL
MYSQL_ROOT_PASSWORD=root
MYSQL_DATABASE=socialapp
MYSQL_USER=socialapp
MYSQL_PASSWORD=socialapp
MYSQL_PORT=3306

# phpMyAdmin
PHPMYADMIN_PORT=8080
```

## 2. Démarrer la BDD

À la racine du projet :

```bash
# Démarrer MySQL et phpMyAdmin en arrière-plan
docker compose up -d

# Vérifier que les conteneurs tournent
docker compose ps
```

Vous devriez voir :

- **mysql** : port 3306
- **phpmyadmin** : port 8080

## 3. Accéder à la base

### phpMyAdmin (interface web)

1. Ouvrez : **http://localhost:8080**
2. Connexion :
   - **Serveur** : `mysql` (ou laisser vide)
   - **Utilisateur** : `socialapp` (ou `root` pour tout gérer)
   - **Mot de passe** : `socialapp` (ou `root`)

### Connexion directe (client MySQL, backend, etc.)

| Paramètre   | Valeur        |
|------------|----------------|
| Host       | `localhost`    |
| Port       | `3306`         |
| Database   | `socialapp`    |
| User       | `socialapp`    |
| Password   | `socialapp`    |

**URL de connexion (DATABASE_URL)** pour un backend (Symfony, Node, etc.) :

```
mysql://socialapp:socialapp@localhost:3306/socialapp
```

## 4. Créer les tables (schéma du cahier des charges)

Une fois connecté (phpMyAdmin ou client MySQL), vous pouvez exécuter le script SQL suivant pour créer les tables du CDC.

Créez un fichier `scripts/init-db.sql` (fourni ci-dessous) puis exécutez-le :

```bash
# Recommandé : mot de passe via variable d'environnement (évite l'avertissement)
docker compose exec -T -e MYSQL_PWD=socialapp mysql mysql -u socialapp socialapp < scripts/init-db.sql
```

Alternative : copiez le contenu de `scripts/init-db.sql` dans l’onglet SQL de phpMyAdmin et exécutez.

Si vous voyez l'avertissement *« Using a password on the command line... »*, le script a bien été exécuté ; la commande avec `MYSQL_PWD` ci-dessus évite cet avertissement. **Alternative** : phpMyAdmin (http://localhost:8080) → onglet SQL → coller `scripts/init-db.sql` → Exécuter.

## 5. Commandes utiles

```bash
# Arrêter les services
docker compose down

# Arrêter et supprimer les données (réinitialisation complète)
docker compose down -v

# Voir les logs MySQL
docker compose logs -f mysql

# Se connecter en ligne de commande dans MySQL
docker compose exec mysql mysql -u socialapp -psocialapp socialapp
```

## 6. Connexion depuis le frontend

Le frontend React actuel fonctionne en mode **local** (localStorage) par défaut.  
Quand vous aurez un **backend** (ex. Symfony) qui se connecte à cette MySQL :

1. Configurez le backend avec `DATABASE_URL=mysql://socialapp:socialapp@mysql:3306/socialapp` (dans Docker, le host est `mysql`).
2. Dans le frontend, définissez `VITE_API_URL=http://localhost:8000/api` dans `.env.local`.
3. Dans `src/components/AuthContext.tsx`, passez `AUTH_MODE` à `'api'`.

---

**Résumé :**

| Action              | Commande / URL                          |
|---------------------|------------------------------------------|
| Démarrer la BDD     | `docker compose up -d`                  |
| Interface BDD      | http://localhost:8080 (phpMyAdmin)     |
| Arrêter la BDD     | `docker compose down`                   |
