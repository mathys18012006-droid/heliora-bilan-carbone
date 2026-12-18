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

## Arborescence

- `index.html` : page principale
- `css/` : styles de l'interface
- `src/config/groupes.js` : noms et couleurs des groupes
- `src/city/layout.js` : plan de la ville (quartiers, routes, tram, bus)
- `src/city/` : dessin du terrain, des routes, du tram, des quartiers, des étiquettes
- `src/city/batiments/` : bâtiments de chaque quartier (un fichier par groupe), fenêtres et arbres
- `src/scene/` : moteur de rendu (caméra, lumières, boucle d'animation)
- `src/core/` : outils (géométrie, réglage de qualité)
- `vendor/three/` : Three.js r187 (licence MIT)
