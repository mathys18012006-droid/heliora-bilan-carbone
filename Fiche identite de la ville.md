# Fiche d'identité de la ville virtuelle

*Projet Bilan Carbone — BUT3 MP/MAE — version 1 du 18/12/2026, à valider par la classe.*

> **Règle d'or :** tous les groupes utilisent ces valeurs. Si un groupe a besoin d'une donnée qui n'est pas ici, il la demande au référent « fiche d'identité », qui l'ajoute pour tout le monde.
>
> Légende : ✅ = validé par la classe (toutes les hypothèses validées le 18/12/2026) · 📚 = donnée sourcée

---

## 1. Cadre général

| Paramètre | Valeur | Statut |
|---|---|---|
| Nom de la ville | **Héliora** (du grec *hélios*, le soleil : une ville utopique tournée vers les énergies propres) | ✅ |
| Population | **50 000 habitants** | ✅ |
| Localisation | **Hauts-de-France** (climat proche de Lille) | ✅ |
| Profil | **Ville dense et urbaine**, bon réseau de transports en commun (tram + bus) | ✅ |
| Année de référence | **2025** (une année complète, la plus récente pour les facteurs d'émission) | ✅ |
| Périmètre | **Territoire + consommation des habitants** (scopes 1, 2 et 3) | ✅ |
| Unité de résultat | tCO₂e par an, puis tCO₂e par habitant | ✅ |
| Référence de comparaison | ~9 tCO₂e/hab (moyenne France, slide 15) ; objectif 2 tCO₂e/hab en 2050 | 📚 |

Comme le périmètre inclut la consommation des habitants, le résultat final est comparable à l'empreinte moyenne d'un Français.

---

## 2. Logements (groupe Habitat)

| Paramètre | Valeur | Statut |
|---|---|---|
| Taille moyenne des ménages | **2,0 personnes par ménage** | ✅ (plus bas que la moyenne nationale de 2,14 en 2023 [INSEE], car ville dense avec des étudiants) |
| Nombre de résidences principales | **25 000 logements** (= 50 000 / 2,0) | calculé |
| Répartition | **80 % appartements (20 000)**, **20 % maisons (5 000)** | ✅ (cohérent avec une ville dense) |
| Surface moyenne | appartement **60 m²**, maison **100 m²** | ✅ |
| Surface totale chauffée | **1 700 000 m²** (20 000 × 60 + 5 000 × 100) | calculé |
| Âge du parc | **50 % avant 1975**, 30 % 1975-2000, 20 % après 2000 | ✅ (parc ancien, typique du Nord) |

### Énergie de chauffage — « réseau de chaleur important » ✅

| Énergie | Part des logements | Statut |
|---|---|---|
| Réseau de chaleur urbain | **40 %** | ✅ |
| Gaz naturel | **30 %** | ✅ |
| Électricité | **25 %** | ✅ |
| Bois / fioul | **5 %** | ✅ |

**Réseau de chaleur :** alimenté à environ **60 % par des énergies renouvelables et de récupération** (chaleur de l'incinérateur de la ville et chaufferie biomasse) et 40 % par du gaz. ✅
→ Le groupe Habitat cherche le facteur d'émission d'un réseau de ce type (Base Empreinte ADEME ou contenu CO₂ réglementaire des réseaux de chaleur).

---

## 3. Mobilité (groupe Transports)

### Répartition des déplacements quotidiens — « voiture ~35 %, TC fort » ✅

| Mode | Part des déplacements | Statut |
|---|---|---|
| Voiture | **35 %** | ✅ |
| Transports en commun (tram + bus) | **25 %** | ✅ |
| Marche | **30 %** | ✅ |
| Vélo | **10 %** | ✅ |

| Paramètre | Valeur | Statut |
|---|---|---|
| Réseau TC | 2 lignes de tram + réseau de bus | ✅ |
| Motorisation du parc automobile | moyenne française (essence / diesel / électrique) | ✅ |
| Déplacements longue distance | moyenne française par habitant (train, avion) | ✅ |

Le groupe Transports cherche les distances moyennes par déplacement et le nombre de déplacements par jour et par habitant (enquêtes mobilité).

---

## 4. Université (groupe Université)

| Paramètre | Valeur | Statut |
|---|---|---|
| Étudiants | **5 000** | ✅ |
| Personnels (enseignants, administratifs, techniques) | **500** | ✅ |
| Étudiants habitant dans la ville | **3 000** (inclus dans les 50 000 habitants) ; 2 000 viennent de l'extérieur | ✅ |
| Surface bâtie | **~55 000 m²** (environ 11 m² par étudiant) | ✅ |
| Équipements | 1 restaurant universitaire, 1 bibliothèque, salles informatiques, 1 datacenter local | ✅ |
| Chauffage du campus | raccordé au réseau de chaleur | ✅ |

---

## 5. Centre commercial (groupe Commerce)

| Paramètre | Valeur | Statut |
|---|---|---|
| Type | **Centre régional** : hypermarché + galerie marchande | ✅ |
| Surface commerciale | **40 000 m²**, dont ~10 000 m² d'hypermarché | ✅ / ✅ |
| Fréquentation | **~5 millions de visites par an** | ✅ |
| Origine des clients | **60 % habitants de la ville, 40 % communes voisines** | ✅ |
| Parking | ~2 000 places | ✅ |
| Chauffage / froid | gaz + électricité (climatisation, froid alimentaire) | ✅ |

---

## 6. Alimentation, déchets et services publics (groupe 5)

### Déchets

| Paramètre | Valeur | Statut |
|---|---|---|
| Déchets ménagers et assimilés | **640 kg/hab/an**, soit **32 000 t/an** pour la ville | 📚 Moyenne Hauts-de-France 2021 (INSEE / ADEME, enquête Collecte) |
| Traitement | incinération avec récupération de chaleur (alimente le réseau de chaleur), recyclage, enfouissement — proportions à chercher | ✅ |

### Alimentation

| Paramètre | Valeur | Statut |
|---|---|---|
| Régime alimentaire | régime moyen français pour les 50 000 habitants | ✅ |
| Base de données | Agribalyse (ADEME) / Base Empreinte | 📚 |

### Services publics

| Paramètre | Valeur | Statut |
|---|---|---|
| Éclairage public | réseau de la ville, part en LED à fixer | ✅ |
| Bâtiments municipaux | mairie, écoles, équipements sportifs, piscine | ✅ |

---

## 7. Données communes à tous les groupes

| Paramètre | Valeur | Statut |
|---|---|---|
| Facteur d'émission de l'électricité | mix moyen France, valeur Base Empreinte ADEME (la même pour tous) | ✅ |
| Source des facteurs d'émission | **Base Empreinte® ADEME** en priorité, toujours citée | ✅ |
| Arrondis | résultats en tCO₂e, arrondis à l'unité | ✅ |

---

## 8. Règles anti double compte

1. **Tous les trajets** (domicile-travail, domicile-université, clients du centre commercial) sont comptés par le groupe **Transports**.
2. L'**électricité et le chauffage des bâtiments** sont comptés par le groupe qui occupe le bâtiment (Habitat, Université, Commerce, Services publics).
3. Les **émissions de l'incinérateur** sont comptées par le groupe 5 (Déchets). La chaleur qu'il fournit au réseau est de la chaleur de récupération : le groupe Habitat ne lui attribue **aucune émission supplémentaire** dans le facteur du réseau de chaleur. ✅
4. Les **repas du restaurant universitaire** sont comptés par l'**Université**, car 2 000 étudiants n'habitent pas la ville. En contrepartie, le groupe 5 **retire de l'alimentation des habitants** les repas pris au RU par les 3 000 étudiants qui habitent Héliora. ✅
5. Les **achats des habitants** sont partagés par type : les **biens de consommation** (vêtements, électronique, équipement…) → groupe **Commerce** ; la **nourriture** → groupe **5**, où qu'elle soit achetée. Le groupe Commerce ne compte que les achats des habitants d'Héliora (60 % des clients) ; ceux des 40 % de clients extérieurs sont hors périmètre, mais peuvent être cités à part. ✅

---

## 9. Points encore ouverts

- [x] Choisir le nom de la ville : Héliora
- [x] Valider ou ajuster toutes les hypothèses
- [x] Trancher les points 3, 4 et 5 des règles anti double compte
- [ ] Désigner le référent « fiche d'identité »

---

## Sources

- INSEE — Taille des ménages, données annuelles de 1968 à 2023 : https://www.insee.fr/fr/statistiques/2381486
- INSEE Hauts-de-France — Déchets ménagers collectés par habitant en 2021 (source ADEME, enquête Collecte) : https://www.insee.fr/fr/statistiques/fichier/8572779/np_ina_192.pdf
- Cours « Bilan carbone individuel et collectif », S. Picart — slides 15 et 33 à 37
