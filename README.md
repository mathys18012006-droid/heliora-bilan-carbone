# Héliora — Bilan Carbone® d'une ville utopique

Ville virtuelle 3D animée (Three.js) qui sert de support d'oral et de simulateur
pour le Bilan Carbone® de la classe BUT3 MP/MAE.

> Projet en construction : ce README sera complété à chaque étape.

## Lancer le projet

Aucune installation ni connexion internet n'est nécessaire (Three.js est fourni dans `vendor/`).

1. Ouvrir un terminal dans le dossier du projet.
2. Lancer : `python -m http.server`
3. Ouvrir <http://localhost:8000> dans le navigateur.

Ouvrir `index.html` par double-clic ne fonctionne pas : le navigateur bloque les modules JavaScript sans serveur.

## Les 5 quartiers

| N° | Groupe | Quartier | Couleur |
|---|---|---|---|
| 1 | Habitat | Quartier résidentiel (nord-ouest) | ambre |
| 2 | Transports | Pôle d'échanges au centre, 2 lignes de tram, 3 lignes de bus | bleu |
| 3 | Commerce | Centre commercial régional (nord-est) | magenta |
| 4 | Université | Campus universitaire (sud-ouest) | vert |
| 5 | Alimentation, déchets et services publics | Mairie, incinérateur, énergie et parc éolien (sud-est) | violet |

## La ville vivante

- **Horloge et cycle jour/nuit** : la journée démarre à 8 h ; 1 heure à Héliora dure 15 secondes par défaut.
  Le soleil se lève vers 6 h et se couche vers 20 h ; le soir, les fenêtres et les lampadaires s'allument
  (davantage dans le quartier résidentiel en soirée, presque tout est éteint vers 2 h).
- **Commandes du temps** (barre du haut) : bouton pause/lecture (ou touche **P**), curseur pour choisir
  l'heure, curseur de vitesse (1 h = 60 s … 1 h = 2 s).
- **Trafic** : le nombre de voitures, de vélos et de piétons respecte les parts modales de la fiche
  (voiture 35 %, transports en commun 25 %, marche 30 %, vélo 10 %), multipliées par l'affluence de l'heure
  (pointes à 8 h et 18 h, rues presque vides la nuit). Le panneau en bas à gauche affiche ces chiffres en direct.
- **Destinations selon l'heure** : étudiants vers le campus le matin, clients vers le centre commercial
  l'après-midi, retour vers le quartier résidentiel le soir.
- **Foules** : étudiants qui affluent dans les allées du campus le matin, clients qui convergent vers
  l'entrée du centre commercial l'après-midi.
- **Tram A et B** : rames de 3 modules qui s'arrêtent à chaque station (pas de service de 0 h 30 à 5 h).
- **Bus 1, 2 et 3** : arrêts aux abribus, à la couleur de leur ligne.
- **Parkings** : le remplissage suit l'heure (centre commercial plein l'après-midi, parking relais en journée).

## L'énergie

Les installations d'énergie sont dans le quartier du groupe 5 (alimentation, déchets, services) :

- **Incinérateur** (valorisation énergétique) et **chaufferie** : leurs cheminées fument, plus fort en hiver
  et aux heures de chauffe. Les cheminées des logements et des maisons fument aussi, plus discrètement.
  Les fumées suivent un vent d'ouest.
- **Réseau de chaleur** : tuyaux dessinés sous les avenues, de l'incinérateur et de la chaufferie vers
  le quartier résidentiel ; des pulsations lumineuses montrent la chaleur qui circule (mieux visibles la nuit).
- **Parc éolien** : 6 éoliennes au sud-est de la ville, rotors face au vent, feux rouges clignotants la nuit.
- **Panneaux solaires** : environ 35 % des toits plats sont équipés.
- **Carte carbone** : vue qui colore chaque quartier selon ses émissions. Elle sera activable à l'étape
  suivante, quand les données des groupes seront branchées.

## Arborescence

- `index.html` : page principale
- `css/` : styles de l'interface
- `src/config/groupes.js` : noms et couleurs des groupes
- `src/city/layout.js` : plan de la ville (quartiers, routes, tram, bus)
- `src/city/` : dessin du terrain, des routes, du tram, des quartiers, des étiquettes
- `src/city/batiments/` : bâtiments de chaque quartier (un fichier par groupe), fenêtres et arbres
- `src/agents/` : trafic et habitants (voitures, vélos, piétons, trams, bus, stationnement)
- `src/scene/` : moteur de rendu (caméra, lumières, boucle d'animation) et cycle jour/nuit
- `src/city/eclairage.js` : éclairage public (lampadaires et halos)
- `src/energie/` : fumées, éoliennes, panneaux solaires, réseau de chaleur, carte carbone
- `src/core/` : outils (géométrie, horloge de la ville, réglage de qualité)
- `vendor/three/` : Three.js r187 (licence MIT)
