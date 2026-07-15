# RAPPORT TECHNIQUE FINAL : CONCEPTION, ARCHITECTURE ET SÉCURISATION DE SAUCCISAPP

**Projet de Fin d'Études — Diplôme d'Ingénieur en Génie Logiciel**  
**Organisme d'accueil :** Département de Recherche et Développement Logiciel  
**Auteur :** [Nom de l'Étudiant à compléter]  
**Encadrant Académique :** [Nom de l'Encadrant à compléter]  
**Encadrant Professionnel :** [Nom du Tuteur à compléter]  
**Date de soutenance :** Juillet 2026  
**Version du document :** 2.0.0  

---

## TABLE DES MATIÈRES

1. **PARTIE I : INTRODUCTION ET CONTEXTE STRATÉGIQUE**
   - 1.1 Introduction Générale et Problématique
   - 1.2 Contexte d'Émergence et Genèse du Projet SauccisApp
   - 1.3 Cahier des Charges Fonctionnel Exhaustif
   - 1.4 Analyse des Besoins Non Fonctionnels et Contraintes Système

2. **PARTIE II : ÉTUDE COMPARATIVE ET JUSTIFICATION DE LA STACK TECHNIQUE**
   - 2.1 Étude Comparative de l'Existant (Instagram, Discord, Slack, Mastodon)
   - 2.2 Justification Approfondie de la Stack Technique Frontend (React, TypeScript, Vite)
   - 2.3 Justification Approfondie de la Stack Technique Backend (Node.js, Express, WebSockets)
   - 2.4 Justification Approfondie de la Solution de Persistance (MySQL)
   - 2.5 Justification Approfondie de la Pile d'Observabilité (Grafana, Loki, Promtail)
   - 2.6 Outils de Développement, d'Intégration et de Qualité Logicielle
   - 2.7 Synthèse de la Cohérence Globale et Synergie de la Stack

3. **PARTIE III : ARCHITECTURE LOGICIELLE ET MODÉLISATION UML COMPLÈTE**
   - 3.1 Diagramme de Cas d'Utilisation (Use Case Diagram)
   - 3.2 Diagramme de Classes Physique (Class Diagram)
   - 3.3 Diagramme de Composants (Component Diagram)
   - 3.4 Diagramme de Déploiement Physique (Deployment Diagram)
   - 3.5 Diagramme de Paquets Logiciels (Package Diagram)
   - 3.6 Diagrammes de Séquence Détaillés (Flux d'Authentification, 2FA, Upload, WebSocket)
   - 3.7 Diagramme d'Activité (Activity Diagram)
   - 3.8 Diagramme d'État-Transition (State Machine Diagram)

4. **PARTIE IV : SÉCURITÉ, CRYPTOGRAPHIE ET MODÈLE DE MENACES STRIDE**
   - 4.1 Cryptographie Appliquée et Chiffrement des Données
   - 4.2 Gestion des Sessions et Sécurisation des Jetons JWT
   - 4.3 Génération de Secrets et Protection contre le Brute-Force
   - 4.4 Chiffrement des Flux de Communication (HTTPS, WSS)
   - 4.5 Modèle de Menaces STRIDE (Analyse Détaillée par Catégorie)
   - 4.6 Mécanismes de Défense Implémentés dans le Code Source

5. **PARTIE V : MAQUETTES ET DESIGN D'INTERFACE (UX/UI)**
   - 5.1 Principes Ergonomiques, Accessibilité et Thématiques
   - 5.2 Captures d'écran de l'application réalisée
   - 5.3 Analyse Fonctionnelle et Ergonomique des Écrans de l'Application Réalisée
   - 5.4 Conception UI/UX avec Figma

6. **PARTIE VI : DIFFICULTÉS RENCONTRÉES, SOLUTIONS ET RETOURS D'EXPÉRIENCE**
   - 6.1 Synchronisation d'État Temps Réel (WebSockets et React)
   - 6.2 Problématiques de Délivrabilité SMTP et SMS (Stratégies de Repli)
   - 6.3 Gestion Fine du CORS et Sécurisation des Cookies Multi-Origines
   - 6.4 Conflits de Ports en Environnement de Développement Parallèle
   - 6.5 Analyse de la Dette Technique et Limites de l'Architecture en Mémoire

7. **PARTIE VII : CONCLUSION ET PERSPECTIVES**
   - 7.1 Bilan Technique et Fonctionnel du Projet
   - 7.2 Compétences Acquises et Retours d'Expérience Pédagogique
   - 7.3 Perspectives d'Évolution Technologique et Fonctionnelle
     - 7.3.1 Évolutions de l'Architecture Technique
     - 7.3.2 Évolutions Fonctionnelles
     - 7.3.3 Transition vers une Application Desktop avec Electron

8. **BIBLIOGRAPHIE ET RÉFÉRENCES**

9. **PARTIE IX : ANNEXES TECHNIQUES - EXTRAITS DE CODE SOURCE CLÉS**
   - 9.1 Annexe 1 : Hachage et Validation Sécurisée des Mots de Passe (Bcrypt & Regex)
   - 9.2 Annexe 2 : Authentification et Routage WebSocket en Temps Réel
   - 9.3 Annexe 3 : Initialisation et Signalisation WebRTC pour les Appels Vocaux/Vidéo
   - 9.4 Annexe 4 : Guide d'Intégration de Figma et Flux de Travail UI/UX

---

## PARTIE I : INTRODUCTION ET CONTEXTE STRATÉGIQUE

### 1.1 Introduction Générale et Problématique

Le paysage des technologies du web social a connu une mutation profonde au cours de la dernière décennie. Les utilisateurs ne se contentent plus de consommer passivement du contenu ou d'utiliser des outils de messagerie isolés. Ils recherchent des espaces hybrides capables de fusionner la publication asynchrone de contenus multimédias hautement qualitatifs et la communication synchrone en temps réel au sein de communautés structurées. 

La problématique majeure réside dans la fragmentation de l'expérience utilisateur. Actuellement, pour partager des moments de vie sous forme de photographies et interagir de manière esthétique, les utilisateurs se tournent vers des plateformes comme Instagram. Parallèlement, pour organiser des sessions de jeu, des groupes de travail ou des discussions instantanées structurées par thématiques, ils doivent migrer vers des applications comme Discord ou Slack. Cette rupture d'expérience impose une double gestion des identités, une dispersion des données personnelles et une friction constante lors de la navigation entre plusieurs applications.

De plus, la centralisation extrême des géants du web (les GAFAM) soulève des questions cruciales de souveraineté des données, de respect de la vie privée et de sécurité. Les architectures propriétaires de ces plateformes masquent souvent des modèles économiques basés sur le profilage publicitaire intrusif, tout en offrant peu de garanties sur la robustesse des protocoles d'authentification et de stockage des données face aux cybermenaces modernes.

C'est dans ce contexte que s'inscrit le projet **SauccisApp**. L'objectif de ce travail de fin d'études est de concevoir, développer et sécuriser une plateforme web sociale alternative et hybride. SauccisApp propose de réunir le meilleur des deux mondes : un fil d'actualité visuel et dynamique inspiré d'Instagram, et un espace communautaire structuré en serveurs et salons textuels/vocaux inspiré de Discord. L'accent est mis sur la robustesse de l'architecture logicielle, la fluidité de l'expérience utilisateur et l'implémentation rigoureuse de mécanismes de sécurité avancés (authentification à double facteur, requêtes paramétrées, chiffrement des flux et observabilité de type SIEM).

---

### 1.2 Contexte d'Émergence et Genèse du Projet SauccisApp

La genèse de SauccisApp découle d'un constat simple fait par les communautés de développeurs et d'étudiants : le besoin d'un outil d'échange qui ne soit ni purement professionnel (comme Slack), ni purement axé sur le divertissement visuel individuel (comme Instagram), ni exclusivement orienté vers les joueurs (comme Discord à ses débuts). Il existait un espace pour une plateforme polyvalente, légère, open-source et hautement sécurisée, capable d'être déployée de manière autonome par des organisations, des universités ou des cercles d'amis.

Le projet a été initié avec la volonté de maîtriser l'ensemble de la chaîne de valeur d'une application web moderne (Full-Stack). Du point de vue académique, ce projet représente un cas d'école idéal car il confronte les concepteurs à des défis techniques variés et complexes :
- La gestion de la persistance de données hautement relationnelles (utilisateurs, publications, commentaires, serveurs, salons, messages, relations d'amitié).
- L'implémentation de protocoles de communication bidirectionnels et à faible latence (WebSockets) pour le chat en temps réel.
- La mise en place d'un pipeline d'ingestion et de traitement de fichiers multimédias (images de profil, images de publications) avec des contraintes de performance et de sécurité (détection de fichiers malveillants, redimensionnement, stockage optimisé).
- L'intégration de mécanismes de sécurité défensive (protection contre les injections SQL, les failles XSS, CSRF, le brute-force et l'élévation de privilèges).
- Le déploiement d'une infrastructure d'observabilité moderne permettant de centraliser et d'analyser les journaux d'événements (logs) à des fins de détection d'intrusions ou d'anomalies de fonctionnement.

SauccisApp n'est pas seulement une démonstration technique ; c'est une plateforme conçue pour être modulaire, évolutive et facilement maintenable grâce à l'application des meilleures pratiques de l'ingénierion logicielle.

---

### 1.3 Cahier des Charges Fonctionnel Exhaustif

Le périmètre fonctionnel de SauccisApp a été rigoureusement défini afin de garantir une couverture complète des besoins des utilisateurs tout en restant réaliste par rapport aux contraintes de temps d'un projet de fin d'études. Les spécifications fonctionnelles se structurent autour de six grands modules :

#### 1.3.1 Module d'Authentification et Gestion des Comptes
Ce module constitue la porte d'entrée de l'application et doit garantir l'identité de chaque acteur.
- **Inscription sécurisée** : Formulaire exigeant un nom d'utilisateur unique, une adresse e-mail valide, un mot de passe conforme à une politique de complexité stricte, et un numéro de téléphone optionnel (obligatoire si le second facteur par SMS est activé globalement).
- **Vérification d'e-mail** : After inscription, le compte est créé dans un état inactif (`email_verified = 0`). Un e-mail contenant un jeton unique et temporaire est envoyé à l'utilisateur. Le compte n'est activé qu'après validation de ce jeton via un endpoint dédié.
- **Connexion multi-facteurs (2FA)** : Authentification classique par mot de passe suivie, si activée par l'utilisateur ou exigée par la configuration globale, d'une étape de validation par code à usage unique (OTP) envoyé par e-mail ou SMS.
- **Verrouillage temporaire de compte** : En cas d'échecs de connexion répétés (seuil configurable), le compte est temporairement verrouillé pour bloquer les attaques par force brute. Un e-mail de déverrouillage est envoyé à l'utilisateur.
- **Gestion du profil** : Modification des informations personnelles (biographie, avatar, préférence de thème d'arrière-plan, activation/désactivation du 2FA).

#### 1.3.2 Module Publications (Style Instagram)
Ce module gère le partage asynchrone de contenus visuels.
- **Création de publications** : Upload d'une image accompagné d'une légende textuelle.
- **Fil d'actualité dynamique** : Affichage chronologique des publications des utilisateurs de la plateforme, avec chargement optimisé.
- **Interactions sociales** : Possibilité d'aimer (liker) une publication et d'ajouter des commentaires textuels sous celle-ci.
- **Gestion du contenu** : Modification de la légende ou suppression de la publication par son propriétaire.

#### 1.3.3 Module Serveurs et Salons (Style Discord)
Ce module permet la structuration de communautés en espaces privés ou publics.
- **Création de serveurs** : Un utilisateur peut créer un serveur, lui attribuer un nom et une icône personnalisée.
- **Gestion des salons** : Au sein d'un serveur, le propriétaire peut créer des salons de discussion textuels ou vocaux, et définir des limites d'utilisateurs.
- **Système d'invitation** : Génération de liens ou de mécanismes permettant à d'autres utilisateurs de rejoindre un serveur.

#### 1.3.4 Module Messagerie Directe et Relations d'Amitié
Ce module gère les interactions interpersonnelles privées.
- **Gestion des amis** : Envoi, acceptation, refus ou annulation de demandes d'ami. Liste des amis en ligne/hors ligne.
- **Discussions privées** : Canal de discussion direct et privé entre deux utilisateurs connectés.

#### 1.3.5 Module Temps Réel et Communication Instantanée
- **Chat en temps réel** : Envoi et réception instantanés de messages dans les salons de serveurs ou en messagerie directe grâce au protocole WebSockets.
- **Indicateurs de présence** : Notification en temps réel du statut des utilisateurs (en ligne, absent, hors ligne).

#### 1.3.6 Module d'Administration
- **Tableau de bord d'administration** : Interface réservée aux utilisateurs ayant le rôle `admin` en base de données, permettant la modération des contenus (suppression de posts, commentaires) et la gestion des utilisateurs (bannissement, modification des rôles).

---

### 1.4 Analyse des Besoins Non Fonctionnels et Contraintes Système

Les besoins non fonctionnels définissent les qualités requises du système pour assurer sa viabilité opérationnelle, sa sécurité et sa pérennité.

#### 1.4.1 Sécurité et Confidentialité
La sécurité est la contrainte non fonctionnelle la plus critique du projet.
- **Confidentialité des données** : Tous les mots de passe doivent être hachés avec un algorithme résistant aux attaques par dictionnaire et par force brute avant d'être stockés en base de données.
- **Intégrité des données** : Protection absolue contre les injections SQL sur tous les points d'entrée de l'API.
- **Sécurisation des flux** : Chiffrement obligatoire de toutes les communications réseau (HTTP et WebSockets) via les protocoles TLS (HTTPS/WSS).
- **Gestion des privilèges** : Contrôle d'accès strict sur l'ensemble des routes de l'API. Un utilisateur ne doit jamais pouvoir modifier ou supprimer une ressource (post, commentaire, message) dont il n'est pas le propriétaire, sauf s'il possède le rôle d'administrateur.

#### 1.4.2 Performance et Scalabilité
- **Temps de réponse** : L'API REST doit répondre en moins de 200 millisecondes pour les requêtes standards (hors traitement lourd d'images).
- **Latence du chat** : Les messages envoyés via WebSocket doivent être distribués aux destinataires en moins de 100 millisecondes.
- **Optimisation des ressources** : Le serveur doit être capable de gérer des connexions WebSocket simultanées sans effondrement de la mémoire vive, en utilisant un modèle d'E/S non bloquant.

#### 1.4.3 Disponibilité et Robustesse
- **Tolérance aux pannes de services externes** : Si le serveur SMTP ou le fournisseur de SMS est indisponible, l'application ne doit pas planter. Elle doit journaliser l'erreur et, en mode de développement, proposer un mécanisme de contournement (affichage du code dans la console) pour ne pas bloquer les tests.
- **Gestion des erreurs de base de données** : En cas de déconnexion temporaire de la base de données MySQL, le backend Express doit tenter de se reconnecter proprement et renvoyer un code d'erreur HTTP 503 (Service Unavailable) explicite au client, plutôt que de s'arrêter brutalement.

#### 1.4.4 Ergonomie et Accessibilité
- **Responsive Design** : L'interface utilisateur doit être perfectly exploitable sur tous les types d'écrans (ordinateurs de bureau, tablettes, smartphones).
- **Thématisation** : Support natif d'un thème sombre (dark mode) et d'un thème clair, respectant les préférences système de l'utilisateur ou ses choix explicites enregistrés dans son profil.
- **Accessibilité (WCAG)** : Utilisation de balises HTML sémantiques et de contrastes de couleurs suffisants pour garantir l'accessibilité aux personnes malvoyantes.

---

## PARTIE II : ÉTUDE COMPARATIVE ET JUSTIFICATION DE LA STACK TECHNIQUE

### 2.1 Étude Comparative de l'Existant (Instagram, Discord, Slack, Mastodon)

Afin de concevoir une plateforme pertinente, il est indispensable d'analyser les forces et faiblesses des solutions leaders du marché. Cette étude comparative permet de positionner SauccisApp et de guider ses choix architecturaux.

#### 2.1.1 Instagram
- **Forces** : Interface utilisateur extrêmement épurée et centrée sur le visuel ; algorithme de recommandation puissant ; forte viralité ; messagerie directe intégrée.
- **Faiblesses** : Absence totale de structuration communautaire (pas de serveurs ni de canaux thématiques) ; modèle économique intrusif basé sur l'exploitation des données personnelles ; code source propriétaire et opaque ; impossibilité d'auto-hébergement.
- **Architecture** : Propriétaire, hautement distribuée, s'appuyant sur des technologies comme Python (Django) côté backend et des bases de données massives (Cassandra, PostgreSQL optimisé).

#### 2.1.2 Discord
- **Forces** : Structuration communautaire exceptionnelle via des serveurs, catégories et salons ; protocole de communication temps réel extrêmement performant (WebSockets pour le chat, WebRTC pour la voix/vidéo) ; intégration de bots.
- **Faiblesses** : Interface parfois jugée complexe ou intimidante pour les utilisateurs non-joueurs ; absence de fil de publications asynchrones de type "réseau social" (les partages d'images se perdent dans le flux continu du chat) ; centralisation des données sur les serveurs de Discord ; modèle propriétaire.
- **Architecture** : Backend basé sur Elixir (pour la gestion des connexions WebSocket massives), Go, C++ et Python. Utilisation intensive de bases de données NoSQL (ScyllaDB, Cassandra) pour le stockage des milliards de messages.

#### 2.1.3 Slack
- **Forces** : Outil de collaboration professionnelle de référence ; intégrations d'applications tierces très riches ; fils de discussion (threads) structurés.
- **Faiblesses** : Coût prohibitif pour les petites structures ou les cercles d'amis ; interface très orientée "travail" peu propice aux échanges sociaux informels ou visuels ; pas de fil d'actualité de type réseau social ; modèle propriétaire et de base de données centralisé.
- **Architecture** : Principalement basée sur PHP/Hack côté backend, avec des bases de données MySQL hautement partitionnées et des technologies de mise en cache intensives (Memcached, Redis).

#### 2.1.4 Mastodon
- **Forces** : Plateforme sociale décentralisée et fédérée (protocole ActivityPub) ; respect de la vie privée ; open-source ; possibilité d'auto-hébergement.
- **Faiblesses** : Expérience utilisateur complexe due au concept de fédération et d'instances ; absence de salons de discussion temps réel structurés de type Discord ; courbe d'apprentissage abrupte pour le grand public.
- **Architecture** : Ruby on Rails côté backend, React côté frontend, PostgreSQL pour la persistance et Redis pour la gestion des files d'attente et du cache.

#### Positionnement de SauccisApp
SauccisApp se positionne à l'intersection de ces solutions. Elle emprunte à **Instagram** son fil de publications épuré et visuel pour le partage asynchrone, et à **Discord** sa structure communautaire de serveurs et salons pour les échanges synchrones en temps réel. Contrairement aux géants propriétaires, SauccisApp est conçue pour être légère, open-source, facilement auto-hébergeable et dotée d'une architecture transparente et auditable, garantissant un contrôle total sur les données et la sécurité.

---

### 2.2 Justification Approfondie de la Stack Technique Frontend (React, TypeScript, Vite)

Le choix de l'écosystème frontend répond à des impératifs de performance, de maintenabilité et de confort de développement (Developer Experience - DX).

#### 2.2.1 React (vs Angular et Vue.js)
React a été sélectionné comme bibliothèque de construction de l'interface utilisateur pour plusieurs raisons majeures :
- **Architecture basée sur les composants** : React encourage la création de composants UI réutilisables, autonomes et facilement testables. Dans SauccisApp, des éléments comme `PostCard`, `ChannelSidebar` ou `MessageView` sont des composants isolés qui facilitent grandement la maintenance du code.
- **Virtual DOM (Document Object Model)** : React utilise un DOM virtuel en mémoire pour optimiser les mises à jour de l'affichage. Lors de la réception de messages en temps réel via WebSocket, React calcule la différence minimale (diffing) entre le DOM réel et le DOM virtuel, et ne met à jour que les éléments modifiés. Cela garantit une interface fluide sans saccades, même lors de flux de messages intenses.
- **Écosystème riche** : L'écosystème React offre des bibliothèques de haute qualité pour la gestion des formulaires (`react-hook-form`), le routage (`react-router-dom`) et les composants d'interface accessibles (`@radix-ui`).
- **Comparaison** : Angular a été écarté car jugé trop lourd et rigide pour un projet de cette envergure, imposant une courbe d'apprentissage élevée et un surcoût de performance. Vue.js était une alternative viable, mais React a été préféré pour sa plus grande maturité, sa communauté plus vaste et son intégration transparente avec TypeScript.

#### 2.2.2 TypeScript (vs JavaScript standard)
L'utilisation de TypeScript à la place de JavaScript standard apporte une sécurité de typage cruciale pour un projet d'ingénierie logicielle.
- **Détection précoce des erreurs** : Le compilateur TypeScript identifie les erreurs de typage, les propriétés manquantes ou les appels de fonctions invalides dès la phase de saisie du code, bien avant l'exécution dans le navigateur.
- **Auto-documentation et refactoring** : Les types servent de documentation vivante. Lors de l'évolution du modèle de données (par exemple, l'ajout d'un champ dans l'objet `User`), TypeScript signale instantanément tous les fichiers frontend qui doivent être mis à jour, sécurisant ainsi les phases de refactoring.
- **Contrats d'interface stricts** : TypeScript permet de définir des interfaces précises pour les données échangées avec l'API (par exemple, les types `AuthUser`, `Post`, `Server`, `Channel`). Cela garantit que le frontend manipule des données dont la structure est rigoureusement conforme aux réponses attendues du backend.

#### 2.2.3 Vite (vs Webpack / Create React App)
Vite a révolutionné l'outillage frontend et s'impose naturellement face aux solutions historiques comme Webpack.
- **Vitesse de démarrage et de build** : Contrairement à Webpack qui doit analyser et packager l'intégralité de l'application avant de démarrer le serveur de développement, Vite utilise les modules ES natifs (ESM) du navigateur. Il ne compile à la volée que les fichiers réellement demandés par la page active. Le démarrage du serveur est quasi-instantané (quelques millisecondes contre plusieurs dizaines de secondes pour Webpack).
- **Hot Module Replacement (HMR) ultra-rapide** : Lors de la modification d'un composant, Vite met à jour uniquement ce composant dans le navigateur sans recharger la page entière ni perdre l'état de l'application (par exemple, l'utilisateur reste connecté et le salon de chat actif reste ouvert).
- **Build de production optimisé** : Vite s'appuie sur Rollup pour générer un build de production hautement optimisé, avec des techniques de découpage de code (code-splitting) et d'élimination de code mort (tree-shaking) extrêmement performantes.

---

### 2.3 Justification Approfondie de la Stack Technique Backend (Node.js, Express, WebSockets)

Le backend de SauccisApp doit être capable de gérer à la fois des requêtes HTTP REST classiques et un volume important de connexions de données persistantes bidirectionnelles pour le temps réel.

#### 2.3.1 Node.js (vs Python/Django ou Java/Spring Boot)
Node.js est un environnement d'exécution JavaScript côté serveur basé sur le moteur V8 de Google Chrome.
- **Modèle d'E/S non bloquant et orienté événements** : Node.js utilise un thread unique combiné à une boucle d'événements (Event Loop). Lorsqu'une requête nécessite une opération d'E/S (comme une lecture en base de données MySQL ou un accès disque pour un fichier uploadé), Node.js délègue cette tâche au système d'exploitation et continue de traiter d'autres requêtes entrantes. Une fois l'opération d'E/S terminée, un callback est poussé dans la file d'attente pour finaliser le traitement. Ce modèle est particulièrement adapté aux applications de chat temps réel où de nombreuses connexions restent ouvertes en attente de messages, car il consomme extrêmement peu de ressources système par rapport au modèle multi-threadé traditionnel (un thread par connexion) de Java ou Python.
- **Unification du langage (Isomorphic JavaScript)** : Utiliser JavaScript sur l'ensemble de la stack (frontend et backend) permet de partager des concepts, de simplifier le travail des développeurs et de réduire le contexte mental nécessaire pour passer du code client au code serveur.

#### 2.3.2 Express (vs NestJS ou Fastify)
Express est le framework web minimaliste et flexible de référence pour Node.js.
- **Simplicité et modularité** : Express n'impose pas de structure rigide. Il permet d'organiser le code de manière logique en montant des routeurs par domaine fonctionnel (par exemple, `mountAuth`, `mountPosts`, `mountServers`).
- **Écosystème de middlewares** : Express dispose d'une quantité phénoménale de middlewares éprouvés en production pour gérer des tâches courantes : gestion du CORS (`cors`), parsing du JSON (`express.json`), gestion des uploads de fichiers (`multer`), ou journalisation des requêtes (`morgan` ou notre logger personnalisé).
- **Comparaison** : NestJS a été écarté car sa structure fortement inspirée d'Angular (décorateurs, injection de dépendances complexe) était surdimensionnée pour ce projet et aurait ralenti le développement. Fastify était une excellente alternative pour ses performances, mais Express a été choisi pour sa documentation exhaustive et sa compatibilité universelle avec les bibliothèques tierces.

#### 2.3.3 WebSockets natifs (`ws`) (vs Socket.io ou Server-Sent Events)
Pour la communication temps réel, le protocole WebSockets est indispensable.
- **Communication bidirectionnelle complète (Full-Duplex)** : Contrairement à HTTP qui fonctionne sur un modèle requête-réponse initié exclusivement par le client, WebSockets permet au serveur d'envoyer des données au client de manière proactive dès qu'un événement survient (par exemple, la réception d'un nouveau message dans un salon).
- **Légèreté et faible latence** : Une fois la poignée de main (handshake) HTTP initiale réussie, la connexion est établie et les données sont échangées sous forme de trames légères sans les en-têtes HTTP massifs (headers, cookies, user-agent) répétés à chaque requête. Cela réduit drastiquement la bande passante et la latence.
- **Pourquoi la bibliothèque `ws` plutôt que Socket.io ?** : Socket.io apporte une couche d'abstraction (reconnexion automatique, repli sur le long polling, gestion de "rooms" virtuelle). Cependant, il introduit un protocole propriétaire au-dessus de WebSockets, imposant l'utilisation du client Socket.io spécifique côté frontend. La bibliothèque `ws` est une implémentation pure, extrêmement rapide et conforme aux standards WebSockets du W3C. Elle permet d'écrire une logique de routage et de gestion de salons sur mesure, offrant un contrôle total sur les performances et la sécurité (notamment l'authentification par token).

---

### 2.4 Justification Approfondie de la Solution de Persistance (MySQL)

Le choix du système de gestion de base de données (SGBD) est structurant pour la cohérence et la durabilité des données de l'application.

#### 2.4.1 MySQL (vs PostgreSQL et MongoDB)
MySQL est l'un des SGBD relationnels les plus populaires et éprouvés au monde.
- **Nature hautement relationnelle des données** : Les données de SauccisApp sont intrinsèquement liées par des relations complexes :
  - Un utilisateur possède plusieurs publications, commentaires, messages directs.
  - Un utilisateur appartient à plusieurs serveurs via une relation plusieurs-à-plusieurs.
  - Un serveur contient plusieurs salons (un-à-plusieurs).
  - Un salon contient plusieurs messages (un-à-plusieurs).
  - Les relations d'amitié unissent deux utilisateurs.
  Les bases de données relationnelles excellent dans la modélisation de ces structures grâce aux clés étrangères et aux jointures SQL.
- **Transactions ACID (Atomicité, Cohérence, Isolation, Durabilité)** : Le moteur de stockage InnoDB de MySQL garantit le respect strict des propriétés ACID. Lors d'opérations sensibles (comme la création d'un serveur qui implique l'insertion du serveur, la création automatique d'un salon `#general` par défaut, et l'ajout du créateur comme membre administrateur du serveur), toutes les requêtes doivent réussir ensemble ou échouer sans laisser la base de données dans un état incohérent.
- **Comparaison avec MongoDB (NoSQL Document)** : MongoDB stocke les données sous forme de documents JSON flexibles. Bien que performant pour des données peu structurées ou des lectures simples, il gère difficilement les relations complexes et les jointures fréquentes. L'utilisation de MongoDB pour SauccisApp aurait imposé une duplication massive des données (dénormalisation) ou des requêtes multiples complexes côté applicatif pour reconstruire les relations, augmentant le risque d'incohérence.
- **Comparaison avec PostgreSQL** : PostgreSQL est un SGBD relationnel extrêmement puissant et doté de fonctionnalités avancées. Cependant, MySQL a été préféré pour sa légèreté, sa facilité d'administration et de déploiement dans des environnements d'hébergement mutualisés ou managés d'entrée de gamme, ainsi que pour sa parfaite adéquation avec le pilote Node.js `mysql2` qui supporte nativement les requêtes paramétrées et les promesses.

---

### 2.5 Justification Approfondie de la Pile d'Observabilité (Grafana, Loki, Promtail)

L'observabilité est un pilier moderne de l'ingénierie logicielle et de la sécurité opérationnelle. Elle permet de passer d'une posture réactive (attendre que les utilisateurs signalent un bug ou qu'une faille soit exploitée) à une posture proactive.

#### 2.5.1 Le concept de SIEM léger (Security Information and Event Management)
Dans une infrastructure d'entreprise, un SIEM centralise les logs de dizaines d'équipements pour détecter des attaques complexes. Pour SauccisApp, l'intégration d'une pile composée de **Promtail**, **Loki** et **Grafana** fait office de SIEM léger :
- **Promtail** : C'est l'agent de collecte. Installé sur la machine hébergeant le backend, il surveille en continu les fichiers de logs générés par l'application Express (notamment les sorties de notre middleware `httpRequestLogger` et les erreurs système). Il applique des étiquettes (labels) comme l'environnement (dev, prod), le nom de l'application, ou le niveau de log (info, warn, error), puis pousse ces flux vers Loki.
- **Loki** : Développé par Grafana Labs, Loki est un système de centralisation et d'indexation des logs optimisé pour l'efficacité. Contrairement à Elasticsearch (pile ELK) qui indexe l'intégralité du contenu des messages (ce qui consomme énormément de CPU et d'espace disque), Loki n'indexe que les métadonnées (les labels de Promtail). Le contenu des logs est compressé et stocké de manière très économique, tout en restant interrogeable via le langage de requête LogQL.
- **Grafana** : C'est l'interface de visualisation. Il se connecte à Loki comme source de données et permet de construire des tableaux de bord dynamiques. On peut y visualiser en temps réel le taux de requêtes HTTP par seconde, la répartition des codes de statut (2xx, 4xx, 5xx), les tentatives de connexion échouées (détection de brute-force), ou les erreurs fatales du serveur.

