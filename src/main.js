// Point d'entrée : assemble la ville.
import { creerScene } from './scene/scene.js';
import { creerTerrain } from './city/terrain.js';
import { creerRoutes } from './city/routes.js';
import { creerTram } from './city/tram.js';
import { creerQuartiers } from './city/quartiers.js';
import { creerEtiquettes } from './city/etiquettes.js';
import { creerBatiments } from './city/batiments/index.js';
import { creerBarre } from './ui/barre.js';
import { creerAgents } from './agents/index.js';
import { creerLegendeTrafic } from './ui/legende-trafic.js';
import { temps } from './core/temps.js';
import { creerEclairage } from './city/eclairage.js';
import { creerJourNuit } from './scene/jourNuit.js';
import { creerFumees } from './energie/fumees.js';
import { creerEoliennes } from './energie/eoliennes.js';
import { creerSolaire } from './energie/solaire.js';
import { creerReseauChaleur } from './energie/reseau-chaleur.js';
import { creerCarteCarbone } from './energie/carte-carbone.js';

document.getElementById('message-lancement')?.remove();

const app = creerScene(document.getElementById('scene'));
creerTerrain(app.scene);
creerRoutes(app.scene);
creerTram(app.scene);
app.quartiers = creerQuartiers(app.scene);
app.batiments = creerBatiments(app);
app.etiquettes = creerEtiquettes(app);
app.eclairage = creerEclairage(app.scene);
app.agents = creerAgents(app);
app.jourNuit = creerJourNuit(app, app.eclairage);
app.energie = {
  fumees: creerFumees(app, app.batiments.registre.cheminees),
  eoliennes: creerEoliennes(app),
  solaire: creerSolaire(app),
  reseauChaleur: creerReseauChaleur(app),
};
app.carteCarbone = creerCarteCarbone(app);
app.temps = temps;
app.surMiseAJour((dt) => temps.avancer(dt));
creerBarre(app);
creerLegendeTrafic(app.agents);

// Accès depuis la console du navigateur, pratique pour déboguer.
window.heliora = app;
