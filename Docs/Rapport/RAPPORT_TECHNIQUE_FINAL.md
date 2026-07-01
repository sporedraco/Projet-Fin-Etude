# Rapport technique final — SauccisApp

**Projet de fin d’études — application web « réseau social »**  
**Auteur :** [À compléter]  
**Encadrant :** [À compléter]  
**Date :** mars 2025  
**Version du dépôt :** 1.0.0  

---

## Table des matières

1. [Introduction](#1-introduction)  
2. [Description du projet](#2-description-du-projet)  
3. [Environnement technique et organisation du code](#3-environnement-technique-et-organisation-du-code)  
4. [Réalisation fonctionnelle](#4-réalisation-fonctionnelle)  
5. [Difficultés rencontrées et solutions](#5-difficultés-rencontrées-et-solutions)  
6. [Tests automatisés et vérifications de sécurité](#6-tests-automatisés-et-vérifications-de-sécurité)  
7. [Conclusion](#7-conclusion)  
8. [Bibliographie et références internes](#8-bibliographie-et-références-internes)  

---

## 1. Introduction

Ce rapport clôt le travail réalisé sur **SauccisApp**, une plateforme web hybride qui combine un fil de publications de type Instagram et une messagerie organisée en serveurs et canaux de type Discord. L’objectif pédagogique était de concevoir et implémenter une application complète : interface utilisateur moderne, API REST, persistance relationnelle, communication temps réel, et dispositifs de sécurité adaptés à un contexte de production raisonnable pour un projet étudiant.

Le document présente d’abord le périmètre et la description du projet, puis la stack technique et l’organisation du dépôt. Une section est consacrée aux **difficultés rencontrées** durant le développement et aux choix effectués pour les surmonter. La partie **tests et sécurité** synthétise les résultats obtenus en exécutant la suite de tests automatisée, les audits de dépendances npm, et les vérifications documentées dans le dépôt (notamment la politique de requêtes SQL paramétrées). La **conclusion** reprend les apports du projet et les perspectives, sans recourir à des tableaux, conformément aux exigences du livrable.

---

## 2. Description du projet

### 2.1 Contexte et motivation

Les réseaux sociaux combinent aujourd’hui la diffusion de contenus visuels et la discussion en temps réel. SauccisApp s’inscrit dans cette lignée en proposant une expérience unifiée dans le navigateur : les utilisateurs peuvent publier des messages et médias sur un fil partagé, gérer un profil, échanger en messages directs, et rejoindre des **serveurs** avec des **canaux** pour structurer les conversations. Le projet s’est déroulu dans le cadre d’un **projet de fin d’études** ; le cahier des charges du dépôt (`Docs/CAHIER_DES_CHARGES.md`) détaille les spécifications initiales, les modules fonctionnels et les contraintes.

### 2.2 Objectifs principaux

Les objectifs retenus pour la version livrée sont les suivants : offrir une **authentification robuste** (inscription, vérification d’adresse e-mail, connexion, option de second facteur par e-mail ou SMS selon la configuration), permettre la **vie sociale** autour des publications (création, consultation, interactions selon les règles métier implémentées), et assurer une **messagerie** incluant le temps réel via **WebSocket** sur le même serveur HTTP que l’API. Un volet **administration** permet de restreindre certaines opérations aux comptes dont le rôle est `admin` en base de données. Enfin, le dépôt prévoit une **observabilité** optionnelle (Grafana, Loki, Promtail) pour centraliser les journaux et faciliter l’analyse, dans une logique proche d’un dispositif SIEM léger, sans prétendre remplacer une solution d’entreprise.

### 2.3 Public cible et périmètre

Le public visé correspond aux utilisateurs habitués aux réseaux sociaux classiques et aux outils de chat communautaire. Le périmètre fonctionnel couvre l’authentification, le fil d’actualité, les serveurs et canaux, la messagerie, le profil utilisateur, et des fonctionnalités annexes documentées dans le README (appels, etc. selon l’état d’avancement du code). Sont typiquement **hors périmètre** pour une première version : application mobile native, monétisation, ou fonctionnalités avancées type stories éphémères, comme indiqué dans le cahier des charges.

### 2.4 Contraintes non fonctionnelles

Plusieurs contraintes ont guidé les choix d’architecture. La séparation **frontend / backend** permet d’héberger le client statique et l’API sur des origines différentes en production (par exemple Netlify pour le front et un PaaS pour Node.js), ce qui impose une configuration **CORS** explicite via la variable `FRONTEND_URL`. La sécurité des comptes repose sur le **hachage bcrypt** des mots de passe, des **JWT** pour les sessions API, et des mécanismes de **verrouillage** après échecs de connexion répétés. Les secrets (`JWT_SECRET`, identifiants base de données, clés SMTP ou SMS) ne doivent jamais être versionnés : le dépôt fournit des fichiers d’exemple sans valeurs réelles.

### 2.5 Méthodologie et pilotage du projet

Le développement a suivi une approche **itérative** : mise en place précoce du socle Express et d’une première authentification, puis ajout progressif des modules (publications, amis, serveurs, messages, administration). Les choix techniques ont été validés par la **lisibilité du code** (modules `mount*` par domaine) et par la **documentation** maintenue en parallèle pour éviter la dépendance à une seule personne pour l’installation ou le déploiement. Les scripts npm centralisés (`dev:all`, `test`, `test:security`) standardisent les vérifications avant livraison. Cette méthode a permis de traiter en priorité les flux critiques (connexion, persistance, CORS) avant d’enrichir l’expérience utilisateur sur le fil et la messagerie.

---

## 3. Environnement technique et organisation du code

### 3.1 Stack logicielle

Le **frontend** est développé avec **React 18** et **TypeScript**, empaqueté par **Vite**. L’interface s’appuie sur **Tailwind CSS** et des composants accessibles (Radix UI). Le routage est assuré par **React Router**. Les appels HTTP vers l’API passent par un client générique qui ajoute le header `Authorization: Bearer` lorsqu’un jeton est présent ; la base d’URL est configurable par `VITE_API_URL`.

Le **backend** est une application **Node.js** utilisant **Express**. Elle expose des routes sous le préfixe `/api`, sert les fichiers uploadés sous `/upload`, et attache un serveur **WebSocket** sur le chemin `/ws`. La persistance utilise **MySQL** via le pilote **mysql2** ; les migrations légères au démarrage complètent le schéma (colonnes et tables manquantes). L’authentification par message WebSocket exige un message initial de type `auth` contenant le JWT, puis le serveur associe la socket à un identifiant utilisateur.

Les scripts npm à la racine permettent de lancer le front seul (`npm run dev`), ou le front et le backend ensemble (`npm run dev:all`). Le build de production du frontend est obtenu par `npm run build`.

### 3.2 Structure du dépôt

Le dossier `src/` regroupe les pages, les composants métier (fil, messages, profil, administration), les contextes React (notamment l’authentification), et les services d’accès aux données. Le dossier `backend/` contient le point d’entrée `server.js`, les routes par domaine (`auth`, `users`, `posts`, `messages`, `servers`, `friends`, `upload`, `admin`, etc.), les middlewares (`authMiddleware`, `adminMiddleware`), et les utilitaires (défis de connexion à deux facteurs, envoi d’e-mails, normalisation téléphonique pour le SMS).

La documentation est répartie entre le `README.md` principal, des guides dans `Docs/` (installation, Docker base de données, déploiement, authentification), et le dossier `Docs/Architecture` pour le document d’architecture détaillé incluant diagrammes UML et analyse STRIDE.

---

## 4. Réalisation fonctionnelle

### 4.1 Authentification et cycle de vie du compte

Le parcours d’inscription crée un utilisateur avec vérification d’e-mail : jusqu’à confirmation, le compte peut rester avec `email_verified` à faux selon la logique métier. Un lien signé ou token permet la route `POST /api/verify-email`. La connexion compare le mot de passe avec **bcrypt** ; si un second facteur est requis (configuration globale et préférences utilisateur), le serveur crée une **session de challenge** en mémoire, envoie un code par e-mail ou SMS, et ne délivre le JWT qu’après validation via `POST /api/login/verify`. Des mécanismes de renvoi de code et de limitation de fréquence protègent contre l’abus. Les comptes peuvent être temporairement verrouillés après trop de tentatives échouées.

Les **JWT** portent typiquement l’identifiant utilisateur et sont vérifiés sur les routes protégées. Le rôle administrateur est contrôlé par une requête en base dans `adminMiddleware`, et non seulement par le contenu du jeton, ce qui limite le risque d’élévation de privilèges si le rôle change côté serveur.

### 4.2 Fil de publications et contenu

Les utilisateurs authentifiés peuvent créer des publications ; le fil agrège les contenus selon les règles implémentées dans les routes `posts`. Les uploads d’images passent par **multer** avec une limite de taille configurable, et les fichiers sont stockés sur disque dans un répertoire dédié.

### 4.3 Messagerie et temps réel

La messagerie s’appuie sur les routes métier et sur le canal WebSocket pour la diffusion en temps réel au sein des canaux. L’ordre des opérations côté client impose de s’authentifier sur le socket avant d’émettre des messages applicatifs, ce qui évite d’associer des actions à une identité anonyme.

### 4.4 Observabilité

Lorsque la stack Grafana–Loki–Promtail est déployée, les journaux du backend peuvent être centralisés pour recherche et corrélation. Cette capacité améliore la capacité d’audit après incident et complète les tests de sécurité ponctuels par une veille opérationnelle.

### 4.5 Bilan fonctionnel par rapport au cahier des charges

Le cahier des charges du dépôt énumère des fonctionnalités étendues (appels vocaux et vidéo, partage d’écran, etc.). Le projet livré met l’accent sur la **solidité** des fondations : authentification complète avec vérification d’e-mail et 2FA paramétrable, fil d’actualité, messagerie structurée et temps réel. Certaines fonctionnalités avancées peuvent être partiellement implémentées ou réservées à des itérations ; le rapport technique honnête consiste à dire que la **valeur principale** du livrable réside dans la **chaîne bout en bout** opérationnelle (du navigateur à la base) et dans la qualité de la documentation pour l’installer et la sécuriser. Les écarts éventuels avec une grille de spécifications initiale sont compensés par la traçabilité dans le dépôt et par les possibilités d’extension décrites dans le document d’architecture.

---

## 5. Difficultés rencontrées et solutions

### 5.1 Environnement de développement et base de données

La dépendance à **MySQL** impose que le moteur soit démarré et accessible avec les identifiants du fichier `backend/.env`. Les erreurs de type « connexion refusée » sont fréquentes lors des premières installations locales, notamment sous Windows avec des piles XAMPP ou WAMP. La solution a consisté à documenter précisément les étapes dans le guide d’installation, à afficher des messages d’erreur explicites côté API lorsque la base est indisponible, et à proposer une alternative **Docker** pour la base dans la documentation du projet. Les **migrations automatiques** au démarrage réduisent les écarts entre environnements, mais supposent néanmoins un schéma initial cohérent : cette contrainte a parfois nécessité de clarifier l’ordre de création des tables pour les nouveaux développeurs.

### 5.2 CORS et déploiement multi-origines

En passant du développement local (souvent un seul hôte ou des ports différents) à un déploiement où le frontend et le backend ont des URL distinctes, les navigateurs appliquent strictement la politique **CORS**. Une origine mal renseignée dans `FRONTEND_URL` provoque des requêtes bloquées sans message toujours limpide pour l’utilisateur final. Le travail de configuration systématique de cette variable pour chaque environnement (développement, préproduction, production) et la vérification des en-têtes ont été une difficulté récurrente, résolue par la documentation de déploiement et des tests manuels sur le navigateur avec les outils de développement réseau.

### 5.3 Second facteur, SMTP et SMS

La mise en œuvre du **2FA** et de la vérification d’e-mail dépend fortement de **SMTP** : sans serveur mail configuré, les codes ou liens ne partent pas vers une boîte réelle. Le projet gère un mode de repli où les informations sensibles de développement peuvent apparaître dans les logs serveur, ce qui est acceptable en local mais interdit en production. La configuration de fournisseurs (Gmail en mot de passe d’application, ou SMTP institutionnel) a représenté un temps non négligeable. Pour le **SMS**, la normalisation des numéros et l’intégration d’un fournisseur externe ajoutent de la complexité et des variables d’environnement supplémentaires.

### 5.4 Sessions de challenge en mémoire

Les défis de connexion à deux étapes sont stockés dans une **structure en mémoire** côté serveur. Ce choix simplifie l’implémentation et évite une table supplémentaire, mais il introduit des limites : un **redémarrage** du processus invalide les sessions en cours, et une **montée en charge horizontale** (plusieurs instances Node derrière un répartiteur) ne partage pas cet état sans magasin externe type Redis. La difficulté a été d’accepter ces compromis pour le périmètre du projet tout en les documentant comme dette technique pour une industrialisation future.

### 5.5 WebSocket et authentification

L’association d’une connexion WebSocket à un utilisateur authentifié exige un protocole clair : envoi d’un message `auth` avec le JWT avant toute action métier. Les erreurs d’ordre des messages ou les jetons expirés ont nécessité des tests manuels et une gestion d’erreur côté serveur pour renvoyer des messages structurés au client.

### 5.6 Cohérence de la documentation et du code

Entre le cahier des charges (par exemple longueur minimale du mot de passe parfois indiquée différemment) et le code effectif (`validatePassword` impose notamment au moins sept caractères avec règles de complexité), des écarts peuvent apparaître. La **source de vérité** reste le code et le fichier `backend/SECURITY.md` pour les secrets. Maintenir la documentation alignée représente un effort continu ; le présent rapport et le document d’architecture visent à réduire cette dérive.

### 5.7 Gestion du parallélisme frontend et backend

Le script `dev:all` lance simultanément Vite et le serveur Node. Les **ports** par défaut peuvent entrer en conflit avec d’autres applications locales ; le backend tente parfois d’écouter sur un port de repli si le port configuré est occupé, ce qui oblige à mettre à jour `VITE_API_URL` pour que le front pointe vers le bon port. Ce comportement, utile en développement, a demandé une attention particulière lors des démonstrations pour éviter une déconnexion apparente entre l’interface et l’API.

---

## 6. Tests automatisés et vérifications de sécurité

### 6.1 Stratégie de test

La stratégie repose sur trois piliers : des **tests unitaires** ciblés sur le frontend avec **Vitest**, une **vérification de syntaxe** et des tests Node pour le backend selon les scripts npm, et des **audits de vulnérabilités** des dépendances via `npm audit`. Un script agrégé `npm run test:security` enchaîne les tests et les audits avec un seuil d’échec sur les vulnérabilités **critiques**. Une **revue de code** documentée dans `Docs/SECURITE.md` porte sur l’absence d’injection SQL par concaténation et sur l’usage systématique de requêtes paramétrées et de `parsePositiveId` pour les identifiants.

### 6.2 Résultats des tests unitaires frontend (Vitest)

Exécution effectuée dans l’environnement de développement du projet (commande `npm run test:unit`, moteur Vitest 3.x).

Les **deux fichiers** de tests suivants ont été exécutés avec succès : `src/lib/authLoginResult.test.ts` et `src/lib/apiBase.test.ts`. Au total, **dix scénarios** ont été validés sans échec. Les tests sur `parseLoginResponse` vérifient la distinction entre une réponse directe avec JWT et une réponse exigeant une seconde étape (2FA), ainsi que la présence de métadonnées utiles en développement ou pour l’affichage (canal de livraison de l’e-mail, etc.). Les tests sur `normalizeApiBaseUrl` garantissent que l’URL de base de l’API se termine correctement par `/api`, sans duplication de segment, ce qui évite des erreurs silencieuses de routage vers le backend.

Ces tests ne couvrent pas l’intégralité de l’interface utilisateur ; ils sécurisent toutefois des fonctions purement logiques critiques pour la connexion et la configuration des appels réseau.

### 6.3 Résultats côté backend (Node test runner)

Le script `npm test` du backend invoque `node --test` sur les fichiers `test/*.test.js`. Dans l’état actuel du dépôt analysé, **aucun fichier de test nommé** n’a été exécuté comme suite : le rapport indique zéro test découvert, ce qui signifie soit l’absence de fichiers correspondant au motif, soit un répertoire de tests vide. La **validation de syntaxe** du serveur via la chaîne de commandes racine reste une barrière minimale contre les erreurs de frappe sur le point d’entrée.

**Lecture pour le rapport de projet :** la couverture automatisée du backend est un axe d’amélioration prioritaire (tests d’intégration sur les routes d’authentification, cas limites sur `parsePositiveId`, etc.).

### 6.4 Audits npm — résultats (exécution réelle)

Les commandes `npm audit --audit-level=critical` ont été lancées à la **racine** du projet et dans le dossier **backend**. Avec le seuil « critical », les deux commandes se sont **terminées avec succès** : aucune vulnérabilité classée **critique** n’a été détectée dans les rapports retournés par npm au moment de l’exécution.

**Racine (frontend / outillage) :** le rapport a tout de même listé **six** entrées de vulnérabilités connues, se répartissant en **deux niveaux modérés** et **quatre niveaux élevés** (high), concernant notamment des chaînes de dépendances indirectes comme `ajv`, `brace-expansion`, `flatted`, `minimatch`, `picomatch`, `rollup`. npm propose en général une correction partielle ou totale via `npm audit fix` ; certaines mises à jour peuvent impacter les versions d’outils de build.

**Backend :** le rapport a identifié **cinq** vulnérabilités, dont **une modérée** et **quatre élevées**, touchant notamment `brace-expansion`, `minimatch`, **nodemailer** (plusieurs avis incluant injection SMTP et problèmes de parsing), **tar** (via la chaîne de dépendances de `node-pre-gyp` liée à des modules natifs). Pour nodemailer, npm indique qu’une correction peut imposer une mise à jour avec changement de version majeur compatible (`npm audit fix --force` avec prudence).

**Interprétation :** l’absence de criticité au sens npm ne signifie pas l’absence de travail : les vulnérabilités **high** restent à traiter selon la politique de l’équipe (planification des mises à jour, veille sur les correctifs nodemailer). Dans un contexte de production, il conviendrait de planifier des exécutions régulières d’audit, idéalement intégrées à l’intégration continue.

### 6.5 Revue statique — injections et politique de mots de passe

Conformément à l’analyse rédigée dans `Docs/SECURITE.md`, les requêtes SQL utilisent des **placeholders** et `pool.execute` : les entrées utilisateur ne sont pas interpolées dans les chaînes SQL. Les identifiants numériques issus des paramètres d’URL ou du corps des requêtes sont filtrés par `parsePositiveId`, ce qui rejette les valeurs non entières positives. Les mots de passe doivent respecter une politique définie dans `validatePassword` : longueur minimale, présence de majuscules, minuscules, chiffres et caractère spécial, avec stockage **bcrypt**. Des limites de taille s’appliquent aux messages et commentaires, et **multer** borne la taille des fichiers uploadés.

### 6.6 Synthèse des tests de sécurité

Les tests automatisés disponibles valident des briques logiques côté client et passent intégralement. Les audits de dépendances ne remontent pas de vulnérabilités critiques au seuil choisi, mais signalent plusieurs vulnérabilités de gravité élevée à suivre. La revue statique du code et de la documentation interne conclut à une **bonne hygiène** sur le plan des injections SQL et de la séparation des rôles admin, avec des **résidus de risque** classiques des applications web : exposition du JWT si le navigateur est compromis par une faille XSS, nécessité de secrets forts en production, et limites du stockage des défis 2FA en mémoire pour une architecture multi-instance. Ces points sont détaillés dans le document d’architecture (modèle STRIDE) et dans `backend/SECURITY.md`.

---

## 7. Conclusion

Le projet SauccisApp a permis de concevoir et de livrer une application web complète, à la fois proche des usages des réseaux sociaux contemporains et pédagogiquement riche : association d’un client React moderne, d’une API Node.js structurée par domaines fonctionnels, d’une base MySQL, et d’un canal temps réel WebSocket soumis aux mêmes règles d’identité que le REST. Sur le plan de la sécurité, l’effort a porté sur l’authentification renforcée (hachage, jetons, second facteur, verrouillage de compte), sur la défense en profondeur côté données (requêtes paramétrées, validation des identifiants), et sur la documention des bonnes pratiques pour les secrets et le CORS.

Les difficultés les plus marquantes ont concerné l’alignement des environnements (base de données locale ou conteneurisée), la configuration des services externes pour les e-mails et les SMS, et la cohérence entre déploiement multi-origines et politique CORS. Le choix de stocker les défis de connexion en mémoire simplifie le développement mais dessine une limite claire pour une montée en charge ou une haute disponibilité ; c’est une piste naturelle pour des travaux ultérieurs. D’un autre côté, l’observabilité optionnelle et les journaux structurés offrent une base pour mieux comprendre le comportement du système une fois en service.

Les résultats des tests automatisés montrent une **couverture unitaire ciblée et réussie** sur des modules critiques du frontend, tandis que le backend gagnerait à être doté de tests d’intégration systématiques. Les audits npm confirment l’intérêt d’une **veille continue** sur les dépendances : même sans criticité au sens du registre npm, les alertes de gravité élevée appellent des mises à jour planifiées et des validations de non-régression. Dans l’ensemble, le livrable atteint les objectifs d’un projet de fin d’études ambitieux tout en laissant ouvertes des perspectives professionnalisantes : durcissement du pipeline CI, tests de charge, durcissement des en-têtes HTTP, et éventuelle migration vers des sessions basées sur cookies httpOnly si le modèle de menaces l’exige.

Ce rapport clos la phase de synthèse technique ; il peut être joint au document d’architecture et au cahier des charges pour constituer le dossier complet du projet SauccisApp.

---

## 8. Bibliographie et références internes

Références utiles au sein du dépôt : fichier `README.md` pour l’installation et les scripts ; `Docs/Architecture/DOCUMENT_ARCHITECTURE.md` pour les diagrammes UML et l’analyse STRIDE ; `Docs/SECURITE.md` et `backend/SECURITY.md` pour les vérifications et recommandations de sécurité ; `Docs/GUIDE_INSTALLATION.md` et `Docs/DEPLOI.md` pour le déploiement ; `Docs/CAHIER_DES_CHARGES.md` pour les spécifications initiales.