Cette pile apporte une valeur inestimable pour la sécurité : elle permet de corréler des événements (par exemple, une hausse brutale des erreurs 401 sur `/api/login` suivie d'une requête réussie sur `/api/admin` depuis la même adresse IP) et de lever des alertes immédiates.

---

### 2.6 Outils de Développement, d'Intégration et de Qualité Logicielle

Pour garantir un code de haute qualité, conforme aux standards de l'industrie, plusieurs outils ont été intégrés au flux de travail de SauccisApp.

#### 2.6.1 Gestion de versions avec Git et Git Flow
Git est utilisé pour le suivi des modifications du code source. La méthodologie Git Flow (ou une variante simplifiée adaptée) structure le travail :
- La branche `main` représente l'état stable et déployé en production.
- La branche `develop` centralise les fonctionnalités en cours d'intégration.
- Des branches de fonctionnalités (`feature/nom-feature`) sont créées pour chaque tâche du cahier des charges, puis fusionnées dans `develop` via des requêtes de tirage (Pull Requests) après revue de code.

#### 2.6.2 Qualité du code : ESLint et Prettier
- **ESLint** : Analyse statiquement le code JavaScript et TypeScript pour détecter les mauvaises pratiques, les variables inutilisées, les promesses non gérées ou les entorses aux règles de style définies par l'équipe.
- **Prettier** : Formateur de code automatique qui garantit une mise en page uniforme (indentation, points-virgules, guillemets) sur l'ensemble des fichiers du dépôt, évitant ainsi les débats stériles lors des revues de code et facilitant la lecture des diffs Git.

#### 2.6.3 Suites de tests : Vitest et Node Test Runner
La robustesse fonctionnelle est validée par des tests automatisés.
- **Vitest** : Un framework de test ultra-rapide conçu spécifiquement pour fonctionner avec Vite. Il est utilisé côté frontend pour exécuter des tests unitaires sur les fonctions utilitaires et les services de l'application (comme la validation des réponses d'authentification ou la normalisation des URL de l'API).
- **Node Test Runner** : Le lanceur de tests natif intégré à Node.js (depuis la version 18/20) est privilégié côté backend pour valider les comportements des utilitaires (comme le hachage, le formatage de numéros de téléphone ou la génération de défis 2FA) sans ajouter de dépendance externe lourde.

#### 2.6.4 Sécurité des dépendances : npm audit
Les dépendances tierces (packages npm) représentent une surface d'attaque majeure (attaques sur la chaîne d'approvisionnement ou Supply Chain). La commande `npm audit` est intégrée aux scripts de test pour analyser l'arbre des dépendances face à la base de données des vulnérabilités connues de GitHub (GHSA). Le script `npm run test:security` bloque le pipeline d'intégration si une vulnérabilité de niveau critique (critical) est détectée, imposant une mise à jour immédiate des packages concernés.

