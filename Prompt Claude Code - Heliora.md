# Prompt pour Claude Code — Héliora, ville virtuelle animée

> **Mode d'emploi :** place ce fichier et `Fiche identite de la ville.md` dans un dossier vide, ouvre Claude Code dans ce dossier, puis colle tout le texte sous la ligne ci-dessous. L'adresse du dépôt GitHub est déjà renseignée dans la section « Dépôt GitHub public ».

---

## Contexte

Nous sommes une classe de 13 alternants en BUT3 Mesures Physiques (parcours Mesures et Analyses Environnementales). Pour le module Transition écologique, nous réalisons le **Bilan Carbone® d'une ville virtuelle utopique : Héliora** (50 000 habitants, Hauts-de-France, ville dense et urbaine). Chaque sous-groupe traite un thème :

1. **Habitat** — logements, chauffage, électricité
2. **Transports** — voiture, tram, bus, vélo, marche, longue distance
3. **Commerce** — centre commercial régional de 40 000 m², biens de consommation des habitants
4. **Université** — campus de 5 000 étudiants et 500 personnels, restaurant universitaire
5. **Alimentation, déchets et services publics** — repas des habitants, incinérateur, éclairage public, bâtiments municipaux

**Lis d'abord `Fiche identite de la ville.md` en entier.** C'est la source de vérité : population, logements, mix de chauffage, parts modales, université, centre commercial, déchets et règles anti double compte. Toutes les valeurs du projet doivent en venir.

## Objectif

Construire une **ville 3D animée et vivante**, qui sert à la fois :
- de **support d'oral** façon dashboard interactif (on navigue de quartier en quartier pendant l'exposé) ;
- de **simulateur de scénarios** (des curseurs modifient les leviers de réduction, et le bilan comme la ville réagissent en direct).

## Contraintes techniques

- **Three.js**, JavaScript vanilla en modules ES. **Pas d'étape de build**, pas de framework.
- **Fonctionne hors ligne** : télécharge Three.js (et ses addons comme OrbitControls) dans un dossier `vendor/`. Aucun appel à un CDN au moment de l'oral.
- Lancement simple : `python -m http.server` puis ouvrir le navigateur. Documente-le dans le README.
- **Performance** : doit tourner de façon fluide sur un PC portable d'école branché à un vidéoprojecteur. Style **low-poly**, géométries instanciées (`InstancedMesh`) pour les véhicules, piétons, arbres et fenêtres. Ajoute un bouton « qualité basse / haute » (ombres, nombre d'agents, particules).
- Interface **entièrement en français**, lisible au vidéoprojecteur : grandes polices, fort contraste, une couleur par groupe utilisée partout (ville, panneaux, graphiques).

## La ville

Organise Héliora en **5 quartiers clairement identifiables**, un par groupe, reliés par des routes, deux lignes de tram et un réseau de bus :

