# TuneLab

Simulateur de remap moteur (entrainement + carriere) en HTML/JS pur, sans build.

- Ouvrir `index.html` (ou `python -m http.server 8765`).
- 19 voitures, stages 1-5, cartes ECU simulees, courbes puissance/couple, rapport de test, replay.
- Tests : `node test/run.js stages`

Les donnees moteur sont indicatives (fiches publiques) et les cartes ECU sont simulees : ce n'est pas un outil de reglage reel.