#### Tableau récapitulatif de la Stack Technique de SauccisApp

| Composant | Technologie | Version majeure | Rôle dans l'architecture | Avantage clé |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | **React** | 18.x | Bibliothèque d'interface utilisateur | Rendu déclaratif, DOM virtuel performant, composants réutilisables |
| **Langage Front** | **TypeScript** | 5.x | Sûreté de typage statique | Détection des erreurs à la compilation, refactoring sécurisé, auto-documentation |
| **Outil de Build** | **Vite** | 5.x | Serveur de développement et bundle | Hot Module Replacement (HMR) ultra-rapide, builds de production optimisés |
| **Design / UI** | **Tailwind CSS** | 3.x | Framework CSS utilitaire | Design rapide, responsive natif, charte graphique cohérente et légère |
| **Composants UI** | **Radix UI** | Primitives | Composants d'interface non stylisés et accessibles | Accessibilité native (normes WCAG, ARIA) et flexibilité de style |
| **Backend** | **Node.js** | 18.x / 20.x | Environnement d'exécution JavaScript | Modèle d'E/S non bloquant, boucle d'événements, haute performance |
| **Framework API** | **Express** | 4.x | Framework web minimaliste | Gestion simple des routes, middlewares extensibles, écosystème mature |
| **Temps Réel** | **ws (WebSockets)** | 8.x | Protocole de communication bidirectionnelle | Faible latence, trames légères, idéal pour le chat et la présence |
| **Appels Vocaux** | **WebRTC** | Standard W3C | Communication audio/vidéo en temps réel | Connexion directe de pair-à-pair (P2P), pas de surcharge serveur |
| **Base de Données** | **MySQL** | 8.0 | Système de gestion de base de données relationnelle | Transactions ACID, intégrité référentielle (clés étrangères), requêtes paramétrées |
| **Sécurité (Hash)** | **bcrypt** | 5.x | Hachage adaptatif des mots de passe | Sel intégré, facteur de coût réglable, résistance aux attaques brute-force |
| **Sécurité (Session)**| **JSON Web Token** | 9.x | Gestion des sessions sans état (stateless) | Signature cryptographique, charge utile compacte, idéal pour les API REST |
| **Observabilité** | **Grafana Loki** | 2.x / 3.x | Centralisation et indexation des logs | Stockage compressé économique, requêtes LogQL puissantes |
| **Collecteur Logs** | **Promtail** | 2.x / 3.x | Agent de collecte des logs locaux | Surveillance des fichiers de logs en temps réel, étiquetage (labels) |

### 2.7 Synthèse de la Cohérence Globale et Synergie de la Stack

La sélection des outils de SauccisApp ne s'est pas faite de manière isolée, mais selon une logique de synergie globale où chaque brique technologique renforce les autres. Cette cohérence d'ensemble est indispensable pour répondre aux exigences élevées de performance en temps réel, de sécurité et d'expérience de développement (DX).

#### 2.7.1 L'unification technologique (Isomorphic JavaScript/TypeScript)
L'utilisation de JavaScript et TypeScript sur l'ensemble de la chaîne applicative (du navigateur client au serveur backend) apporte une cohérence architecturale majeure :
- **Partage de logique et de modèles** : Les structures de données (interfaces TypeScript) sont partagées ou calquées entre le frontend et le backend, éliminant les erreurs de désynchronisation d'API. Par exemple, la logique de validation de la complexité des mots de passe ou de normalisation des numéros de téléphone est identique sur les deux plans.
- **Réduction de la friction cognitive** : Pour l'équipe d'ingénierie, travailler dans un langage unique évite la rupture mentale liée au passage constant d'une syntaxe à une autre (comme le passage de React à Python ou Java). Cela accélère drastiquement la vitesse de développement et facilite la polyvalence des ingénieurs (Fullstack).

#### 2.7.2 La synergie React + Vite pour une réactivité instantanée
Dans une application de messagerie moderne, l'utilisateur s'attend à ce que les messages s'affichent instantanément et sans à-coups.
- **Rendu ciblé** : React gère le DOM virtuel de manière à ne réafficher que les éléments modifiés. Lors de la réception d'un message via WebSocket, seul le conteneur de la liste des messages est mis à jour, laissant le reste de l'interface (comme la sidebar des salons ou le lecteur multimédia) totalement inchangé.
- **Cycle de développement ultra-court** : Vite, grâce à son architecture basée sur les modules ES natifs, permet de voir les modifications de code en quelques millisecondes dans le navigateur (HMR). Cette réactivité est cruciale pour ajuster finement les micro-interactions UX complexes liées au temps réel.

#### 2.7.3 Le couple Node.js + Express + WebSockets pour la haute concurrence
Le chat temps réel impose de maintenir des milliers de connexions réseau ouvertes simultanément.
- **Efficacité asynchrone** : Grâce au modèle d'E/S non bloquant de Node.js, le serveur peut maintenir ces milliers de connexions WebSocket actives avec une empreinte mémoire extrêmement faible (quelques kilo-octets par socket), là où un serveur traditionnel basé sur un thread par connexion (comme Apache/PHP ou Spring Boot) s'effondrerait sous le poids de la mémoire allouée.
- **Routage léger** : Express gère les requêtes HTTP REST (authentification, profils, création de serveurs) de manière structurée et sécurisée, tandis que la bibliothèque WebSocket pure `ws` gère la signalisation WebRTC et le chat en temps réel sur un port partagé, garantissant une architecture réseau unifiée et performante.