- **Quartier résidentiel** : 80 % d'immeubles, 20 % de maisons, bâti ancien et récent mélangé.
- **Centre commercial** : grand bâtiment avec hypermarché et galerie, parking d'environ 2 000 places.
- **Campus universitaire** : bâtiments d'enseignement, bibliothèque, restaurant universitaire, petit datacenter.
- **Services publics et déchets** : mairie, écoles, piscine, **incinérateur** relié au **réseau de chaleur**.
- **Énergie** (utopie oblige) : chaufferie biomasse, panneaux solaires sur les toits, éoliennes, réseau de chaleur visible (canalisations qui s'illuminent).

## Animations (la ville doit être vivante)

- **Trafic** dont les proportions respectent les parts modales de la fiche : voiture 35 %, transports en commun 25 %, marche 30 %, vélo 10 %. Les trams circulent sur leurs deux lignes et s'arrêtent aux stations, les bus suivent leurs lignes, les voitures et vélos suivent les routes.
- **Habitants** : piétons dans les rues, étudiants qui affluent au campus le matin, clients au centre commercial l'après-midi, rues plus calmes la nuit.
- **Cycle jour/nuit** : soleil et ciel qui évoluent, éclairage public et fenêtres qui s'allument le soir. Bouton pause et curseur de vitesse du temps.
- **Énergie et CO₂** : fumées (particules) de l'incinérateur et des cheminées, intensité proportionnelle aux émissions ; éoliennes qui tournent ; chaleur qui circule dans le réseau ; option de **vue « carte de chaleur carbone »** qui colore chaque quartier selon ses émissions.

## Les trois modes

### 1. Mode Présentation (l'oral)
- Une suite d'étapes dans un fichier de configuration : introduction, méthode Bilan Carbone® (scopes 1, 2, 3), fiche d'identité d'Héliora, un arrêt par quartier/groupe, synthèse, leviers, conclusion.
- Navigation aux flèches du clavier (et à la télécommande de présentation, qui envoie les mêmes touches). La caméra **vole en douceur** vers le quartier concerné.
- Chaque étape affiche un panneau latéral et le nom du groupe qui présente.

### 2. Mode Exploration
- Caméra libre (OrbitControls). Survol d'un quartier : surbrillance et nom. **Clic : panneau de bilan du groupe** (voir plus bas).

### 3. Mode Simulateur
- Curseurs pour les principaux leviers, par exemple : part modale du vélo et des transports en commun, part de logements rénovés, part du réseau de chaleur en renouvelable, part de repas végétariens, taux de tri et de réduction des déchets, sobriété de l'éclairage public.
- Le bilan se **recalcule en direct**, et **la ville change visuellement** : moins de voitures et plus de vélos, plus de toits solaires, moins de fumées, etc.
- Bouton « revenir au scénario de référence » et affichage de l'écart en tCO₂e et en %.

## Panneau de bilan d'un groupe

Toujours la même structure, qui reprend la fiche commune de la classe :
1. Périmètre et scopes retenus
2. Données d'entrée et leur source
3. Facteurs d'émission et leur source
4. Calcul détaillé (quantité × facteur d'émission = tCO₂e)
5. Résultat en tCO₂e et part dans le total de la ville
6. Leviers de réduction

## Tableau de bord permanent

Un bandeau toujours visible avec :
- le total de la ville en **tCO₂e/an** ;
- le résultat en **tCO₂e par habitant**, sur une jauge qui situe Héliora par rapport à la **moyenne française (~9 tCO₂e/hab)** et à **l'objectif 2050 (2 tCO₂e/hab)** ;
- la répartition par groupe et par scope (graphique simple en canvas ou SVG, sans bibliothèque lourde).

## Données : séparées du code, faciles à modifier

C'est le point le plus important : **les 5 groupes vont remplir leurs propres chiffres**, sans toucher au code.

- **Un fichier de données par groupe**, pour que 5 groupes puissent travailler en parallèle sur GitHub sans conflits : `data/ville.json` (hypothèses de la fiche d'identité), puis `data/habitat.json`, `data/transports.json`, `data/commerce.json`, `data/universite.json`, `data/alimentation-dechets-services.json`. Chacun contient les postes d'émission du groupe (quantité, unité, facteur d'émission, unité du facteur, **source**, scope), ses leviers et leurs effets.
- Le moteur de calcul fait **quantité × facteur d'émission** pour chaque poste et additionne.
- **N'invente pas de facteurs d'émission présentés comme vrais.** Mets des valeurs provisoires d'ordre de grandeur, marquées `"statut": "provisoire"` avec `"source": "À compléter — Base Empreinte ADEME"`. L'interface affiche un badge « provisoire » sur tout résultat qui en dépend, pour qu'on sache ce qui reste à sourcer.
- Respecte les **règles anti double compte** de la fiche (tous les trajets chez Transports, repas du RU chez Université, chaleur de l'incinérateur non recomptée dans le réseau, biens de consommation chez Commerce et nourriture chez le groupe 5).
- Ajoute un fichier `data/LISEZ-MOI-DONNEES.md` qui explique à des étudiants non développeurs comment modifier leurs chiffres, avec un exemple.

## Livrables

- Le projet complet, avec cette arborescence ou proche : `index.html`, `src/` (scène, agents, cycle jour/nuit, modes, calcul, interface), `data/`, `vendor/`, `README.md`.
- Un `README.md` : lancement, navigation (touches clavier), modification des données, liste des étapes de présentation.

## Dépôt GitHub public

Tout le projet doit être versionné sur un **dépôt GitHub public déjà créé** (vide) : **https://github.com/mathys18012006-droid/heliora-bilan-carbone.git**. Les 13 étudiants de la classe y travailleront.

Je travaille sur un PC d'entreprise : **GitHub CLI (`gh`) n'est pas installé et je ne peux pas l'installer**. Utilise uniquement `git`, et n'essaie pas d'installer quoi que ce soit.

1. **Dès le début, avant de coder** : vérifie que `git` fonctionne (`git --version`). S'il ne fonctionne pas, arrête-toi et dis-le-moi.
2. Initialise un dépôt Git dans ce dossier avec la branche `main`, ajoute un `.gitignore` adapté (fichiers système comme `.DS_Store` et `Thumbs.db`, dossiers d'éditeur, fichiers temporaires), fais un premier commit avec le contenu actuel du dossier (ce prompt et la fiche d'identité), ajoute le dépôt distant avec `git remote add origin https://github.com/mathys18012006-droid/heliora-bilan-carbone.git`, puis `git push -u origin main`. Au premier push, une fenêtre de connexion GitHub peut s'ouvrir : préviens-moi et attends que je me connecte. Si le push échoue (authentification, proxy de l'entreprise…), arrête-toi et explique-moi le problème au lieu de le contourner.
3. **Ne versionne jamais** de jeton, de mot de passe ni de fichier `.env`.
4. **Un commit par étape validée**, avec un message clair en français (par exemple « Ajout du cycle jour/nuit »), puis `git push`.
5. À la fin, **donne-moi la marche à suivre pour activer GitHub Pages** depuis le site (Settings → Pages → branche `main`, dossier racine) et ajoute l'adresse prévue du site en haut du README.
6. Ajoute dans le README une section « Contribuer » pour la classe : chaque groupe ne modifie que son propre fichier dans `data/`, et la marche à suivre pour le faire directement depuis l'interface web de GitHub (sans installer Git).

## Méthode de travail

1. **Commence par un plan** : arborescence, structure des fichiers de données, découpage en étapes. Montre-le-moi avant de coder (le dépôt GitHub peut être créé avant, avec le commit initial).
2. Construis par étapes, en vérifiant chacune : (a) terrain, routes et quartiers ; (b) bâtiments ; (c) trafic et habitants ; (d) cycle jour/nuit ; (e) énergie et fumées ; (f) données et moteur de calcul ; (g) panneaux et tableau de bord ; (h) mode présentation ; (i) simulateur.
3. À chaque étape, lance le serveur local, vérifie qu'il n'y a **aucune erreur dans la console** et que l'animation reste fluide, puis commit et push.
4. À la fin, vérifie que tout fonctionne **sans connexion internet** en local **et** en ligne sur GitHub Pages.
