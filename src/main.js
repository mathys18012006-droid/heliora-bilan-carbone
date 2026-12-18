// Point d'entrée : assemble la ville.
import { creerScene } from './scene/scene.js';
import { creerTerrain } from './city/terrain.js';
import { creerRoutes } from './city/routes.js';
import { creerTram } from './city/tram.js';
import { creerQuartiers } from './city/quartiers.js';
import { creerEtiquettes } from './city/etiquettes.js';
import { creerBatiments } from './city/batiments/index.js';
import { creerBarre } from './ui/barre.js';

document.getElementById('message-lancement')?.remove();

const app = creerScene(document.getElementById('scene'));
creerTerrain(app.scene);
creerRoutes(app.scene);
creerTram(app.scene);
app.quartiers = creerQuartiers(app.scene);
app.batiments = creerBatiments(app);
app.etiquettes = creerEtiquettes(app);
creerBarre(app);

// Accès depuis la console du navigateur, pratique pour déboguer.
window.heliora = app;