#### 2.7.4 MySQL pour la rigueur des données sociales relationnelles
Un réseau social est intrinsèquement un graphe relationnel dense.
- **Intégrité référentielle stricte** : Contrairement à une base de données NoSQL (comme MongoDB) où les relations doivent être gérées manuellement dans le code applicatif au risque de créer des données orphelines, MySQL garantit l'intégrité des données au niveau physique. Si un serveur est supprimé, toutes les catégories, salons et messages associés sont nettoyés automatiquement en cascade (`ON DELETE CASCADE`), assurant la cohérence absolue de la base de données.
- **Transactions ACID** : Essentielles pour les opérations multi-étapes (comme l'inscription d'un utilisateur qui doit insérer l'utilisateur, générer son token de vérification et initialiser ses préférences par défaut de manière atomique).

#### 2.7.5 Le duo de sécurité Bcrypt + JWT
- **Protection à la source** : Bcrypt sécurise les données d'authentification au repos avec un hachage adaptatif extrêmement robuste contre les attaques par dictionnaire et par force brute.
- **Session sans état (Stateless)** : Une fois authentifié, le client reçoit un JWT signé cryptographiquement. Ce jeton permet d'autoriser les requêtes HTTP et d'authentifier la connexion WebSocket instantanément sans surcharger la base de données MySQL de requêtes de session à chaque interaction, conciliant ainsi haute sécurité et scalabilité.

#### 2.7.6 L'observabilité intégrée de type SIEM (Promtail + Loki + Grafana)
- **Sécurité et auditabilité** : Cette pile moderne permet de surveiller en temps réel la santé du système et de détecter immédiatement les comportements suspects (comme des vagues d'erreurs 401 indiquant une attaque par brute-force). Elle agit comme un SIEM léger, assurant que SauccisApp n'est pas seulement performante, mais également auditable et résiliente face aux cybermenaces.

---

## PARTIE III : ARCHITECTURE LOGICIELLE ET MODÉLISATION UML COMPLÈTE

La modélisation UML (Unified Modeling Language) est indispensable pour formaliser, visualiser et documenter la structure et le comportement de SauccisApp. Cette section présente l'ensemble des diagrammes UML couvrant tous les aspects du système, de la vue fonctionnelle à la vue physique, en passant par la dynamique des flux de données.

---

### 3.1 Diagramme de Cas d'Utilisation (Use Case Diagram)

Le diagramme de cas d'utilisation formalise les interactions entre les acteurs (Utilisateur final et Administrateur) et les fonctionnalités offertes par la plateforme SauccisApp. Il définit les frontières du système et les relations d'inclusion (`<<include>>`) ou d'extension (`<<extend>>`) entre les cas d'utilisation.

![Diagramme UML 1](../../assets/diagramme_use_case.png)

*Description fonctionnelle* : Le diagramme montre que l'administrateur hérite de l'ensemble des droits de l'utilisateur connecté, tout en disposant de cas d'utilisation exclusifs liés à la modération et à la gestion de la plateforme. L'inclusion systématique du cas d'utilisation "Se connecter" pour les actions sensibles matérialise la contrainte non fonctionnelle de contrôle d'accès.

---

### 3.2 Diagramme de Classes Physique (Class Diagram)

Le diagramme de classes représente la structure statique des données de SauccisApp. Il correspond à la modélisation physique de la base de données relationnelle MySQL, détaillant les attributs, les types de données, les clés primaires (`PK`) et étrangères (`FK`), ainsi que les multiplicités des associations.

![Diagramme UML 2](../../assets/diagramme_classes.png)

*Analyse de la modélisation* : La base de données est hautement normalisée (3NF - Troisième Forme Normale) pour éviter toute redondance et garantir l'intégrité référentielle. Les relations de composition (`*--`) indiquent que la suppression d'une entité parente (comme un `Post` ou un `Server`) entraîne la suppression en cascade de ses entités enfants (`Comment`, `Channel`, etc.), ce qui est implémenté via des contraintes `ON DELETE CASCADE` en SQL.

---

### 3.3 Diagramme de Composants (Component Diagram)

Le diagramme de composants décrit l'organisation modulaire du code source de SauccisApp, mettant en évidence la séparation claire des responsabilités (architecture MVC/3-tiers) et les interfaces d'échange entre les composants frontend et backend.

![Diagramme UML 3](../../assets/diagramme_composants.png)

*Analyse de l'architecture* : Ce diagramme met en évidence le couplage lâche entre le frontend et le backend. Le frontend n'accède jamais directement à la base de données ; toutes les requêtes passent par la couche d'API REST ou le protocole WebSocket, garantissant que les règles métier et de sécurité sont centralisées et appliquées de manière homogène côté serveur.

---

### 3.4 Diagramme de Déploiement Physique (Deployment Diagram)

Le diagramme de déploiement montre l'architecture physique du système en production, détaillant les nœuds matériels, les environnements d'exécution (containers, PaaS, SaaS) et les protocoles réseau sécurisés utilisés pour les liaisons.

![Diagramme UML 4](../../assets/diagramme_deploiement.png)

*Analyse du déploiement* : L'architecture physique tire parti du modèle Cloud moderne. Le frontend est distribué mondialement via le CDN de Netlify, garantissant des temps de chargement minimaux. Le backend Express s'exécute dans un environnement isolé sur Railway, et la base de données MySQL est managée, assurant des sauvegardes automatiques et une haute disponibilité. Toutes les communications externes sont chiffrées (HTTPS, WSS, SMTPS).

---

### 3.5 Diagramme de Paquets Logiciels (Package Diagram)

Le diagramme de paquets présente la structure logique des répertoires du projet, montrant comment le code est organisé et quelles sont les dépendances logiques entre les différents modules.

![Diagramme UML 5](../../assets/diagramme_paquets.png)

---

### 3.6 Diagrammes de Séquence Détaillés

Les diagrammes de séquence illustrent la dynamique du système en montrant chronologiquement les échanges de messages entre les différents objets ou acteurs pour des scénarios critiques.

#### 3.6.1 Flux 1 : Inscription et Vérification d'E-mail

Ce diagramme montre le processus d'inscription sécurisé, de la saisie du formulaire à l'activation finale du compte après validation de l'adresse e-mail.

![Diagramme UML 6](../../assets/diagramme_sequence_inscription.png)

#### 3.6.2 Flux 2 : Connexion avec Double Facteur (2FA) par E-mail ou SMS

Ce diagramme détaille le flux d'authentification renforcé par second facteur (OTP), montrant la création et la vérification du défi en mémoire.

![Diagramme UML 7](../../assets/diagramme_sequence_2fa.png)

#### 3.6.3 Flux 3 : Publication d'un Post avec Upload d'Image

Ce diagramme montre comment le frontend transmet une image et comment le backend la valide, l'enregistre sur le disque et référence le post en base de données.

![Diagramme UML 8](../../assets/diagramme_sequence_upload.png)

#### 3.6.4 Flux 4 : Connexion et Communication Temps Réel via WebSocket

Ce diagramme montre comment la connexion WebSocket est établie, authentifiée à l'aide du JWT, et comment les messages sont acheminés instantanément entre les clients.

![Diagramme UML 9](../../assets/diagramme_sequence_websocket.png)

---

### 3.7 Diagramme d'Activité (Activity Diagram)

Le diagramme d'activité modélise le flux de contrôle logique du processus de connexion sécurisé, mettant en évidence les validations successives, la gestion du double facteur (2FA) et les contre-mesures de verrouillage de compte.

![Diagramme UML 10](../../assets/diagramme_activite.png)

---

### 3.8 Diagramme d'État-Transition (State Machine Diagram)

Le diagramme d'état-transition représente le cycle de vie d'un compte utilisateur au sein du système SauccisApp, détaillant les événements et les conditions de garde qui déclenchent les changements d'état.

![Diagramme UML 11](../../assets/diagramme_etat_transition.png)

---

## PARTIE IV : SÉCURITÉ, CRYPTOGRAPHIE ET MODÈLE DE MENACES STRIDE

La sécurité n'est pas une fonctionnalité optionnelle que l'on ajoute en fin de projet ; c'est un processus continu qui doit régir chaque étape de la conception logicielle (Security by Design). Cette section détaille les choix cryptographiques, les protocoles de gestion de session, le modèle de menaces STRIDE et les mécanismes de défense implémentés dans le code source de SauccisApp.

---

### 4.1 Cryptographie Appliquée et Chiffrement des Données

La protection des données sensibles (mots de passe, informations personnelles, jetons de sécurité) repose sur l'utilisation rigoureuse d'algorithmes cryptographiques éprouvés et conformes aux recommandations de l'ANSSI (Agence Nationale de la Sécurité des Systèmes d'Information).

#### 4.1.1 Le Hachage des Mots de Passe avec Bcrypt
Le stockage des mots de passe en clair ou avec des fonctions de hachage simples (comme MD5 ou SHA-1) est une vulnérabilité critique majeure. Ces fonctions sont extrêmement rapides, ce qui permet à un attaquant ayant accès à la base de données de tester des milliards de combinaisons par seconde (attaques par force brute ou tables de correspondance précalculées - Rainbow Tables).

SauccisApp utilise **Bcrypt** (via le package `bcrypt` compilé en C++ pour des performances optimales) pour hacher tous les mots de passe des utilisateurs.
- **Fonctionnement interne** : Bcrypt est basé sur l'algorithme de chiffrement symétrique Blowfish. Il intègre nativement un **sel (salt)** aléatoire de 128 bits pour chaque mot de passe. Le sel garantit que deux utilisateurs possédant le même mot de passe auront des hashs totalement différents en base de données, neutralisant ainsi les attaques par Rainbow Tables.
- **Facteur de coût (Work Factor)** : Bcrypt utilise un paramètre de coût (configuré à `10` dans SauccisApp) qui détermine le nombre d'itérations de la fonction de dérivation de clé (2^10 = 1024 itérations). Cela rend le calcul volontairement lent (environ 100 millisecondes sur un processeur moderne). Ce délai est imperceptible pour un utilisateur légitime lors de sa connexion, mais il rend les attaques par force brute ou par dictionnaire techniquement et financièrement inviables pour un attaquant, car tester une liste de mots de passe prendrait des décennies.

#### 4.1.2 Génération de Tokens Aléatoires Sécurisés
Pour les fonctionnalités de vérification d'adresse e-mail et de déverrouillage de compte, le système doit générer des jetons (tokens) uniques, temporaires et impossibles à deviner.
- L'utilisation de fonctions pseudo-aléatoires standards comme `Math.random()` en JavaScript est strictement interdite pour la sécurité, car elles s'appuient sur des générateurs congruentiels linéaires dont l'état interne peut être facilement reconstitué après l'observation de quelques valeurs.
- SauccisApp s'appuie sur le module natif **`crypto`** de Node.js, et plus précisément sur la fonction `crypto.randomBytes(32).toString('hex')`. Cette fonction utilise le générateur de nombres pseudo-aléatoires cryptographiquement sécurisé (CSPRNG) du système d'exploitation (comme `/dev/urandom` sous Linux ou l'API CryptoAPI sous Windows), garantissant une entropie maximale et une imprévisibilité totale.

---

### 4.2 Gestion des Sessions et Sécurisation des Jetons JWT

La gestion des sessions utilisateurs repose sur l'utilisation de **JSON Web Tokens (JWT)**, un standard ouvert (RFC 7519) qui permet d'échanger des informations de manière sécurisée entre le client et le serveur sous forme d'objet JSON signé.

#### 4.2.1 Structure d'un JWT dans SauccisApp
Chaque jeton généré par le backend Express est composé de trois parties distinctes séparées par des points (`.`):
1. **Header (En-tête)** : Spécifie le type de jeton (`JWT`) et l'algorithme de signature utilisé (`HS256` - HMAC avec SHA-256).
2. **Payload (Charge utile)** : Contient les revendications (claims) sur l'utilisateur. Dans SauccisApp, pour minimiser l'exposition de données personnelles, la charge utile est réduite au strict minimum : l'identifiant de l'utilisateur (`userId`). Elle intègre également des revendications standards comme la date d'émission (`iat`) et la date d'expiration (`exp` - configurée via `JWT_EXPIRES` dans le `.env`).
3. **Signature** : Permet de garantir l'intégrité du jeton et l'authenticité de l'émetteur. Elle est calculée en combinant le Header et le Payload encodés en Base64URL, et en les signant à l'aide d'une clé secrète (`JWT_SECRET`) connue uniquement du serveur.

```
Signature = HMAC-SHA256(
  Base64URL(Header) + "." + Base64URL(Payload),
  JWT_SECRET
)
```

#### 4.2.2 Sécurisation du Stockage côté Client
Le stockage du JWT côté client est un sujet de débat classique en sécurité web. Deux approches ont été analysées pour SauccisApp :
- **Stockage en LocalStorage** (Implémentation actuelle) : Le frontend stocke le jeton dans le `localStorage` du navigateur. Cette méthode est simple à implémenter, permet au client de lire facilement le statut de connexion et fonctionne de manière transparente pour les requêtes multi-origines (CORS). Cependant, elle présente un risque résiduel : si l'application est victime d'une faille XSS (Cross-Site Scripting), un script malveillant injecté dans la page peut lire le `localStorage` et voler le JWT (vol de session).
- **Alternative recommandée : Cookies HTTPOnly / Secure** : Pour durcir la sécurité en production, l'architecture prévoit la possibilité de migrer vers un stockage du JWT dans un cookie doté des attributs suivants :
  - `HttpOnly` : Interdit l'accès au cookie via des scripts JavaScript (neutralise le vol de session par faille XSS).
  - `Secure` : Exige que le cookie ne soit transmis que sur des connexions chiffrées (HTTPS).
  - `SameSite=Strict` ou `Lax` : Limite l'envoi du cookie aux requêtes provenant du même site, protégeant ainsi contre les failles CSRF (Cross-Site Request Forgery).
  Cette transition est documentée dans le guide de sécurité (`backend/SECURITY.md`) comme une évolution prioritaire pour le passage à l'échelle industrielle.

---

### 4.3 Génération de Secrets et Protection contre le Brute-Force

La robustesse de l'ensemble du système cryptographique repose sur la force des secrets utilisés.

#### 4.3.1 Politique de Secrets Forts
Le fichier `backend/SECURITY.md` impose des règles strictes pour la configuration des variables d'environnement en production :
- Le secret `JWT_SECRET` doit être généré à l'aide d'un générateur d'entropie fort, par exemple via la commande shell `openssl rand -base64 48`, garantissant une longueur d'au moins 32 caractères aléatoires. Un secret faible ou prévisible (comme "secret123") permettrait à un attaquant de mener des attaques hors-ligne pour casser la signature et forger des jetons administrateurs (élévation de privilèges).
- Les fichiers `.env` contenant les secrets réels de production sont explicitement exclus du système de contrôle de version via le fichier `.gitignore` afin d'éviter toute fuite accidentelle sur des dépôts publics (comme GitHub).

#### 4.3.2 Mécanisme de Verrouillage de Compte
Pour contrer les attaques par force brute en ligne (tentatives répétées de connexion sur un compte utilisateur avec des dictionnaires de mots de passe), SauccisApp implémente un système de verrouillage dynamique :
- Chaque échec de connexion incrémente le compteur `failed_login_attempts` en base de données pour l'utilisateur concerné.
- Dès que le compteur atteint le seuil maximal (`MAX_FAILED_LOGIN_ATTEMPTS`, par défaut `5`), le compte est verrouillé. Le champ `locked_until` est mis à jour avec un horodatage correspondant à l'heure actuelle augmentée de la durée de verrouillage (`ACCOUNT_LOCK_DURATION_MINUTES`, par défaut `15` minutes).
- Pendant cette période, toute tentative de connexion est immédiatement rejetée par l'API avec un code de statut HTTP 403 (Forbidden), sans même vérifier le mot de passe, économisant ainsi les ressources CPU (calculs bcrypt).
- Un e-mail d'alerte contenant un lien de déverrouillage sécurisé (généré avec un token CSPRNG temporaire) est envoyé à l'utilisateur pour lui permettre de débloquer son compte immédiatement s'il est à l'origine des erreurs.

---

### 4.4 Chiffrement des Flux de Communication (HTTPS, WSS)

Le chiffrement des données en transit est indispensable pour protéger les utilisateurs contre les attaques d'interception de réseau (Eavesdropping ou Man-in-the-Middle - MitM), particulièrement fréquentes sur les réseaux Wi-Fi publics non sécurisés.

- **HTTPS (HyperText Transfer Protocol Secure)** : En production, l'ensemble des requêtes HTTP vers l'API et des fichiers statiques du frontend est exécuté au sein d'une couche TLS (Transport Layer Security). TLS garantit trois propriétés fondamentales :
  - **Confidentialité** : Chiffrement symétrique des données échangées (les identifiants, messages et images ne peuvent pas être lus par un tiers sur le réseau).
  - **Intégrité** : Protection contre la modification des données en cours de transfert (détection de toute altération accidentelle ou malveillante).
  - **Authentification** : Le certificat TLS (généré par exemple via Let's Encrypt) prouve au navigateur que le serveur auquel il se connecte est bien le propriétaire légitime du nom de domaine, empêchant l'usurpation d'identité (DNS Spoofing).
- **WSS (WebSocket Secure)** : De la même manière, le canal de communication temps réel utilise le protocole `wss://` au lieu de `ws://`. Les trames de chat, les indicateurs de présence et les informations d'authentification WebSocket transitent ainsi au sein du même tunnel TLS chiffré, assurant une protection de manière homogène sur l'ensemble des vecteurs de communication de l'application.

---

### 4.5 Modèle de Menaces STRIDE (Analyse Détaillée par Catégorie)

Le modèle **STRIDE**, développé par Microsoft, est une méthodologie d'analyse des menaces de sécurité. Elle permet d'identifier systématiquement ce qui peut mal tourner dans un système logiciel en classant les menaces en six catégories. Voici l'analyse approfondie appliquée au périmètre de SauccisApp.

#### 4.5.1 S — Spoofing (Usurpation d'identité)
L'usurpation d'identité consiste pour un attaquant à se faire passer pour un autre utilisateur légitime ou pour un composant du système.
- **Menace 1 : Vol et réutilisation de jeton JWT** : Un attaquant intercepte un JWT stocké dans le `localStorage` via une faille XSS ou une interception réseau (si HTTP simple) et l'utilise pour effectuer des requêtes au nom de la victime.
  - *Atténuation* : Utilisation obligatoire de HTTPS/WSS pour empêcher l'interception réseau. Recommandation d'implémenter des cookies `HttpOnly` pour bloquer l'accès JavaScript. Mise en place d'une politique de sécurité des contenus (CSP - Content Security Policy) stricte sur le frontend pour neutraliser l'exécution de scripts XSS injectés.
- **Menace 2 : Usurpation d'identité sur le canal WebSocket** : Un utilisateur se connecte au serveur `/ws` et tente d'émettre des messages en usurpant l'identité d'un autre utilisateur sans s'authentifier.
  - *Atténuation* : Le serveur WebSocket implémente une politique d'authentification obligatoire. À l'établissement de la connexion, le client doit envoyer un message initial de type `auth` contenant un JWT valide. Tant que ce message n'est pas reçu et validé, le serveur ignore toutes les autres requêtes et ferme la connexion après un court délai. L'identifiant de l'utilisateur (`clientUserId`) est stocké de manière sécurisée dans l'objet de la socket côté serveur, et c'est cet identifiant interne qui est utilisé pour signer tous les messages émis, rendant l'usurpation d'identité impossible.

#### 4.5.2 T — Tampering (Altération de données)
L'altération de données consiste à modifier de manière non autorisée des informations stockées ou en transit.
- **Menace 1 : Injection SQL pour modifier ou contourner les données de la base** : Un attaquant injecte du code SQL malveillant dans un champ de formulaire (comme le champ de recherche ou l'identifiant d'un post) pour forcer le serveur à exécuter des commandes arbitraires (par exemple, contourner l'authentification ou vider une table).
  - *Atténuation* : Utilisation systématique et exclusive de requêtes paramétrées via `pool.execute()` avec des placeholders `?`. Le pilote MySQL transmet séparément le modèle de requête et les données utilisateur, garantissant que ces dernières sont traitées uniquement comme des valeurs littérales et jamais comme du code exécutable. Assainissement de tous les identifiants numériques via la fonction `parsePositiveId()`.
- **Menace 2 : Altération des fichiers uploadés (Upload de fichiers malveillants)** : Un attaquant tente d'uploader un script exécutable (comme un fichier `.php` ou `.js`) déguisé en image pour l'exécuter ensuite sur le serveur.
  - *Atténuation* : Le middleware `multer` est configuré avec des filtres stricts sur le type MIME du fichier (`fileFilter` acceptant uniquement `image/jpeg` et `image/png`). Les fichiers sont enregistrés sur le disque sous des noms totalement aléatoires générés par le serveur, neutralisant les attaques par injection de chemin (Path Traversal). De plus, le répertoire `/upload` est servi par Express de manière purement statique, empêchant l'exécution de tout script côté serveur.

#### 4.5.3 R — Repudiation (Non-répudiation / Reniement d'actions)
La répudiation survient lorsqu'un utilisateur effectue une action malveillante ou sensible et peut nier l'avoir faite en l'absence de preuves ou de traces auditables.
- **Menace : Suppression de données ou actions d'administration non traçables** : Un administrateur ou un attaquant ayant usurpé un compte supprime des publications ou bannit des utilisateurs sans que le système ne garde de trace de l'auteur de l'action.
  - *Atténuation* : Implémentation du middleware `httpRequestLogger` sur le backend Express. Ce logger enregistre de manière structurée chaque requête HTTP entrante, incluant la méthode, l'URL, le code de statut, le temps de réponse, l'adresse IP de l'appelant et, si l'utilisateur est authentifié, son `userId`. Ces logs sont écrits sur la sortie standard et, en production, collectés en temps réel par **Promtail** pour être indexés dans **Loki**. Cela garantit une piste d'audit (audit trail) inaltérable et interrogeable dans Grafana.

#### 4.5.4 I — Information Disclosure (Divulgation d'informations)
La divulgation d'informations consiste à exposer des données confidentielles à des acteurs non autorisés.
- **Menace 1 : Fuite de données sensibles via les messages d'erreur de l'API** : En cas d'erreur interne (comme une panne de la base de données), le serveur renvoie une pile d'exécution (stack trace) détaillée contenant des chemins de fichiers, des versions de logiciels ou des structures de requêtes SQL.
  - *Atténuation* : Gestion centralisée des erreurs dans Express. En environnement de production (`NODE_ENV=production`), les messages d'erreur détaillés sont capturés et journalisés côté serveur, tandis que le client reçoit un message générique et sécurisé du type `HTTP 500 : Erreur interne du serveur`.
- **Menace 2 : Fuite de secrets via l'exposition de endpoints de développement** : Des endpoints facilitant le développement (comme l'affichage en clair du code 2FA ou de l'URL de vérification d'e-mail dans la réponse JSON) restent actifs en production.
  - *Atténuation* : Utilisation de variables d'environnement conditionnelles (`DEV_EXPOSE_2FA_CODE` et `DEV_EXPOSE_EMAIL_VERIFICATION_URL`). Ces variables sont configurées à `false` en production, garantissant que ces données de débogage ne sont jamais transmises aux clients réels.

#### 4.5.5 D — Denial of Service (Déni de service)
Le déni de service vise à rendre l'application indisponible pour les utilisateurs légitimes en surchargeant les ressources système (CPU, mémoire, bande passante).
- **Menace 1 : Surcharge de la mémoire vive par accumulation de sessions 2FA expirées** : Les défis de connexion à deux facteurs sont stockés dans une structure en mémoire (`Map`). Un attaquant pourrait initier des millions de demandes de connexion sans jamais les valider, saturant la mémoire du serveur Node.js jusqu'au crash (Out of Memory).
  - *Atténuation* : Mise en place d'un mécanisme de purge automatique (`startChallengePurgeInterval` dans `loginChallenge.js`). Un intervalle s'exécute toutes les minutes pour analyser le magasin de défis et supprimer systématiquement toutes les sessions dont le temps de vie (TTL, par défaut `10` minutes) est dépassé. De plus, chaque session de challenge est limitée à un nombre maximal de tentatives de validation (`MAX_ATTEMPTS`, par défaut `3`) ; en cas de dépassement, le défi est immédiatement détruit.
- **Menace 2 : Épuisement des ressources par upload massif de fichiers lourds** : Un attaquant tente d'uploader des fichiers de plusieurs gigaoctets pour saturer l'espace disque du serveur ou monopoliser la bande passante.
  - *Atténuation* : Configuration stricte des limites de taille dans `multer` (`limits: { fileSize: UPLOAD_MAX_BYTES }`, configuré par défaut à `5` Mo). Toute tentative d'upload dépassant cette limite est immédiatement rejetée au niveau du flux réseau sans être écrite sur le disque.

#### 4.5.6 E — Elevation of Privilege (Élévation de privilèges)
L'élévation de privilèges permet à un utilisateur d'obtenir des droits d'accès supérieurs à ceux qui lui sont normalement attribués (par exemple, un utilisateur standard accédant aux fonctionnalités d'administration).
- **Menace : Accès non autorisé aux routes d'administration** : Un utilisateur modifie la charge utile de son JWT côté client pour y ajouter un rôle "admin" ou appelle directement les endpoints sous `/api/admin/*` en espérant que le serveur ne vérifie que la présence d'un jeton valide.
  - *Atténuation* : Principe du moindre privilège et double validation. Les jetons JWT ne contiennent pas le rôle de l'utilisateur, mais uniquement son `userId`. Le middleware **`adminMiddleware`** effectue une validation stricte en deux étapes : il extrait d'abord l'identifiant du jeton validé par `authMiddleware`, puis effectue une requête SQL en base de données pour vérifier en temps réel le rôle actuel de l'utilisateur (`SELECT role FROM user WHERE id = ?`). Si le rôle retourné n'est pas explicitement `admin`, la requête est immédiatement rejetée avec un code de statut HTTP 403 (Forbidden), empêchant toute élévation de privilèges même si un jeton utilisateur valide est présenté.

#### Tableau de synthèse du modèle de menaces STRIDE de SauccisApp

| Catégorie STRIDE | Menace identifiée | Description de la menace | Mécanisme d'atténuation implémenté | Priorité |
| :--- | :--- | :--- | :--- | :--- |
| **S — Spoofing** | Vol de jeton JWT | Un attaquant intercepte le JWT stocké dans le `localStorage` pour usurper l'identité de l'utilisateur. | Utilisation obligatoire de HTTPS/WSS. Recommandation d'utiliser des cookies `HttpOnly` / `Secure` en production. | Élevée |
| **S — Spoofing** | Usurpation WebSocket | Un utilisateur non authentifié tente d'émettre des messages au nom d'un autre sur `/ws`. | Authentification obligatoire par message `auth` initial contenant un JWT valide. Identifiant stocké côté serveur. | Élevée |
| **T — Tampering** | Injection SQL | Un attaquant injecte du code SQL dans les formulaires ou les paramètres d'URL pour altérer la base. | Requêtes paramétrées systématiques via `pool.execute()`. Assainissement strict des identifiants via `parsePositiveId()`. | Critique |
| **T — Tampering** | Fichiers malveillants | Un attaquant uploade un script exécutable (ex: `.php`) déguisé en image pour l'exécuter sur le serveur. | Filtre strict sur le type MIME dans `multer`. Renommage aléatoire des fichiers. Répertoire `/upload` servi de manière statique. | Critique |
| **R — Repudiation** | Actions non traçables | Un administrateur ou un attaquant supprime des données ou bannit des utilisateurs sans laisser de trace. | Middleware `httpRequestLogger` enregistrant l'IP, la méthode, l'URL, le statut et l'userId. Centralisation via Promtail/Loki. | Moyenne |
| **I — Disclosure** | Fuite de stack trace | L'API renvoie des messages d'erreur détaillés (chemins, requêtes SQL) lors d'un crash. | Gestionnaire d'erreurs centralisé dans Express. Envoi d'un message générique en production (`HTTP 500`). | Moyenne |
| **I — Disclosure** | Fuite de codes 2FA | Des endpoints de développement exposent les codes 2FA ou les URL de vérification. | Utilisation de variables conditionnelles (`DEV_EXPOSE_2FA_CODE` et `DEV_EXPOSE_EMAIL_VERIFICATION_URL`) désactivées en production. | Élevée |
| **D — Denial of Svc**| Surcharge mémoire 2FA | Un attaquant génère des millions de sessions 2FA sans les valider pour saturer la RAM. | Purge automatique des sessions expirées toutes les minutes (TTL 10 min). Limitation à 3 tentatives de validation par session. | Moyenne |
| **D — Denial of Svc**| Uploads massifs | Un attaquant uploade des fichiers de plusieurs gigaoctets pour saturer le disque ou la bande passante. | Configuration d'une limite physique de taille de fichier à 5 Mo dans `multer`. Rejet immédiat au niveau réseau. | Moyenne |
| **E — Elevation** | Accès admin illégitime | Un utilisateur tente d'appeler les routes d'administration sous `/api/admin/*`. | Middleware `adminMiddleware` effectuant une validation en deux étapes : décodage du JWT puis requête SQL pour vérifier le rôle. | Élevée |

---

### 4.6 Mécanismes de Défense Implémentés dans le Code Source

Pour illustrer la mise en œuvre de ces principes de sécurité, voici une analyse des segments de code clés implémentés dans le backend de SauccisApp.

#### 4.6.1 Neutralisation des Injections SQL
La fonction `parsePositiveId` est un excellent exemple de défense en profondeur. Elle est systématiquement appelée sur tous les paramètres numériques reçus de l'extérieur avant d'être intégrés dans une requête SQL.

```javascript
export function parsePositiveId(value) {
  if (value === undefined || value === null) return null
  const n = parseInt(String(value), 10)
  if (Number.isNaN(n) || n < 1 || !Number.isFinite(n)) return null
  return n
}
```

*Analyse* : En forçant la conversion en entier de base 10 (`parseInt`) et en validant que le résultat est un nombre fini et strictement supérieur à zéro, cette fonction garantit qu'aucune chaîne de caractères (qui pourrait contenir du code SQL injecté) ne peut transiter via un paramètre d'identifiant. Si la valeur est malformée, elle est remplacée par `null`, ce qui provoquera un rejet de la requête par l'API plutôt qu'une exécution de code malveillant.

De plus, l'utilisation exclusive de requêtes paramétrées est la règle absolue dans l'ensemble des routes :

```javascript
const [rows] = await pool.execute(
  'SELECT id, failed_login_attempts, locked_until FROM user WHERE email = ?',
  [email]
)
```

*Analyse* : Le pilote `mysql2` utilise la méthode `execute` qui prépare la requête côté serveur MySQL. La valeur de la variable `email` est envoyée séparément et insérée de manière sécurisée par le moteur de base de données à la place du placeholder `?`, neutralisant toute tentative d'injection SQL.

---

## PARTIE V : MAQUETTES ET DESIGN D'INTERFACE (UX/UI)

L'expérience utilisateur (UX) et l'interface graphique (UI) sont des facteurs déterminants pour l'adoption d'une plateforme sociale. Une application techniquement robuste mais difficile à prendre en main ou esthétiquement datée sera rapidement rejetée par ses utilisateurs. Cette section présente les choix ergonomiques de SauccisApp, intègre les maquettes graphiques professionnelles générées pour le projet et en propose une analyse fonctionnelle détaillée.

---

### 5.1 Principes Ergonomiques, Accessibilité et Thématiques

La conception de l'interface de SauccisApp repose sur des principes directeurs stricts visant à concilier esthétique moderne, fluidité de navigation et accessibilité universelle.

#### 5.1.1 Choix Esthétiques et Identité Visuelle
SauccisApp adopte une charte graphique résolument moderne, inspirée des codes visuels du "SaaS" (Software as a Service) et des applications de productivité haut de gamme.
- **Thématique Sombre (Dark Mode) par défaut** : Pour répondre aux préférences de la cible (développeurs, étudiants, technophiles) et réduire la fatigue oculaire lors des sessions d'utilisation prolongées (notamment en soirée), l'application propose une interface sombre hautement contrastée. Les teintes de fond s'appuient sur des gris très foncés et des noirs profonds, tandis que les textes utilisent des gris clairs et des blancs cassés pour éviter l'éblouissement.
- **Accents de Couleur** : Les éléments interactifs (boutons d'action, notifications, indicateurs de présence) utilisent des couleurs d'accentuation vives et saturées (comme le bleu électrique ou le violet), créant une hiérarchie visuelle claire et guidant naturellement le regard de l'utilisateur vers les actions prioritaires.
- **Typographie** : Utilisation de polices de caractères sans-serif modernes, géométriques et hautement lisibles (comme Inter ou Geist), avec un ajustement précis de l'interlignage et de l'espacement des lettres pour garantir un confort de lecture optimal sur tous les supports.

#### 5.1.2 Accessibilité et Conformité aux Normes WCAG
L'accessibilité numérique est une obligation éthique et légale. SauccisApp intègre ces contraintes dès la phase de design :
- **Contrastes de Couleurs** : Les ratios de contraste entre le texte et l'arrière-plan sont systématiquement vérifiés pour être conformes au niveau AA des règles pour l'accessibilité des contenus Web (WCAG 2.1), garantissant que l'interface reste lisible pour les personnes souffrant de déficiences visuelles (comme le daltonisme).
- **Navigation au Clavier** : Tous les éléments interactifs (liens, boutons, champs de saisie) sont accessibles et activables au clavier à l'aide de la touche Tabulation, avec un indicateur visuel de focus (outline) net et visible.
- **Composants Accessibles (Radix UI)** : Le frontend s'appuie sur les primitives de Radix UI pour les composants complexes (boîtes de dialogue, menus déroulants, onglets). Ces composants gèrent nativement les attributs ARIA (Accessible Rich Internet Applications) et les comportements de focus requis pour les lecteurs d'écran (utilisés par les personnes non-voyantes).

---

### 5.2 Captures d'écran de l'application réalisée

Au-delà des maquettes conceptuelles, cette section présente des captures d'écran de la version fonctionnelle de SauccisApp telle qu'elle s'exécute réellement dans le navigateur. Elles illustrent la mise en œuvre concrète des choix de design (thème clair/sombre, composants Radix UI, typographie sans-serif) sur les écrans clés du parcours utilisateur.

#### 5.2.1 Écran de Connexion

La boîte de dialogue d'authentification s'affiche en surimpression du fil d'actualité. Elle regroupe dans une modale épurée les deux onglets « Connexion » et « Inscription », les champs e-mail et mot de passe, ainsi qu'une option de connexion alternative par numéro de téléphone. Ce point d'entrée unique simplifie le parcours d'authentification tout en préparant la vérification par double facteur (2FA) si celle-ci est activée.

![Capture : Écran de connexion](../../assets/capture_connexion.png)

#### 5.2.2 Messagerie — Liste d'Amis

L'onglet « Messages » présente à gauche le panneau des amis avec un champ de recherche par nom d'utilisateur et l'ajout de contacts, tandis que la zone principale invite à sélectionner une conversation. En bas de la barre latérale, les actions « Rejoindre un serveur » et « Créer un serveur » donnent accès à la dimension communautaire de la plateforme.

![Capture : Messagerie et liste d'amis](../../assets/capture_messages_amis.png)

#### 5.2.3 Serveur Communautaire et Salons

Après avoir rejoint un serveur (ici le serveur « test »), l'utilisateur retrouve une organisation inspirée des plateformes de discussion communautaires : une colonne d'icônes de serveurs, la liste des salons répartis entre « Salons textuels » (préfixés par `#`) et « Salons vocaux » (avec compteur de participants), et la zone de conversation principale dotée d'une barre de saisie de message persistante.

![Capture : Serveur et salons textuels/vocaux](../../assets/capture_serveur_salons.png)

#### 5.2.4 Profil Utilisateur

La page de profil affiche une bannière colorée personnalisable, l'avatar de l'utilisateur, son nom, ses statistiques (publications, abonnés, abonnements) et sa date d'inscription. Le bouton « Modifier le profil » et les onglets « Publications » / « Enregistrements » permettent respectivement d'éditer les informations et de naviguer entre les contenus publiés et sauvegardés.

![Capture : Profil utilisateur](../../assets/capture_profil.png)

#### 5.2.5 Paramètres du Profil

Le panneau de paramètres regroupe les informations du compte (nom d'utilisateur, e-mail), la section « Sécurité » avec l'activation de la confirmation par code après connexion (2FA), et la personnalisation du « Fond d'écran » proposant les options « Par défaut (thème) » et « Image ». L'utilisateur garde ainsi la maîtrise de son niveau de sécurité et de l'apparence de son espace.

![Capture : Paramètres du profil](../../assets/capture_profil_parametres.png)

#### 5.2.6 Interface d'Administration

Réservée aux comptes disposant du rôle `admin`, l'interface d'administration centralise la gestion de la plateforme via des onglets dédiés (Utilisateurs, Publications, Messages, Commentaires, Infos système). Le tableau des utilisateurs récapitule pour chaque compte son identifiant, son nom, son e-mail, son rôle, ses volumes de publications et de messages, sa date d'inscription, ainsi que des actions d'édition et de suppression.

![Capture : Interface d'administration](../../assets/capture_administration.png)

---

### 5.3 Analyse Fonctionnelle et Ergonomique des Écrans de l'Application Réalisée

Chaque écran de SauccisApp a été conçu pour répondre à des objectifs d'utilisabilité précis, en traduisant les principes ergonomiques définis précédemment en éléments d'interface concrets. Voici l'analyse détaillée des choix d'interface et des parcours utilisateurs associés pour les six écrans clés.

#### 5.3.1 Analyse de l'Écran de Connexion et d'Inscription (Section 5.2.1)
- **Structure Visuelle** : L'interface d'authentification s'affiche sous la forme d'une boîte de dialogue modale élégante et centrée, se superposant au fil d'actualité qui est flouté en arrière-plan pour focaliser l'attention de l'utilisateur. La modale présente un en-tête épuré avec le logo de SauccisApp et un sous-titre d'invitation. Elle utilise des onglets clairs ("Connexion" et "Inscription") pour basculer facilement entre les deux modes.
- **Expérience Utilisateur (UX)** :
  - **Saisie Simplifiée** : Les champs de saisie (Email, Mot de passe) disposent de labels clairs et d'indicateurs de saisie (placeholders) explicites.
  - **Sécurité Visuelle** : Le champ de mot de passe masque par défaut les caractères saisis pour protéger la confidentialité dans les espaces publics.
  - **Points d'Entrée Multiples** : Un bouton distinct permet de basculer vers une méthode de connexion alternative par numéro de téléphone, offrant une flexibilité maximale à l'utilisateur.
  - **Bouton d'Action Principal** : Le bouton "Se connecter" occupe toute la largeur du formulaire avec une bordure noire marquée, assurant une affordance parfaite.

#### 5.3.2 Analyse de l'Interface de Messagerie et Liste d'Amis (Section 5.2.2)
- **Structure Visuelle** : Cet écran adopte une mise en page à deux panneaux principaux :
  - **Panneau de Gauche (Barre Latérale)** : Une colonne dédiée à la gestion des contacts. Elle comprend un champ de recherche rapide par nom d'utilisateur, un bouton d'ajout rapide d'ami, et la liste des amis ("MES AMIS"). En bas de cette barre, deux boutons d'action clairs permettent de "Rejoindre un serveur" ou de "Créer un serveur".
  - **Zone Principale (Droite)** : Un espace de bienvenue épuré affichant une icône de groupe et un message d'incitation ("Sélectionnez un ami... Choisissez un ami dans la liste pour voir la conversation"), évitant ainsi le sentiment de vide et guidant l'utilisateur vers l'action suivante.
- **Expérience Utilisateur (UX)** :
  - **Navigation Fluide** : La barre de navigation supérieure reste persistante (Fil d'actualité, Messages, Profil, Administration, Thème, Avatar utilisateur) pour permettre de changer de contexte instantanément.
  - **Affordance des Actions Communautaires** : Les boutons de création et d'intégration de serveurs sont placés de manière ergonomique en bas à gauche, facilement accessibles mais non intrusifs.

#### 5.3.3 Analyse de l'Interface de Serveur Communautaire et Salons (Section 5.2.3)
- **Structure Visuelle** : Inspirée des meilleurs standards de communication communautaire (comme Discord), cette interface s'organise en trois zones verticales :
  - **Colonne d'icônes de Serveurs (Extrême gauche)** : Une barre très compacte affichant les avatars circulaires des serveurs rejoints (ici, le serveur "test" représenté par la lettre "T"). Un bouton "+" permet d'ajouter un nouveau serveur à la volée.
  - **Barre Latérale du Serveur (Gauche)** : Affiche le nom du serveur actif et liste les salons disponibles, classés rigoureusement par catégories : "SALONS TEXTUELS" (préfixés par `# texte`) et "SALONS VOCAUX" (avec un indicateur de capacité, ex: `vocale 0/5`).
  - **Zone de Discussion (Centre/Droite)** : La zone d'affichage des messages (affichant "Aucun message - Envoyez le premier message dans #texte") surmontée d'une barre de saisie de message persistante en bas avec un bouton d'envoi (icône d'avion en papier).
- **Expérience Utilisateur (UX)** :
  - **Hiérarchie de l'Information** : La distinction claire entre salons textuels et vocaux permet une navigation sans ambiguïté.
  - **Saisie Ergonomique** : La barre de saisie de message est large, avec des coins arrondis et un bouton d'envoi visuellement distinct pour valider l'action.

#### 5.3.4 Analyse de l'Interface de Profil Utilisateur (Section 5.2.4)
- **Structure Visuelle** : La page de profil est conçue comme une carte de visite numérique moderne et esthétique :
  - **Bannière Supérieure** : Un magnifique dégradé linéaire allant du violet à l'orange, apportant une touche de dynamisme et de personnalisation visuelle.
  - **Zone d'Identité** : L'avatar circulaire de l'utilisateur (lettre "A" sur fond blanc avec bordure noire épaisse) chevauche la bannière et la section d'informations, créant un effet de profondeur moderne. Elle affiche le nom d'utilisateur (`admin`), l'e-mail (`admin@socialapp.local`) et la date d'inscription ("Membre depuis juillet 2026").
  - **Statistiques Sociales** : Un alignement horizontal présente les compteurs clés : `0 publications`, `0 abonnés`, `0 abonnements`.
  - **Boutons de Contrôle** : Un bouton "Modifier le profil" et une icône d'engrenage pour les paramètres avancés.
  - **Onglets de Contenu** : Deux onglets ("Publications" et "Enregistrements") permettent de filtrer les contenus affichés en dessous.
- **Expérience Utilisateur (UX)** :
  - **Valorisation de l'Identité** : L'utilisation de dégradés et de typographies contrastées renforce l'aspect qualitatif et l'appropriation de la plateforme par l'utilisateur.
  - **Navigation par Onglets** : Le basculement entre les publications de l'utilisateur et ses contenus enregistrés se fait sans rechargement de page, garantissant une réactivité optimale.

#### 5.3.5 Analyse du Panneau des Paramètres du Profil et de Sécurité (Section 5.2.5)
- **Structure Visuelle** : Ce panneau s'affiche sous la forme d'un tiroir ou d'une modale semi-transparente qui se superpose élégamment à la page de profil. Il est structuré en trois sections logiques :
  - **Compte** : Rappel des informations d'identité (Nom d'utilisateur, Email) sous forme de texte non modifiable directement pour éviter les modifications accidentelles.
  - **Sécurité** : Un encadré dédié à la double authentification ("Confirmation par code après connexion"), expliquant clairement le fonctionnement de l'option (Désactivé/Activé) et proposant un commutateur (Switch) ergonomique pour l'activer.
  - **Fond d'Écran** : Une section permettant de personnaliser l'arrière-plan de l'application avec des boutons d'option ("Par défaut (thème)" ou "Image") et un bouton de validation "Enregistrer le fond d'écran".
- **Expérience Utilisateur (UX)** :
  - **Clarté Pédagogique** : La description textuelle détaillée sous l'option 2FA ("Désactivé : connexion avec e-mail et mot de passe uniquement. Activé : un code vous sera demandé...") éduque l'utilisateur sur l'importance et le fonctionnement de cette mesure de sécurité.
  - **Contrôle Interactif** : Le commutateur (Switch) offre un retour d'état immédiat et intuitif (glissement visuel).

#### 5.3.6 Analyse de l'Interface d'Administration (Section 5.2.6)
- **Structure Visuelle** : Cette interface hautement fonctionnelle est réservée aux administrateurs de la plateforme. Elle se compose de :
  - **En-tête de Section** : Un titre "Administration" accompagné d'une icône de bouclier de sécurité et d'un sous-titre décrivant les capacités d'administration.
  - **Barre d'Onglets de Gestion** : Cinq onglets distincts pour segmenter les tâches d'administration : "Utilisateurs", "Publications", "Messages", "Commentaires", et "Infos système".
  - **Tableau de Données (Data Table)** : Un tableau structuré affichant la liste des utilisateurs avec leurs attributs clés (ID, Nom, Email, Rôle mis en valeur en jaune/orange pour le rôle `admin`, Publications, Messages, Inscription) et des boutons d'action (icônes de crayon pour l'édition et de corbeille pour la suppression).
- **Expérience Utilisateur (UX)** :
  - **Densité de l'Information Maîtrisée** : Le tableau présente un grand nombre de données de manière très lisible grâce à un espacement rigoureux et des contrastes de texte soignés.
  - **Mise en Valeur des Rôles** : Le rôle `admin` est coloré différemment pour permettre une identification visuelle instantanée des privilèges élevés au sein de la liste.
  - **Actions Contextuelles** : Les icônes d'action en fin de ligne permettent d'effectuer des opérations de modération rapides sans encombrer l'interface.

---

### 5.4 Conception UI/UX avec Figma

Figma a été sélectionné comme l'outil de conception graphique et de prototypage de référence pour SauccisApp. En tant que standard de l'industrie, Figma offre une suite d'outils collaborative et vectorielle permettant de concevoir des interfaces utilisateur de haute fidélité avant d'entamer la phase de développement React.

#### 5.4.1 Structure du Design System sous Figma
Pour garantir la cohérence visuelle de SauccisApp, un **Design System** rigoureux a été mis en place dans Figma :
- **Styles de Couleurs** : Définition de palettes sémantiques pour les thèmes sombre et clair. Les nuances de gris (de `#09090B` à `#F4F4F5`), les couleurs d'accentuation (bleu électrique `#2563EB`, violet `#7C3AED`) et les états de validation (succès `#10B981`, erreur `#EF4444`) sont enregistrés comme styles réutilisables.
- **Styles Typographiques** : Configuration des échelles de texte basées sur la police sans-serif *Inter*. Les tailles, graisses (Regular, Medium, SemiBold, Bold) et hauteurs de ligne sont standardisées pour les titres (H1, H2, H3), le corps de texte et les métadonnées.
- **Bibliothèque de Composants (Component Library)** : Création de composants Figma réutilisables avec des **variantes (Variants)** pour représenter les différents états interactifs (par exemple, un bouton avec ses états : par défaut, au survol, cliqué, désactivé, et en chargement). Cela correspond directement aux primitives de Radix UI et de Tailwind CSS qui seront écrites en code.

#### 5.4.2 Prototypage Interactif et Flux Utilisateurs
Figma permet de lier les différents écrans (frames) entre eux pour créer un prototype interactif simulable dans le navigateur :
- **Flux d'Authentification** : Simulation du parcours où l'utilisateur saisit ses identifiants, clique sur "Se connecter", voit l'écran de chargement, puis est redirigé vers l'écran de saisie du code 2FA.
- **Transitions et Micro-interactions** : Configuration de transitions fluides (Smart Animate) pour l'ouverture des boîtes de dialogue modales (comme le formulaire de création de post) ou le glissement des tiroirs latéraux (sidebars).
- **États de Survol (Hover States)** : Les menus de navigation et les boutons d'action changent d'apparence de manière interactive lors du survol du curseur, offrant un retour visuel réaliste.

#### 5.4.3 Handoff Développeur (Developer Handoff)
Figma facilite grandement la transition du design vers le code grâce à son mode inspecteur (Dev Mode) :
- **Inspection des Espacements** : Les développeurs peuvent mesurer précisément les marges (margins), les rembourrages (paddings) et l'alignement des éléments en pixels, puis les traduire directement en classes utilitaires Tailwind CSS (ex: `p-4`, `mt-6`, `gap-3`).
- **Génération de Code CSS** : Figma génère des extraits de code CSS pour la typographie, les ombres portées (box-shadows) et les dégradés de couleurs, assurant un rendu pixel-perfect.
- **Exportation d'Assets** : Les icônes vectorielles (conçues ou importées sous forme de tracés SVG) et les images de maquettes peuvent être exportées directement dans les formats optimisés (SVG, WebP) pour être intégrées dans le dossier `src/assets/` du projet frontend.

---

## PARTIE VI : DIFFICULTÉS RENCONTRÉES, SOLUTIONS ET RETOURS D'EXPÉRIENCE

Le développement d'une application web hybride de l'envergure de SauccisApp confronte inévitablement l'équipe d'ingénierie à des défis techniques complexes. Cette section analyse de manière transparente les principales difficultés rencontrées lors de la réalisation du projet, les solutions d'ingénierie implémentées pour les surmonter, et propose une évaluation critique de la dette technique résiduelle.

---

### 6.1 Synchronisation d'État Temps Réel (WebSockets et React)

L'intégration d'un protocole de communication bidirectionnel asynchrone (WebSockets) au sein d'une bibliothèque de rendu déclarative basée sur l'état (React) a représenté un défi d'architecture majeur.

#### 6.1.1 La Problématique des Cycles de Vie et des Abonnements Multiples
Dans React, les composants se re-rendent fréquemment en réponse aux changements d'état ou de propriétés. Si la connexion WebSocket et ses écouteurs d'événements (`ws.onmessage`) sont gérés naïvement au sein d'un composant de vue (comme `ChatView`), chaque re-rendu risque de recréer une nouvelle connexion ou d'ajouter des écouteurs d'événements dupliqués. Cela provoque :
- Une consommation exponentielle de sockets côté serveur.
- Des fuites de mémoire (memory leaks) massives côté client.
- Des comportements incohérents (par exemple, un message reçu est affiché plusieurs fois car plusieurs écouteurs d'événements identiques sont actifs simultanément).

#### 6.1.2 La Solution : Centralisation dans un Contexte et Gestion par Hooks
Pour résoudre cette difficulté, la logique WebSocket a été totalement isolée de la couche de présentation :
- **Création d'un Provider Dédié** : Un contexte React (`WebSocketContext`) gère l'instance unique de la connexion WebSocket sur l'ensemble de l'application (Singleton Pattern).
- **Cycle de vie contrôlé via `useEffect`** : La connexion n'est établie qu'une seule fois lors du montage de l'application (ou après une authentification réussie). Un hook de nettoyage (cleanup function) est systématiquement retourné par le `useEffect` pour fermer proprement la socket et supprimer tous les écouteurs d'événements lors du démontage de l'application ou de la déconnexion de l'utilisateur.
- **Système d'Événements Personnalisé (Pub/Sub)** : Le contexte implémente un gestionnaire d'événements interne. Les composants de présentation (comme `ChatView` ou `ServerList`) ne manipulent pas directement la socket ; ils s'abonnent à des canaux d'événements spécifiques via des hooks personnalisés (comme `useWebSocket`). Lorsqu'un message de type `message` ou `presence_change` est reçu par le Provider, il est redistribué uniquement aux composants abonnés, garantissant un re-rendu ciblé et optimal.

---

### 6.2 Problématiques de Délivrabilité SMTP et SMS (Stratégies de Repli)

Le fonctionnement de l'authentification sécurisée (vérification d'e-mail et 2FA) dépend de services tiers pour la livraison des codes et des liens. En conditions réelles, ces services peuvent être indisponibles, lents ou bloqués par des filtres anti-spam.

#### 6.2.1 La Problématique du Blocage des Flux de Test
Pendant la phase de développement et de test, l'obligation de recevoir un e-mail ou un SMS réel pour chaque tentative de connexion ou d'inscription ralentit considérablement le travail des développeurs et des testeurs. De plus, l'absence de configuration SMTP valide (par exemple, sur une machine locale de développeur sans accès à un serveur d'envoi) bloquait le parcours d'inscription et de connexion.

#### 6.2.2 La Solution : Le Mode de Repli Intelligent (Fallback Mode)
Pour garantir la fluidité du développement sans compromettre la sécurité de la production, une stratégie de repli basée sur des variables d'environnement a été implémentée :
- **Détection de la Configuration** : Au démarrage, le backend Express analyse la présence des variables d'environnement SMTP (`SMTP_HOST`, `SMTP_USER`, etc.). Si elles sont absentes ou invalides, le système bascule automatiquement en mode "Console Fallback".
- **Journalisation Sécurisée** : Lors de l'envoi d'un e-mail de vérification ou d'un code 2FA, si le mode de repli est actif, le serveur génère le code ou le lien de manière cryptographiquement sécurisée, mais au lieu de l'envoyer via un protocole réseau, il l'affiche en clair dans le terminal du serveur (console) avec un avertissement visuel net.
- **Exposition Conditionnelle en API (Dev Mode)** : Si la variable `DEV_EXPOSE_2FA_CODE` ou `DEV_EXPOSE_EMAIL_VERIFICATION_URL` est configurée à `true` dans le `.env` local, le code ou l'URL est également inclus dans la réponse JSON renvoyée au client. Cela permet aux scripts de tests automatisés (comme nos tests d'intégration) de récupérer directement le code et de valider le flux sans intervention humaine.
- **Sécurisation de la Production** : En production, ces variables sont obligatoirement configurées à `false`. Si le serveur SMTP échoue, l'API renvoie une erreur propre `HTTP 503 (Service de messagerie indisponible)` et journalise l'incident dans Loki pour alerte, empêchant toute fuite de codes d'authentification dans les réponses réseau.

---

### 6.3 Gestion Fine du CORS et Sécurisation des Cookies Multi-Origines

Le déploiement de SauccisApp dans un environnement de production multi-origines (frontend sur Netlify, backend sur Railway) a soulevé des problématiques de sécurité et de routage complexes liées à la politique de même origine (Same-Origin Policy) des navigateurs.

#### 6.3.1 La Problématique des Requêtes de Pré-vérification (Preflight Requests)
Lorsqu'un client React situé sur `https://sauccisapp.netlify.app` tente d'envoyer une requête POST avec un en-tête personnalisé (comme `Authorization: Bearer <token>`) vers l'API située sur `https://api.sauccisapp.railway.app`, le navigateur bloque la requête par défaut. Il émet d'abord une requête de pré-vérification HTTP **OPTIONS** (Preflight) pour demander au serveur s'il autorise cette origine et ces en-têtes. Si le serveur ne répond pas correctement, la requête réelle est bloquée, provoquant des erreurs silencieuses et l'impossibilité de se connecter.

#### 6.3.2 La Solution : Configuration Dynamique du Middleware CORS
La difficulté a été résolue en intégrant et en configurant finement le middleware `cors` dans Express :
- **Restriction stricte de l'Origine** : Au lieu d'utiliser la configuration permissive `origin: '*'` (qui est une faille de sécurité majeure car elle permet à n'importe quel site malveillant de faire des requêtes vers l'API au nom de l'utilisateur), le serveur lit la variable d'environnement `FRONTEND_URL` et restreint explicitement les accès à cette seule origine.
- **Autorisation des En-têtes et Méthodes** : Le middleware est configuré pour autoriser explicitement les méthodes HTTP requises (GET, POST, PUT, DELETE, OPTIONS) et l'en-tête `Authorization`.
- **Gestion des Identifiants (Credentials)** : Pour anticiper la migration vers des cookies sécurisés, l'option `credentials: true` est activée, obligeant le navigateur à inclure les cookies et les en-têtes d'autorisation dans les requêtes multi-origines, tout en interdisant l'utilisation du joker `*` pour l'origine (conformément aux spécifications CORS).

---

### 6.4 Conflits de Ports en Environnement de Développement Parallèle

Pour simplifier le lancement de l'application en développement, le dépôt propose la commande script `npm run dev:all`, qui utilise le package `concurrently` pour démarrer simultanément le serveur de développement Vite (frontend) et le serveur Node.js (backend).

#### 6.4.1 La Problématique de l'Occupation des Ports
En développement local, il est fréquent que le port configuré par défaut pour le backend (par exemple, le port `8001`) soit déjà occupé par une autre instance du serveur restée active en arrière-plan, ou par un autre service du système (comme un serveur de base de données ou un autre projet web). Si le serveur Node.js tente d'écouter sur un port occupé, il s'arrête immédiatement avec l'erreur fatale `EADDRINUSE` (Address already in use), bloquant le développeur.

#### 6.4.2 La Solution : Allocation Dynamique de Ports avec Tolérance
Pour surmonter cette friction, une logique d'écoute résiliente a été implémentée dans `server.js` :
- **Détection et Incrémentation** : Si le serveur rencontre l'erreur `EADDRINUSE` lors de la tentative d'écoute sur le port configuré, un gestionnaire d'événements intercepte l'erreur, incrémente automatiquement le numéro de port de 1, et tente à nouveau d'écouter. Ce processus se répète jusqu'à trouver un port libre (avec une limite de 10 tentatives pour éviter les boucles infinies).
- **Notification et Synchronisation** : Une fois le port libre trouvé, le serveur démarre et affiche un message clair dans la console indiquant le port réellement utilisé (par exemple, `Port 8001 était occupé. API démarrée sur le port 8002`). Il rappelle également au développeur de mettre à jour sa variable `VITE_API_URL` dans son fichier `.env.local` pour que le frontend pointe vers le bon port, évitant ainsi des heures de débogage.

---

### 6.5 Analyse de la Dette Technique et Limites de l'Architecture en Mémoire

Bien que SauccisApp soit pleinement fonctionnelle et hautement sécurisée pour un projet de fin d'études, des choix d'ingénierie pragmatiques ont été faits, laissant place à une certaine dette technique qu'il convient d'analyser de manière critique.

#### 6.5.1 Limite 1 : Le Stockage des Défis 2FA en Mémoire Vive (Map)
- **Le Problème** : Les sessions de challenge pour le second facteur (2FA) sont stockées dans un objet `Map` en mémoire vive du processus Node.js.
- **Conséquence sur la Scalabilité** : Si l'application doit monter en charge et être déployée sur plusieurs serveurs (scalabilité horizontale) derrière un répartiteur de charge (Load Balancer), une requête de connexion envoyée sur le Serveur A créera le challenge sur le Serveur A. Si la requête de validation du code OTP est acheminée vers le Serveur B, ce dernier n'aura aucune trace de la session et rejettera la demande comme invalide. De plus, tout redémarrage ou crash du serveur invalide instantanément toutes les sessions de connexion en cours.
- **Solution d'Évolution** : Migrer ce stockage en mémoire vers une base de données clé-valeur distribuée et ultra-rapide comme **Redis**. Redis permet de partager l'état des sessions entre toutes les instances du backend, garantissant une scalabilité horizontale parfaite et une persistance des sessions même en cas de redémarrage des serveurs d'application.

#### 6.5.2 Limite 2 : Le Stockage des Fichiers Uploadés sur le Disque Local
- **Le Problème** : Les images des publications et les avatars des utilisateurs sont enregistrés directement sur le système de fichiers local du serveur (`backend/upload/`) via `multer`.
- **Conséquence sur la Scalabilité** : Dans un environnement Cloud moderne (comme Railway ou Heroku), les conteneurs d'application sont éphémères (ephemeral file system). À chaque déploiement ou redémarrage du conteneur, l'ensemble des fichiers écrits sur le disque local est définitivement supprimé. De plus, en cas de multi-instances, les images uploadées sur le Serveur A ne sont pas accessibles pour les utilisateurs connectés sur le Serveur B.
- **Solution d'Évolution** : Migrer le stockage des fichiers vers un service de stockage d'objets cloud hautement disponible et persistant, tel que **Amazon S3** ou **Cloudinary**, en utilisant des SDK adaptés pour uploader directement les fichiers depuis le backend vers ces services tiers et ne stocker en base de données MySQL que les URL publiques sécurisées.

---

## PARTIE VII : CONCLUSION ET PERSPECTIVES

La réalisation du projet SauccisApp marque l'aboutissement d'un travail d'ingénierie logicielle complet et rigoureux, mené dans le cadre de ce projet de fin d'études. Cette section dresse le bilan technique et fonctionnel de la plateforme, synthétise les compétences développées au cours de cette expérience, et trace les perspectives d'évolution futures pour transformer ce prototype académique en une solution industrielle à grande échelle.

---

### 7.1 Bilan Technique et Fonctionnel du Projet

Le projet SauccisApp a atteint l'ensemble des objectifs fixés par son cahier des charges initial. La plateforme démontre avec succès la viabilité et la pertinence d'un modèle hybride fusionnant le partage asynchrone de publications visuelles et la communication synchrone en temps réel au sein d'espaces communautaires structurés.

Sur le plan fonctionnel, l'ensemble des modules critiques est opérationnel :
- L'inscription et la connexion des utilisateurs sont hautement sécurisées grâce à l'implémentation du hachage bcrypt, de la vérification d'adresse e-mail par jeton unique et du second facteur d'authentification (2FA) par e-mail ou SMS.
- Le fil d'actualité permet de partager des publications multimédias avec upload d'images validées et de susciter des interactions sociales via les likes et les commentaires.
- La structure communautaire de serveurs et de salons textuels offre un espace d'échange convivial, fluide et instantané, complété par un système de messagerie directe et de gestion de relations d'amitié.
- L'administration de la plateforme permet aux modérateurs de veiller au respect des règles d'utilisation grâce à un tableau de bord d'administration dédié.

Sur le plan technique, l'architecture logicielle de SauccisApp s'appuie sur des fondations solides, performantes et respectueuses des standards de l'industrie :
- L'utilisation de React et TypeScript côté frontend garantit une interface utilisateur réactive, typée et facilement maintenable, tandis que Vite assure une expérience de développement d'une rapidité exceptionnelle.
- Le backend Express et Node.js tire pleinement parti du modèle d'E/S non bloquant pour gérer efficacement les requêtes REST et les connexions WebSocket simultanées avec une latence minimale.
- La base de données MySQL assure la persistance et la cohérence des données relationnelles complexes tout en respectant les propriétés ACID.
- La sécurité défensive a été intégrée dès la conception (Security by Design) à travers l'utilisation systématique de requêtes SQL paramétrées, de filtres d'assainissement stricts, de flux chiffrés (HTTPS/WSS) et d'une analyse de menaces rigoureuse basée sur le modèle STRIDE.
- L'observabilité de type SIEM léger, s'appuyant sur Promtail, Loki et Grafana, offre une visibilité totale sur l'état de santé du système et permet de détecter proactivement les anomalies ou les tentatives d'intrusion.

---

### 7.2 Compétences Acquises et Retours d'Expérience Pédagogique

Au-delà de la livraison d'un produit logiciel fonctionnel, ce projet de fin d'études a représenté une opportunité d'apprentissage exceptionnelle, permettant de consolider et de mettre en pratique de nombreuses compétences techniques, méthodologiques et humaines.

#### 7.2.1 Maîtrise des Technologies Full-Stack
Ce projet a permis d'approfondir la maîtrise de l'écosystème JavaScript/TypeScript moderne. La conception d'une API REST complète, la gestion des cycles de vie des connexions WebSocket, l'optimisation du rendu React et la modélisation d'une base de données relationnelle complexe ont permis d'acquérir une vision globale et transverse des architectures web modernes.

#### 7.2.2 Sensibilisation à la Sécurité Offensive et Défensive
L'analyse systématique des vulnérabilités (OWASP Top 10) et l'application du modèle de menaces STRIDE ont transformé la vision du développement logiciel. Comprendre comment un attaquant peut exploiter une faille XSS, une injection SQL, un brute-force ou une élévation de privilèges a permis de développer des réflexes de programmation défensive solides, indispensables pour un ingénieur logiciel aujourd'hui.

#### 7.2.3 Rigueur Méthodologique et Qualité Logicielle
L'intégration d'outils d'analyse statique (ESLint), de formatage automatique (Prettier), de tests automatisés (Vitest, Node Test Runner) et d'audits de dépendances (npm audit) a mis en évidence l'importance de l'automatisation pour garantir la qualité et la maintenabilité du code à long terme. La gestion de projet itérative et l'utilisation de Git Flow ont également renforcé la rigueur nécessaire au travail en équipe.

---

### 7.3 Perspectives d'Évolution Technologique et Fonctionnelle

Pour dépasser le cadre du prototype académique et préparer SauccisApp à un déploiement industriel à grande échelle, plusieurs axes d'évolution technologiques et fonctionnels ont été identifiés.

#### 7.3.1 Évolutions de l'Architecture Technique
- **Migration vers Redis pour la gestion des sessions et du cache** : Comme analysé dans la section des difficultés, remplacer le stockage en mémoire vive des défis 2FA par une base Redis permettra d'assurer la scalabilité horizontale du backend et de tolérer les redémarrages de serveurs sans perte d'état.
- **Stockage d'objets Cloud (Amazon S3 / Cloudinary)** : Déporter le stockage des images de publications et des avatars vers un service de stockage d'objets cloud persistant pour s'affranchir des limites du système de fichiers local des conteneurs d'application éphémères.
- **Transition vers des Cookies HttpOnly** : Durcir la sécurité de la gestion des sessions en remplaçant le stockage du JWT dans le `localStorage` par des cookies sécurisés dotés des attributs `HttpOnly`, `Secure` et `SameSite`, neutralisant ainsi le risque de vol de session par faille XSS.
- **Architecture Microservices** : À terme, si la plateforme connaît une forte croissance, découper le backend monolithique Express en microservices autonomes (par exemple, un service d'authentification, un service de publications, et un service de chat temps réel) pour permettre une mise à l'échelle indépendante de chaque module selon sa charge.

#### 7.3.2 Évolutions Fonctionnelles
- **Intégration de WebRTC pour les appels Vocaux et Vidéo réels** : Le cahier des charges initial évoquait la communication vocale et vidéo. L'intégration du protocole WebRTC (Web Real-Time Communication) permettrait d'établir des connexions audio/vidéo directes de pair-à-pair (Peer-to-Peer) entre les navigateurs des utilisateurs au sein des salons vocaux, avec partage d'écran, sans surcharger le serveur backend.
- **Système de Chiffrement de Bout en Bout (E2EE)** : Pour garantir une confidentialité absolue des échanges en messagerie directe, implémenter un protocole de chiffrement de bout en bout (comme le protocole Signal), garantissant que seuls l'émetteur et le destinataire possèdent les clés nécessaires pour déchiffrer les messages, le serveur n'agissant que comme un simple relais aveugle.
- **Développement d'une Application Mobile Native** : Utiliser des technologies comme React Native pour réutiliser une grande partie du code logique et des services du frontend actuel afin de proposer des applications mobiles natives fluides et performantes pour iOS et Android.

#### 7.3.3 Transition vers une Application Desktop avec Electron
Pour la suite du projet, un axe d'évolution majeur consistera à transformer SauccisApp en une véritable application de bureau (Desktop) multiplateforme (Windows, macOS, Linux) en s'appuyant sur le framework **Electron**.

Cette transition répond à des besoins ergonomiques et techniques précis, en phase avec les attentes des utilisateurs de plateformes communautaires temps réel comme Discord ou Slack :
- **Réutilisation de la Stack existante** : L'un des plus grands atouts d'Electron est qu'il permet d'encapsuler notre frontend React/TypeScript/Vite existant sans réécriture majeure. Vite s'intègre parfaitement avec Electron via des outils comme `electron-vite` pour générer des builds de bureau optimisés, légers et performants.
- **Intégration profonde avec le Système d'Exploitation** : Contrairement à une application s'exécutant dans un navigateur web standard (qui est isolée dans un bac à sable strict), une application Electron peut accéder directement aux API du système d'exploitation via Node.js. Cela permet d'implémenter des fonctionnalités indispensables :
  - **Notifications système natives** : Alerter l'utilisateur lors de la réception d'un message direct ou d'une mention dans un salon, même lorsque l'application est réduite ou s'exécute en arrière-plan.
  - **Raccourcis clavier globaux** : Permettre à l'utilisateur de couper son microphone (mute) ou d'activer le push-to-talk à l'aide d'une combinaison de touches (raccourcis système globaux), même s'il est en train de jouer à un jeu vidéo ou de travailler sur une autre application en plein écran.
  - **Lancement automatique et System Tray** : Configurer l'application pour qu'elle se lance automatiquement au démarrage de l'ordinateur et qu'elle se réduise dans la barre des tâches (System Tray / zone de notification) plutôt que de se fermer complètement, assurant une disponibilité constante pour les appels et messages en temps réel.
  - **Meilleure gestion des périphériques audio/vidéo** : Améliorer la stabilité et la qualité des flux WebRTC en accédant directement aux périphériques physiques de capture (caméras, micros, cartes son) et en gérant plus efficacement l'annulation d'écho acoustique et la réduction de bruit au niveau du système.

En conclusion, SauccisApp démontre qu'il est possible de concevoir une plateforme sociale moderne, hybride, performante et hautement sécurisée en s'appuyant sur des technologies open-source et des choix d'architecture rigoureux. Ce projet constitue un jalon solide et une base d'apprentissage inestimable pour de futurs développements dans le domaine du web social et de la sécurité applicative.

---

## PARTIE VIII : BIBLIOGRAPHIE ET RÉFÉRENCES

La conception, le développement et la sécurisation de SauccisApp se sont appuyés sur de nombreuses références académiques, techniques et documentaires. Voici les principales sources utilisées pour ce projet :

- **Sécurité et Cryptographie** :
  - OWASP (Open Web Application Security Project) — *OWASP Top 10:2021 - The Core Critical Application Security Risks*. Référence incontournable pour la protection contre les injections, les défauts de contrôle d'accès et les failles de conception.
  - ANSSI (Agence Nationale de la Sécurité des Systèmes d'Information) — *Guide de sélection d'algorithmes cryptographiques*. Recommandations pour le choix des longueurs de clés et des fonctions de dérivation (Bcrypt, SHA-256).
  - Rescorla, E. — *RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3*. Standard de chiffrement des flux réseau.
  - Jones, M., Bradley, J., & Sakimura, N. — *RFC 7519: JSON Web Token (JWT)*. Standard pour la gestion des sessions d'authentification.

- **Architecture Logicielle et Technologies Web** :
  - Martin, R. C. — *Clean Architecture: A Craftsman's Guide to Software Structure and Design*. Principes de séparation des responsabilités et de modularité.
  - Fielding, R. T. — *Architectural Styles and the Design of Network-based Software Architectures*. Thèse fondatrice sur l'architecture REST.
  - Fette, I., & Melnikov, A. — *RFC 6455: The WebSocket Protocol*. Standard pour les communications bidirectionnelles en temps réel.
  - Haverbeke, M. — *Eloquent JavaScript: A Modern Introduction to Programming*. Référence sur le modèle asynchrone et la boucle d'événements de Node.js.

- **Documentation Officielle des Outils** :
  - Documentation officielle de React (react.dev) — Gestion de l'état, du DOM virtuel et des hooks personnalisés.
  - Documentation officielle de TypeScript (typescriptlang.org) — Typage statique, interfaces et configuration du compilateur.
  - Documentation officielle de Vite (vite.dev) — Outillage de build et Hot Module Replacement.
  - Documentation officielle d'Express (expressjs.com) — Routage, middlewares et gestion des requêtes HTTP.
  - Documentation officielle de MySQL (dev.mysql.com) — Optimisation des requêtes, transactions ACID et intégrité référentielle.
  - Documentation officielle de Grafana Labs (grafana.com) — Configuration de Promtail, Loki et création de tableaux de bord d'observabilité.

---

## PARTIE IX : ANNEXES TECHNIQUES - EXTRAITS DE CODE SOURCE CLÉS

Cette section regroupe les extraits de code source les plus critiques et structurants de SauccisApp. Ces segments de code illustrent la mise en œuvre concrète des concepts d'architecture, de sécurité et de communication temps réel détaillés tout au long de ce rapport.

---

### 9.1 Annexe 1 : Hachage et Validation Sécurisée des Mots de Passe (Bcrypt & Regex)

La sécurité des comptes utilisateurs repose sur une validation stricte de la complexité des mots de passe côté client et côté serveur, suivie d'un hachage adaptatif unidirectionnel avec Bcrypt avant l'enregistrement en base de données MySQL.

#### 9.1.1 Validation de la complexité du mot de passe (backend/middleware/auth.js)
Ce middleware valide que le mot de passe soumis respecte les critères de complexité de l'ANSSI (longueur minimale, majuscule, minuscule, chiffre, caractère spécial) à l'aide d'expressions régulières (Regex).

```javascript
export function validatePassword(password) {
  const p = String(password ?? '')
  if (p.length < 7) {
    return { ok: false, error: 'Le mot de passe doit contenir au moins 7 caractères ou chiffres' }
  }
  if (!/[A-Z]/.test(p)) {
    return { ok: false, error: 'Le mot de passe doit contenir au moins une majuscule' }
  }
  if (!/[a-z]/.test(p)) {
    return { ok: false, error: 'Le mot de passe doit contenir au moins une minuscule' }
  }
  if (!/\d/.test(p)) {
    return { ok: false, error: 'Le mot de passe doit contenir au moins un chiffre' }
  }
  if (!/[^A-Za-z0-9]/.test(p)) {
    return { ok: false, error: 'Le mot de passe doit contenir au moins un caractère spécial (!@#$%%^&*...)' }
  }
  return { ok: true }
}
```

#### 9.1.2 Inscription et hachage adaptatif avec Bcrypt (backend/routes/auth.js)
Lors de l'inscription, le mot de passe en clair est haché à l'aide de l'algorithme Blowfish de Bcrypt avec un facteur de coût de `10` (générant un sel aléatoire de 128 bits unique pour chaque utilisateur).

```javascript
// Extrait de la route POST /api/register
const password = req.body.password;
const pwdCheck = validatePassword(password);
if (!pwdCheck.ok) return res.status(400).json({ error: pwdCheck.error });

// Hachage asynchrone sécurisé avec un sel de coût 10
const hash = await bcrypt.hash(password, 10);

// Insertion sécurisée en base de données avec requêtes paramétrées
await pool.execute(
  `INSERT INTO user (username, email, password_hash, email_verified, email_verification_token) VALUES (?, ?, ?, 0, ?)`,
  [username, email, hash, rawToken]
);
```

---

### 9.2 Annexe 2 : Authentification et Routage WebSocket en Temps Réel (backend/websocket.js)

Le serveur WebSocket gère les connexions persistantes pour le chat et les salons vocaux. L'authentification est obligatoire et s'effectue via un jeton JWT transmis lors du message initial de type `auth`.

```javascript
export function attachWebSocket(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' })

  wss.on('connection', (ws) => {
    let clientUserId = null
    let clientUsername = null
    let clientChannelId = null
    let socketId = null

    ws.on('message', async (data) => {
      try {
        const msg = typeof data === 'string' ? JSON.parse(data) : JSON.parse(data.toString())
        
        // 1. Étape d'authentification obligatoire via JWT
        if (msg.type === 'auth') {
          if (!msg.token) { 
            ws.send(JSON.stringify({ type: 'error', error: 'Token manquant' })); 
            return 
          }
          try {
            const decoded = jwt.verify(msg.token, JWT_SECRET)
            clientUserId = decoded.userId
            const [rows] = await pool.execute('SELECT username FROM user WHERE id = ?', [decoded.userId])
            clientUsername = (rows[0] && rows[0].username) || 'User'
          } catch (e) {
            ws.send(JSON.stringify({ type: 'error', error: 'Token invalide' }))
            return
          }
          socketId = `${clientUserId}-${Date.now()}`
          ws.send(JSON.stringify({ type: 'auth_ok', socketId }))
          return
        }
        
        // Blocage de toutes les requêtes si non authentifié
        if (clientUserId == null) {
          ws.send(JSON.stringify({ type: 'error', error: 'Authentifiez-vous d\'abord (auth)' }))
          return
        }
        
        // 2. Routage des messages : Rejoindre un salon (textuel ou vocal)
        if (msg.type === 'join') {
          const channelId = parsePositiveId(msg.channelId)
          if (channelId === null) { 
            ws.send(JSON.stringify({ type: 'error', error: 'channelId invalide' })); 
            return 
          }
          if (clientChannelId != null) {
            const oldRoom = getRoom(clientChannelId)
            oldRoom.delete(socketId)
            if (oldRoom.size === 0) voiceRooms.delete(clientChannelId)
            broadcastToRoom(clientChannelId, {}, ws)
          }
          clientChannelId = channelId
          getRoom(channelId).set(socketId, { ws, userId: clientUserId, username: clientUsername })
          broadcastToRoom(channelId, {}, null)
          ws.send(JSON.stringify({ type: 'joined', channelId }))
          return
        }
        
        // 3. Routage de la signalisation WebRTC (P2P)
        if (msg.type === 'signal' && msg.targetUserId != null && msg.payload) {
          const room = clientChannelId != null ? getRoom(clientChannelId) : null
          if (!room) return
          for (const [, c] of room) {
            if (c.userId === msg.targetUserId && c.ws.readyState === 1) {
              c.ws.send(JSON.stringify({ 
                type: 'signal', 
                fromUserId: clientUserId, 
                fromUsername: clientUsername, 
                payload: msg.payload 
              }))
              break
            }
          }
        }
      } catch (e) {
        try { ws.send(JSON.stringify({ type: 'error', error: e.message || 'Invalid message' })) } catch (_) {}
      }
    })

    ws.on('close', () => {
      if (clientChannelId != null && socketId) {
        const room = getRoom(clientChannelId)
        room.delete(socketId)
        if (room.size === 0) voiceRooms.delete(clientChannelId)
        broadcastToRoom(clientChannelId, {}, null)
      }
    })
  })

  return wss
}
```

---

### 9.3 Annexe 3 : Initialisation et Signalisation WebRTC pour les Appels Vocaux/Vidéo (src/components/calls/VoiceCallView.tsx)

Côté client, la communication vocale et vidéo s'appuie sur l'API WebRTC standard pour établir des flux de données directs de pair-à-pair (P2P). La signalisation est acheminée via le canal WebSocket configuré ci-dessus.

#### 9.3.1 Initialisation d'une connexion de pair (RTCPeerConnection)
Lorsqu'un nouveau participant rejoint le salon vocal, une instance de `RTCPeerConnection` est créée pour ce pair. Les flux locaux (audio/vidéo) y sont attachés, et la négociation d'offre/réponse SDP commence.

```typescript
// Configuration des serveurs de signalisation STUN de Google pour traverser les NAT
const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];

// Extrait de l'initialisation de la connexion WebRTC
const pc = new RTCPeerConnection({ iceServers });

// 1. Attachement des flux locaux (Audio et Vidéo) à la connexion de pair
if (localStreamRef.current) {
  localStreamRef.current.getTracks().forEach((track) => {
    if (localStreamRef.current) {
      pc.addTrack(track, localStreamRef.current);
    }
  });
}

// 2. Gestion des candidats ICE (Interactive Connectivity Establishment)
pc.onicecandidate = (event) => {
  if (event.candidate) {
    // Envoi du candidat ICE au pair distant via le serveur de signalisation WebSocket
    sendSignal(targetUserId, { candidate: event.candidate });
  }
};

// 3. Réception du flux multimédia distant du pair
pc.ontrack = (event) => {
  if (event.streams && event.streams[0]) {
    const remoteStream = event.streams[0];
    remoteStreamRef.current = remoteStream;
    if (remoteVideoRef.current) {
      // Attachement du flux distant à l'élément vidéo HTML5 pour affichage
      remoteVideoRef.current.srcObject = remoteStream;
    }
    bindRemoteStreamVideoState(remoteStream);
  }
};
```

#### 9.3.2 Capture des flux locaux (getUserMedia)
L'accès au microphone et à la caméra de l'utilisateur est demandé de manière sécurisée via l'API `navigator.mediaDevices.getUserMedia`.

```typescript
// Capture de l'audio et de la caméra locale
try {
  const stream = await navigator.mediaDevices.getUserMedia({ 
    audio: true, 
    video: videoEnabled 
  });
  localStreamRef.current = stream;
  if (localVideoRef.current) {
    // Affichage du retour vidéo local
    localVideoRef.current.srcObject = stream;
  }
} catch (err) {
  console.error("Erreur d'accès aux périphériques multimédias :", err);
  toast.error("Impossible d'accéder au microphone ou à la caméra.");
}
```

---

### 9.4 Annexe 4 : Guide d'Intégration de Figma et Flux de Travail UI/UX

Pour reproduire ou faire évoluer les maquettes graphiques de SauccisApp présentées dans la Partie V, voici le guide méthodologique d'utilisation de Figma :

1. **Création d'un compte et espace de travail** : Rendez-vous sur [figma.com](https://figma.com), créez un compte gratuit et créez un nouveau fichier de conception (Design File) nommé "SauccisApp UI/UX".
2. **Configuration de la grille (Grid System)** : Créez un cadre (Frame) de taille Desktop standard (1440x1024px). Appliquez une grille de mise en page (Layout Grid) de type colonnes : 12 colonnes, largeur automatique, marge de 80px, et gouttière (gutter) de 24px. Cela garantit un alignement parfait conforme à la grille Tailwind CSS.
3. **Importation du kit de composants** : Pour gagner du temps et respecter les standards d'accessibilité, vous pouvez importer la bibliothèque de primitives Radix UI ou un kit de composants Tailwind CSS dans votre fichier Figma.
4. **Création des maquettes interactives** :
   - Dessinez les frames pour l'écran de connexion, le fil d'actualité et le chat communautaire en appliquant la charte graphique sombre (fond `#09090B`, cartes `#18181B`, text `#F4F4F5`, accent `#2563EB`).
   - Utilisez l'onglet **Prototype** dans le panneau de droite de Figma pour lier les boutons aux écrans correspondants. Par exemple, liez le bouton "Se connecter" à l'écran de saisie du code 2FA avec une transition "Dissolve" de 300ms.
5. **Partage et collaboration** : Cliquez sur le bouton "Share" en haut à droite pour générer un lien de consultation publique. Les parties prenantes et les développeurs pourront ainsi consulter la maquette, tester le prototype interactif en temps réel et inspecter les propriétés CSS des éléments pour l'implémentation.

---

*Fin du Rapport Technique Final — SauccisApp 2026.*
