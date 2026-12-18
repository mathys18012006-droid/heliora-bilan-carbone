// Les 5 groupes de la classe : une couleur par groupe, utilisée partout
// (ville, panneaux, graphiques). Ordre = ordre de passage à l'oral.
export const GROUPES = [
  {
    id: 'habitat', numero: 1, nom: 'Habitat',
    quartier: 'Quartier résidentiel',
    couleur: '#F2A900', fichier: 'data/habitat.json',
  },
  {
    id: 'transports', numero: 2, nom: 'Transports',
    quartier: "Pôle d'échanges, tram et bus",
    couleur: '#1F77D0', fichier: 'data/transports.json',
  },
  {
    id: 'commerce', numero: 3, nom: 'Commerce',
    quartier: 'Centre commercial régional',
    couleur: '#D6458F', fichier: 'data/commerce.json',
  },
  {
    id: 'universite', numero: 4, nom: 'Université',
    quartier: 'Campus universitaire',
    couleur: '#12A06A', fichier: 'data/universite.json',
  },
  {
    id: 'alimentation-dechets-services', numero: 5,
    nom: 'Alimentation, déchets et services publics',
    nomCourt: 'Alimentation, déchets, services',
    quartier: 'Services publics, déchets et énergie',
    couleur: '#8E5BD6', fichier: 'data/alimentation-dechets-services.json',
  },
];

export const groupeParId = Object.fromEntries(GROUPES.map((g) => [g.id, g]));
