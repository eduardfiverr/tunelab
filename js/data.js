/* TuneLab - données : moteurs, voitures, pièces, stages, glossaire.
   Les chiffres moteur sont des ordres de grandeur issus des fiches techniques publiques (de memoire, non verifies un par un).
   Les cartographies ECU ne sont PAS celles des vraies voitures : elles sont generees par le modèle physique de model.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TLData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* fuel: d = diesel, p = essence ; asp: t = turbo, n = atmosphérique
     T0 = couple max (Nm) a tqRpm ; P = puissance max (kW) a pRpm ; red = régime max ; knee = debut de la chute de couple (turbo) */
  const E = (id, name, code, fuel, asp, cyl, displ, T0, tqRpm, P, pRpm, red, comp, knee, kb) =>
    ({ id, name, code, fuel, asp, cyl, displ, T0, tqRpm, P, pRpm, red, comp, knee, kb: kb || 0 });
  const ENGINES = [
    E('ea288-150', '2.0 TDI 150', 'EA288 diesel', 'd', 't', 4, 1.968, 340, 2000, 110, 3750, 4900, 16.2, 2800),
    E('b47-184', '2.0 diesel 184', 'B47 diesel', 'd', 't', 4, 1.995, 380, 2200, 135, 4000, 5000, 16.5, 2900),
    E('ea288-190', '2.0 TDI 190', 'EA288 evo diesel', 'd', 't', 4, 1.968, 400, 2200, 140, 4000, 4900, 15.5, 3000),
    E('psa-130', '1.5 BlueHDi 130', 'DV5 diesel', 'd', 't', 4, 1.499, 300, 1900, 96, 3750, 4700, 16.0, 2700),
    E('k9k-110', '1.5 dCi 110', 'K9K diesel', 'd', 't', 4, 1.461, 260, 1900, 81, 4000, 4800, 15.7, 2700),
    E('duratorq-32', '3.2 5 cylindres', 'Duratorq diesel', 'd', 't', 5, 3.198, 470, 2000, 147, 3000, 4500, 15.7, 2600),
    E('gd-24', '2.4 D-4D', 'GD diesel', 'd', 't', 4, 2.393, 400, 1800, 110, 3400, 4500, 15.6, 2500),
    E('om651-163', '2.1 CDI 163', 'OM651 diesel', 'd', 't', 4, 2.143, 360, 1900, 120, 3800, 4600, 16.2, 2600),
    E('n57-258', '3.0 6 cyl. diesel 258', 'N57 diesel', 'd', 't', 6, 2.993, 560, 2100, 190, 4000, 5000, 16.0, 3000),

    E('mx5-nd20', '2.0 SkyActiv-G', 'ND atmo', 'p', 'n', 4, 1.998, 200, 4600, 118, 6000, 7500, 13.0),
    E('k20a2', '2.0 i-VTEC type R', 'K20A2 atmo', 'p', 'n', 4, 1.998, 196, 5900, 147, 7400, 8200, 11.5),
    E('s54', '3.2 6 cyl. M', 'S54 atmo', 'p', 'n', 6, 3.246, 365, 4900, 252, 7900, 8200, 11.5),
    E('m96-36', '3.6 flat-6', 'M96 atmo', 'p', 'n', 6, 3.596, 370, 4250, 239, 6600, 7300, 11.3),
    E('f4r-rs', '2.0 16V RS', 'F4R atmo', 'p', 'n', 4, 1.998, 215, 5550, 148, 7250, 7500, 11.0),
    E('f22c1', '2.2 VTEC', 'F22C atmo', 'p', 'n', 4, 2.157, 218, 6800, 176, 7800, 8300, 11.1),
    E('fa20', '2.0 boxer', 'FA20 atmo', 'p', 'n', 4, 1.998, 205, 6400, 147, 7000, 7500, 12.5),
    E('vq35', '3.5 V6', 'VQ35 atmo', 'p', 'n', 6, 3.498, 358, 4800, 211, 6200, 6800, 10.3),

    E('ea888-245', '2.0 TSI 245', 'EA888 turbo', 'p', 't', 4, 1.984, 370, 2200, 180, 5600, 6700, 9.6, 4300),
    E('m5p-280', '1.8 TCe 280', 'M5P turbo', 'p', 't', 4, 1.798, 390, 2500, 206, 6000, 6700, 9.5, 4500, 3),
    E('b58-340', '3.0 6 cyl. turbo', 'B58 turbo', 'p', 't', 6, 2.998, 500, 2200, 250, 5800, 7000, 11.0, 4500, 3),

    E('ea888-310', '2.0 TSI 310', 'EA888 gen3 turbo', 'p', 't', 4, 1.984, 400, 2300, 228, 5900, 6700, 9.6, 5200, 2.5),
    E('ea855-400', '2.5 5 cyl. turbo 400', 'EA855 evo turbo', 'p', 't', 5, 2.480, 480, 2200, 294, 5850, 7000, 10.0, 5200, 2),
    E('ea839-450', '2.9 V6 biturbo 450', 'EA839 biturbo', 'p', 't', 6, 2.894, 600, 2500, 331, 5700, 6800, 10.0, 5000, 3),
    E('ea825-600', '4.0 V8 biturbo 600', 'EA825 V8 biturbo', 'p', 't', 8, 3.996, 800, 2400, 441, 6000, 6800, 9.7, 4800, 2.5),
    E('ea824-540', '5.2 V10', 'EA824 atmo', 'p', 'n', 10, 5.204, 540, 6500, 397, 8250, 8700, 12.5),
    E('s55-431', '3.0 6 cyl. biturbo 431', 'S55 biturbo', 'p', 't', 6, 2.979, 550, 2500, 317, 6500, 7600, 10.2, 5500, 1.5),
    E('m139-421', '2.0 turbo 421', 'M139 turbo', 'p', 't', 4, 1.991, 500, 3000, 310, 6750, 7200, 9.0, 5200, 5.5),
    E('m177-510', '4.0 V8 biturbo 510', 'M177 V8 biturbo', 'p', 't', 8, 3.982, 700, 2500, 375, 5750, 7000, 8.6, 4500, 0),
    E('vr38-570', '3.8 V6 biturbo 570', 'VR38DETT biturbo', 'p', 't', 6, 3.799, 637, 3500, 419, 6800, 7100, 9.0, 5800, 0),
    E('ecoboost-350', '2.3 EcoBoost 350', 'EcoBoost turbo', 'p', 't', 4, 2.261, 440, 2500, 257, 6000, 6800, 9.5, 4600, 1.5),
    E('k20c1', '2.0 VTEC turbo 320', 'K20C1 turbo', 'p', 't', 4, 1.996, 400, 3000, 235, 6500, 7000, 9.8, 4500, 2.5),
    E('9a2-650', '3.7 flat-6 biturbo 650', '9A2 evo biturbo', 'p', 't', 6, 3.745, 800, 3000, 478, 6750, 7200, 9.0, 4500, 2.5),
    E('b58-374', '3.0 6 cyl. turbo 374', 'B58 evo turbo', 'p', 't', 6, 2.998, 500, 2200, 275, 5500, 7000, 10.2, 5000, 2.5),
    E('s55-410', '3.0 6 cyl. biturbo 410', 'S55 biturbo', 'p', 't', 6, 2.979, 550, 2500, 302, 6300, 7600, 10.2, 5500, 1.5),
    E('s58-510', '3.0 6 cyl. biturbo 510', 'S58 biturbo', 'p', 't', 6, 2.993, 650, 2800, 375, 6250, 7200, 9.3, 5500, 2),
    E('s63-600', '4.4 V8 biturbo 600', 'S63 V8 biturbo', 'p', 't', 8, 4.395, 750, 2200, 441, 6000, 7200, 10.0, 5600, 2),
    E('m177-612', '4.0 V8 biturbo 612', 'M177 V8 biturbo', 'p', 't', 8, 3.982, 850, 2800, 450, 5750, 7000, 8.6, 4500, 2),
  ];

  /* body : hatch sedan coupe roadster pickup van */
  const C = (id, brand, model, year, body, color, engine) => ({ id, brand, model, year, body, color, engine });
  const CARS = [
    C('golf7', 'Volkswagen', 'Golf VII 2.0 TDI 150', 2016, 'hatch', '#c4c9d1', 'ea288-150'),
    C('320d', 'BMW', '320d F30', 2015, 'sedan', '#1c2a4a', 'b47-184'),
    C('a4tdi', 'Audi', 'A4 B9 2.0 TDI 190', 2018, 'sedan', '#6b7280', 'ea288-190'),
    C('308', 'Peugeot', '308 BlueHDi 130', 2018, 'hatch', '#9aa3ad', 'psa-130'),
    C('megane', 'Renault', 'Megane dCi 110', 2017, 'hatch', '#b3361f', 'k9k-110'),
    C('ranger', 'Ford', 'Ranger 3.2', 2016, 'pickup', '#d9d9d9', 'duratorq-32'),
    C('hilux', 'Toyota', 'Hilux 2.4 D-4D', 2018, 'pickup', '#2c3e2f', 'gd-24'),
    C('sprinter', 'Mercedes', 'Sprinter 316 CDI', 2016, 'van', '#e9ecef', 'om651-163'),
    C('mx5', 'Mazda', 'MX-5 ND 2.0', 2019, 'roadster', '#a3141b', 'mx5-nd20'),
    C('ep3', 'Honda', 'Civic Type R EP3', 2004, 'hatch', '#d7d7d7', 'k20a2'),
    C('e46m3', 'BMW', 'M3 E46', 2003, 'coupe', '#2d3b57', 's54'),
    C('997', 'Porsche', '911 Carrera 997', 2006, 'coupe', '#d8a300', 'm96-36'),
    C('clio', 'Renault', 'Clio RS 200', 2010, 'hatch', '#d1b100', 'f4r-rs'),
    C('s2000', 'Honda', 'S2000 AP2', 2006, 'roadster', '#c5c8cc', 'f22c1'),
    C('gt86', 'Toyota', 'GT86', 2014, 'coupe', '#d65a1e', 'fa20'),
    C('350z', 'Nissan', '350Z', 2004, 'coupe', '#3c6fb4', 'vq35'),
    C('gti', 'Volkswagen', 'Golf GTI Performance', 2018, 'hatch', '#b4222d', 'ea888-245'),
    C('rs280', 'Renault', 'Megane RS 280', 2019, 'hatch', '#e1a400', 'm5p-280'),
    C('supra', 'Toyota', 'GR Supra A90', 2020, 'coupe', '#8b1a1a', 'b58-340'),
    C('a3tdi', 'Audi', 'A3 Sportback 2.0 TDI 150', 2017, 'hatch', '#b5babf', 'ea288-150'),
    C('s3', 'Audi', 'S3 Sportback 8V', 2016, 'hatch', '#243b8a', 'ea888-310'),
    C('rs3', 'Audi', 'RS3 Sportback 8V', 2017, 'hatch', '#8b9097', 'ea855-400'),
    C('rs3b', 'Audi', 'RS3 Berline 8Y', 2022, 'sedan', '#2d5a3d', 'ea855-400'),
    C('ttrs', 'Audi', 'TT RS 8S', 2018, 'coupe', '#c0312b', 'ea855-400'),
    C('rs4', 'Audi', 'RS4 Avant B9', 2019, 'wagon', '#555a61', 'ea839-450'),
    C('rs6', 'Audi', 'RS6 Avant C8', 2020, 'wagon', '#1f3fa8', 'ea825-600'),
    C('r8', 'Audi', 'R8 V10 plus', 2017, 'coupe', '#e0b800', 'ea824-540'),
    C('m3f80', 'BMW', 'M3 F80', 2016, 'sedan', '#2b4fa8', 's55-431'),
    C('a45', 'Mercedes', 'A45 AMG S', 2019, 'hatch', '#c8cbd0', 'm139-421'),
    C('c63', 'Mercedes', 'C63 AMG S', 2019, 'sedan', '#9aa0aa', 'm177-510'),
    C('gtr', 'Nissan', 'GT-R R35', 2017, 'coupe', '#b9bec6', 'vr38-570'),
    C('focusrs', 'Ford', 'Focus RS Mk3', 2017, 'hatch', '#2f7ed0', 'ecoboost-350'),
    C('fk8', 'Honda', 'Civic Type R FK8', 2018, 'hatch', '#ececef', 'k20c1'),
    C('t992', 'Porsche', '911 Turbo S 992', 2021, 'coupe', '#2b4a7a', '9a2-650'),
    C('m340i', 'BMW', 'M340i G20', 2020, 'sedan', '#7a1f2b', 'b58-374'),
    C('m2', 'BMW', 'M2 Competition F87', 2019, 'coupe', '#e07a1a', 's55-410'),
    C('m3g80', 'BMW', 'M3 Competition G80', 2021, 'sedan', '#2f7a4d', 's58-510'),
    C('m5f90', 'BMW', 'M5 Competition F90', 2019, 'sedan', '#1e2a52', 's63-600'),
    C('e63s', 'Mercedes', 'E63 S AMG W213', 2018, 'sedan', '#5b6068', 'm177-612'),
  ];

  /* ------------------------------------------------------------ pièces
     slot, tier (stage a partir duquel elle est proposee), prix, effets, filtre moteur.
     only : 'd' diesel, 'p' essence, 'n' atmo, 't' turbo (le moteur courant). */
  const PARTS = [];
  const P = (slot, id, name, tier, price, fx, desc, only, rec) => PARTS.push({ slot, id, name, tier, price, fx, desc, only: only || '', rec: rec || [] });

  P('intake', 'int-sport', 'Filtre à air sport', 2, 90, { ve: 1.008, iat: -1 }, "Filtre moins restrictif. Gain minime mais gratuit en chaleur.");
  P('intake', 'int-kit', 'Kit admission directe', 2, 450, { ve: 1.022, iat: -3 }, "Boîte à air + tuyau lisse. Plus d'air, un peu plus de bruit d'admission.");
  P('intake', 'int-itb', 'Papillons individuels (ITB)', 4, 3200, { ve: 1.05, iat: -4, camShift: 0.02 }, "Un papillon par cylindre : réponse très vive et meilleur remplissage à haut régime.", 'n');

  P('intercooler', 'ic-1', 'Intercooler plus gros', 2, 700, { iat: -14 }, "Refroidit mieux l'air comprime : plus dense, moins de cliquetis, moins de chaleur.", 't');
  P('intercooler', 'ic-2', 'Intercooler face avant', 3, 1400, { iat: -26 }, "Grosse surface d'échange, perte de charge faible.", 't');
  P('intercooler', 'ic-3', 'Échangeur air/eau course', 5, 2800, { iat: -40 }, "Meilleur refroidissement possible, pour les puissances élevées.", 't');

  P('turbo', 'tb-1', 'Turbo hybride', 3, 2400, { gain: 1.18, rS: 150, tau: 0.05, pr: 1.25 }, "Même carter, roue plus grosse : plus de débit sans trop de temps de réponse.", 't');
  P('turbo', 'tb-2', 'Turbo plus gros', 4, 4200, { gain: 1.4, rS: 350, tau: 0.15, pr: 1.55 }, "Beaucoup plus de débit, mais il se réveille plus haut en régime.", 't');
  P('turbo', 'tb-3', 'Gros turbo', 5, 6800, { gain: 1.8, rS: 650, tau: 0.3, pr: 2.0 }, "Pour les gros objectifs : puissant, très long à se réveiller.", 't');
  P('turbo', 'kit-1', 'Kit turbo basse pression (0,5 bar)', 4, 5200, { kit: 1.5 }, "Transforme l'atmo en turbo. Pression douce : le moteur d'origine encaisse à peu près.", 'n', ['inj-1', 'ic-1']);
  P('turbo', 'kit-2', 'Kit turbo moyenne pression (0,9 bar)', 5, 7800, { kit: 1.9 }, "Gros gain, mais il faut des pistons forgés et plus de carburant.", 'n', ['int-f1', 'inj-2', 'pump-2', 'ic-2']);
  P('turbo', 'kit-3', 'Kit turbo haute pression (1,3 bar)', 5, 10500, { kit: 2.3 }, "Pour un moteur renforce. Le cliquetis et l'embrayage deviennent les limites.", 'n', ['int-f2', 'inj-3', 'pump-3', 'ic-3', 'cl-2']);

  P('manifold', 'hdr', 'Collecteur tubulaire / headers', 3, 1300, { ve: 1.03, back: 0.93 }, "Évacuation des gaz plus fluide : gain surtout à haut régime, bruit en plus.");
  P('cat', 'cat-sport', 'Catalyseur sport', 2, 450, { back: 0.96 }, "Moins de contre-pression, dépollution conservée.");
  P('cat', 'cat-none', 'Catalyseur supprime (circuit)', 3, 180, { back: 0.88, noCat: 1 }, "Meilleur débit mais non homologué : usage circuit uniquement.");
  P('exhaust', 'ex-cb', 'Ligne cat-back inox', 2, 850, { back: 0.95 }, "Silencieux moins restrictif, sonorité plus marquée.");
  P('exhaust', 'ex-str', 'Ligne libre (straight-through)', 4, 1500, { back: 0.9 }, "Quasiment pas de contre-pression. Très bruyant.");

  P('inj', 'inj-1', 'Injecteurs +20 %', 3, 900, { inj: 1.2 }, "Plus de débit de carburant possible avant que l'ECU plafonne.");
  P('inj', 'inj-2', 'Injecteurs +40 %', 4, 1800, { inj: 1.4 }, "Pour les gros gains de puissance.");
  P('inj', 'inj-3', 'Injecteurs +70 %', 5, 3400, { inj: 1.7 }, "Débit très élevé, pour les builds extrêmes.");
  P('pump', 'pump-1', 'Pompe haute pression renforcée', 3, 800, { pump: 1.2 }, "Alimente les injecteurs : sans elle, le débit chute à haut régime.");
  P('pump', 'pump-2', 'Pompe HP + régulateur', 4, 1700, { pump: 1.45 }, "Débit nettement supérieur, rail plus stable.");
  P('pump', 'pump-3', 'Pompe double / rail course', 5, 3000, { pump: 1.8 }, "Pour les builds extrêmes.");

  P('internals', 'int-f1', 'Pistons et bielles forgés', 4, 3800, { pcp: 25, knock: 1.0 }, "Le bas moteur tient plus de pression cylindre et de cliquetis.");
  P('internals', 'int-f2', 'Forgés + compression abaissée', 5, 5200, { pcp: 45, knock: 2.0, cr: -1.0 }, "Pistons forgés à compression réduite : indispensable pour de fortes pressions de turbo en essence.");
  P('cams', 'cam-1', 'Arbres à cames sport', 3, 1800, { camShift: 0.1, ve: 1.025 }, "Ouvrent les soupapes plus longtemps : gain en haut, perte en bas.", 'n');
  P('cams', 'cam-2', 'Arbres à cames course', 4, 3200, { camShift: 0.18, ve: 1.03 }, "Profil très agressif. Ralenti nerveux, gain important à haut régime.", 'n');
  P('head', 'head-1', 'Culasse polie / portée', 3, 1500, { ve: 1.03 }, "Conduits mieux écoulés : plus d'air à tous les régimes.");
  P('bore', 'bore-1', 'Alesage / course +8 % (cylindrée)', 4, 3600, { disp: 1.08 }, "Plus de cylindrée : plus d'air et plus de couple partout. Demande des internes forgés.", '', ['int-f1']);
  P('bore', 'bore-2', 'Stroker +15 % (cylindrée)', 5, 5200, { disp: 1.15 }, "Grosse augmentation de cylindrée. Moteur renforce obligatoire.", '', ['int-f2']);
  P('cooling', 'cool-1', 'Radiateur et circuit d\'huile renforcés', 2, 600, { knock: 0.4, egt: -20 }, "Moteur plus frais : moins de cliquetis, EGT un peu plus basse.");
  P('cooling', 'cool-2', 'Radiateur alu + refroidisseur d\'huile', 4, 1400, { knock: 0.8, egt: -40 }, "Meilleur refroidissement en usage intensif.");

  P('clutch', 'cl-1', 'Embrayage renforce', 2, 700, { clutch: 1.4 }, "Supporte plus de couple avant de patiner.");
  P('clutch', 'cl-2', 'Embrayage fritté', 4, 1400, { clutch: 2.0 }, "Tient bien le couple, plus raide à la pédale.");
  P('clutch', 'cl-3', 'Embrayage bidisque', 5, 2600, { clutch: 3.0 }, "Pour les gros couples.");
  P('flywheel', 'fw-1', 'Volant moteur allégé', 3, 650, { fly: 0.7 }, "Moteur plus vif. Le banc monte plus vite en régime : le turbo a moins de temps pour réagir.");
  P('gearbox', 'gb-1', 'Boîte renforcée', 3, 3500, { gear: 1.5 }, "Pignons renforcés : supporte plus de couple.");
  P('gearbox', 'gb-2', 'Boîte séquentielle', 5, 7000, { gear: 2.6, ratio: 1.12 }, "Pour très gros couples, rapports plus courts.");

  /* pieces bonus : choix supplementaires par stage, filtres selon le moteur de la voiture (p essence, d diesel, n atmo, t turbo) */
  P('intake', 'int-cone', 'Filtre à cône', 2, 140, { ve: 1.012 }, "Filtre ouvert très peu coûteux. Un peu plus d'air, un peu plus de bruit.");
  P('intake', 'int-cold', 'Boîte à air froid + conduit', 3, 700, { ve: 1.03, iat: -5 }, "Va chercher l'air frais à l'avant : plus dense, plus de puissance.");
  P('throttle', 'thr-1', 'Corps de papillon élargi', 3, 750, { ve: 1.015 }, "Papillon plus gros : moins de restriction à pleine charge.", 'p');
  P('throttle', 'thr-2', 'Papillon élargi + répartiteur', 4, 1500, { ve: 1.03 }, "Meilleure distribution de l'air aux cylindres.", 'p');
  P('intercooler', 'ic-w', 'Injection eau / méthanol', 3, 1100, { iat: -22, knock: 1.0 }, "Refroidit la charge et calme le cliquetis : permet plus d'avance et de pression.", 'p');
  P('turbo', 'tb-0', 'Wastegate réglée + durite renforcée', 2, 900, { gain: 1.06, tau: 0.01, pr: 1.08 }, "Petit gain sans changer le turbo : la pression tient mieux.", 't');
  P('manifold', 'dp-1', 'Downpipe sport (catalysé)', 3, 900, { back: 0.93, ve: 1.01 }, "Sortie de turbo plus libre : spool plus vif et un peu plus de puissance.", 't');
  P('manifold', 'hdr-2', 'Collecteur 4-2-1 course', 4, 2100, { ve: 1.045, back: 0.9 }, "Ligne d'échappement très fluide, gain marqué à haut régime.", 'n');
  P('exhaust', 'ex-mid', 'Silencieux intermédiaire sport', 2, 300, { back: 0.98 }, "Petit gain pour peu d'argent.");
  P('inj', 'inj-0', 'Injecteurs +10 %', 2, 450, { inj: 1.1 }, "Un peu de marge de débit pour une reprogrammation propre.");
  P('pump', 'pump-0', 'Pompe basse pression renforcée', 2, 350, { pump: 1.1 }, "Évite que l'alimentation limite avant les injecteurs.");
  P('internals', 'int-f0', 'Joint de culasse et goujons renforcés', 3, 1100, { pcp: 10, knock: 0.3 }, "Tient mieux la pression : première étape avant les pièces forgées.");
  P('cams', 'cam-0', 'Calage d\'arbres à cames réglable', 2, 460, { camShift: 0.05, ve: 1.01 }, "Petit gain en haut sans perdre en bas.", 'n');
  P('head', 'head-2', 'Culasse portée et usinée', 4, 2600, { ve: 1.05 }, "Conduits retravaillés et soupapes plus grosses : gros gain d'air.");
  P('cooling', 'cool-0', 'Thermostat bas + ventilateur', 2, 250, { egt: -10, knock: 0.2 }, "Moteur un peu plus frais pour presque rien.");
  P('fuel', 'fuel-1', 'Essence 100 + additif octane', 2, 120, { knock: 0.6 }, "Carburant moins sensible au cliquetis : un peu plus d'avance possible.", 'p');
  P('fuel', 'fuel-2', 'Flex-fuel E85', 4, 1600, { knock: 2.2, egt: -35, inj: 1.25 }, "L'éthanol calme le cliquetis et refroidit : gros gain. Demande plus de débit.", 'p');
  P('fuel', 'fuel-3', 'Additif cétane + nettoyant', 2, 90, { egt: -12 }, "Combustion plus propre et EGT un peu plus basse.", 'd');
  P('spark', 'spk-1', 'Bougies plus froides', 2, 90, { knock: 0.4 }, "Moins de points chauds : un peu moins de cliquetis.", 'p');
  P('spark', 'spk-2', 'Bobines renforcées + bougies iridium', 3, 420, { knock: 0.7 }, "Étincelle plus stable à forte pression.", 'p');
  P('clutch', 'cl-0', 'Disque organique renforcé', 2, 380, { clutch: 1.15 }, "Un peu plus de couple encaissé, confort conservé.");
  P('flywheel', 'fw-0', 'Volant semi-allégé', 2, 450, { fly: 0.85 }, "Moteur un peu plus vif sans devenir nerveux.");
  P('flywheel', 'fw-2', 'Volant très léger', 4, 900, { fly: 0.55 }, "Montée en régime très rapide. Moins de confort.");
  P('gearbox', 'gb-0', 'Huile de boîte course + différentiel', 2, 350, { gear: 1.2 }, "Un peu plus de couple encaissé pour presque rien.");

  /* ------------------------------------------------------------ pieces du commerce (marques reelles, effets simules)
     Q(slot, id, nom, stage, prix, effets, description, filtre moteur, [marques ou familles moteur compatibles]) */
  const Q = (slot, id, name, tier, price, fx, desc, only, cars) => PARTS.push({ slot, id, name, tier, price, fx, desc: desc + ' (effet simulé)', only: only || '', rec: [], cars: cars || null });
  const VAG = ['Volkswagen', 'Audi'], GERM = ['Volkswagen', 'Audi', 'BMW', 'Mercedes', 'Porsche'], JDM = ['Toyota', 'Nissan', 'Honda', 'Mazda'], FR = ['Peugeot', 'Renault'];

  /* admission */
  Q('intake', 'int-kn', 'Filtre K&N haut débit', 2, 120, { ve: 1.01 }, "Filtre lavable, un peu moins restrictif que l'origine.");
  Q('intake', 'int-bmc', 'Filtre BMC Carbon Racing', 3, 260, { ve: 1.018, iat: -1 }, "Filtre sport avec boîtier carbone, flux d'air élevé.");
  Q('intake', 'int-evt', 'Eventuri Carbon Intake', 4, 1250, { ve: 1.04, iat: -5 }, "Admission carbone à grand volume, très efficace en air froid.", '', ['BMW', 'Audi', 'Volkswagen', 'Mercedes']);
  Q('intake', 'int-apr', 'APR Carbon Fiber Intake', 4, 1100, { ve: 1.038, iat: -5 }, "Admission fermée en carbone pour moteurs VAG.", '', VAG);
  Q('intake', 'int-ie', 'Integrated Engineering Cold Air Intake', 3, 480, { ve: 1.025, iat: -4 }, "Admission à air froid pour les 4 et 5 cylindres turbo VAG.", '', ['ea888', 'ea855', 'ea839']);
  Q('intake', 'int-spoon', 'Admission Spoon / Mugen Power', 3, 520, { ve: 1.03, iat: -3 }, "Admission d'inspiration japonaise pour moteurs Honda.", '', ['Honda']);
  Q('intake', 'int-hks', 'HKS Super Power Flow', 3, 430, { ve: 1.025, iat: -2 }, "Filtre cône HKS avec tuyau lisse.", '', ['Toyota', 'Nissan', 'Mazda']);
  Q('intake', 'int-mt', 'Mountune Cold Air Intake', 3, 450, { ve: 1.03, iat: -4 }, "Admission Mountune pour les EcoBoost et diesels Ford.", '', ['Ford']);
  Q('intake', 'int-arma', 'ARMA Speed Carbon Intake', 4, 1300, { ve: 1.04, iat: -5 }, "Admission carbone pour moteurs AMG.", '', ['Mercedes']);
  Q('intake', 'int-pip', 'Pipercross Kit Admission', 2, 220, { ve: 1.015 }, "Filtre panneau et conduit pour compactes françaises.", '', FR);
  Q('intake', 'int-fab', 'Fabspeed Cold Air Intake', 3, 600, { ve: 1.03, iat: -3 }, "Admission performance pour Porsche.", '', ['Porsche']);
  Q('intake', 'int-ams', 'AMS Performance Intake', 4, 900, { ve: 1.035, iat: -4 }, "Admission grand débit pour V6 et V8 Nissan.", '', ['vq35', 'vr38']);
  Q('intake', 'int-gf', 'Green Filter + tuyau lisse (diesel)', 2, 160, { ve: 1.012 }, "Filtre à air diesel moins restrictif.", 'd');
  Q('intake', 'int-fg', 'Forge Motorsport Induction Kit', 3, 380, { ve: 1.022, iat: -3 }, "Kit d'admission alu et silicone sur mesure.", '', ['Volkswagen', 'Audi', 'Ford', 'Renault', 'Peugeot']);

  /* durites et charge pipe (turbo) */
  Q('pipes', 'pipe-samco', 'Durites silicone Samco', 2, 220, { tau: -0.005, iat: -1 }, "Durites renforcées : moins de pertes de pression d'air.", 't');
  Q('pipes', 'pipe-forge', 'Charge pipe Forge Motorsport', 3, 380, { tau: -0.01, ve: 1.005, iat: -1 }, "Tuyau d'air de suralimentation alu : réponse du turbo plus vive.", 't');
  Q('pipes', 'pipe-vrsf', 'Charge pipe alu VRSF', 4, 650, { tau: -0.015, ve: 1.008, iat: -2 }, "Charge pipe haute pression, ne se déforme pas.", 't', ['BMW', 'b58']);
  Q('pipes', 'pipe-ie', 'Charge pipe Integrated Engineering', 3, 340, { tau: -0.012, iat: -1 }, "Tube alu à la place de la pièce plastique d'origine.", 't', ['ea888', 'ea855', 'ea839']);
  Q('pipes', 'pipe-bov', 'Dump valve Turbosmart / Forge', 3, 190, { tau: -0.008 }, "Soupape de décharge réglable : évite le choc de pompage.", 't');

  /* intercooler */
  Q('intercooler', 'ic-pa', 'Intercooler Pro Alloy', 2, 650, { iat: -16 }, "Échangeur alu plus large que l'origine.", 't');
  Q('intercooler', 'ic-forge', 'Intercooler Forge Motorsport', 3, 1100, { iat: -24 }, "Grosse surface d'échange, bonne tenue à chaud.", 't');
  Q('intercooler', 'ic-wag', 'Intercooler Wagner Tuning EVO', 4, 1600, { iat: -32 }, "Référence des échangeurs de remplacement.", 't', ['Volkswagen', 'Audi', 'Mercedes', 'BMW', 'Ford', 'Renault']);
  Q('intercooler', 'ic-mishi', 'Intercooler Mishimoto', 3, 950, { iat: -24 }, "Échangeur face avant pour turbo.", 't', ['Ford', 'Toyota', 'Nissan', 'Honda']);
  Q('intercooler', 'ic-hks', 'Intercooler HKS R-Type', 4, 1800, { iat: -34 }, "Intercooler grand format de compétition.", 't', JDM);
  Q('intercooler', 'ic-csf', 'Intercooler CSF Race', 5, 2900, { iat: -42 }, "Échangeur de course, volume interne très important.", 't');
  Q('intercooler', 'ic-air', 'Échangeur air/eau Wagner', 5, 3400, { iat: -46 }, "Circuit d'eau dédié : température d'air constante.", 't', GERM);

  /* turbos */
  Q('turbo', 'tb-ihi', 'Turbo hybride IHI', 3, 1900, { gain: 1.15, rS: 100, tau: 0.03, pr: 1.2 }, "Turbo d'origine avec roue plus grosse.", 't');
  Q('turbo', 'tb-is38', 'Turbo Pure Turbos IS38 hybride', 4, 3300, { gain: 1.45, rS: 300, tau: 0.12, pr: 1.5 }, "Gros turbo pour 4 cylindres VAG, couple en haut des tours.", 't', ['ea888', 'ea855']);
  Q('turbo', 'tb-efr', 'Turbo BorgWarner EFR 6758', 4, 4300, { gain: 1.45, rS: 380, tau: 0.14, pr: 1.55 }, "Roulement à billes : réponse vive pour sa taille.", 't');
  Q('turbo', 'tb-gtx28', 'Turbo Garrett GTX2867R Gen II', 4, 4600, { gain: 1.5, rS: 420, tau: 0.15, pr: 1.6 }, "Turbo de compétition à roue en alu usiné.", 't');
  Q('turbo', 'tb-gtx30', 'Turbo Garrett GTX3076R Gen II', 5, 6200, { gain: 1.85, rS: 700, tau: 0.32, pr: 2.0 }, "Gros débit pour plus de 500 ch, long à venir.", 't');
  Q('turbo', 'tb-pte', 'Turbo Precision 6870 CEA', 5, 7400, { gain: 2.0, rS: 800, tau: 0.38, pr: 2.15 }, "Gros turbo de drag, pour builds extrêmes.", 't');
  Q('turbo', 'tb-pure', 'Turbos Pure Stage 2 (6 cylindres BMW)', 4, 4900, { gain: 1.42, rS: 340, tau: 0.13, pr: 1.5 }, "Turbos hybrides pour moteurs BMW 6 cylindres.", 't', ['s55', 'b58', 's58']);
  Q('turbo', 'tb-dsl1', 'Turbo diesel hybride (Garrett GTB)', 3, 1700, { gain: 1.18, rS: 120, tau: 0.04, pr: 1.25 }, "Turbine VNT retaillée : plus de débit sans lag.", 'd');
  Q('turbo', 'tb-dsl2', 'Turbo diesel Garrett GTB2056VK', 4, 3600, { gain: 1.38, rS: 330, tau: 0.14, pr: 1.5 }, "Grosse géométrie variable pour gros diesels.", 'd');
  Q('turbo', 'tb-wg', 'Wastegate externe + ressort réglé', 3, 750, { gain: 1.08, tau: 0.01, pr: 1.12 }, "Contrôle plus fin de la pression de suralimentation.", 't');
  Q('turbo', 'kit-rotrex', 'Compresseur Rotrex C30-94', 4, 5600, { kit: 1.4 }, "Compresseur centrifuge : pas de lag, pression douce.", 'n');
  Q('turbo', 'kit-eaton', 'Compresseur Eaton TVS', 4, 6200, { kit: 1.45 }, "Compresseur à lobes : couple dès les bas régimes.", 'n');
  Q('turbo', 'kit-gt28', 'Kit turbo Garrett GT2860RS', 5, 9200, { kit: 2.0 }, "Kit turbo complet de compétition.", 'n');
  Q('turbo', 'kit-fm', 'Kit turbo Flyin\' Miata', 5, 6800, { kit: 1.7 }, "Le kit turbo de référence pour MX-5.", 'n', ['mx5']);
  Q('turbo', 'kit-honda', 'Kit turbo Rev9 / Hondata', 5, 8500, { kit: 1.9 }, "Kit turbo pour moteurs VTEC.", 'n', ['Honda']);
  Q('turbo', 'kit-gt86', 'Compresseur HKS GT pour GT86', 5, 7400, { kit: 1.6 }, "Compresseur HKS pour le 4 cylindres à plat.", 'n', ['fa20']);
  Q('turbo', 'kit-vq', 'Kit bi-turbo VQ35 (AMS / STILLEN)', 5, 11000, { kit: 2.2 }, "Twin turbo pour V6 Nissan.", 'n', ['vq35']);
  Q('turbo', 'kit-m96', 'Compresseur Fabspeed pour Porsche 3,6', 5, 8900, { kit: 1.6 }, "Compresseur pour flat-six atmo.", 'n', ['m96']);

  /* collecteurs, downpipes, cats */
  Q('manifold', 'dp-milltek', 'Downpipe Milltek (200 cellules)', 3, 1050, { back: 0.92, ve: 1.012 }, "Downpipe inox avec catalyseur sport.", 't');
  Q('manifold', 'dp-armytrix', 'Downpipe Armytrix', 4, 1200, { back: 0.9, ve: 1.015 }, "Downpipe titane/inox, grand diamètre.", 't');
  Q('manifold', 'dp-vrsf', 'Downpipe VRSF décatalysé', 4, 800, { back: 0.86, ve: 1.02, noCat: 1 }, "Sans catalyseur : usage circuit, non homologué.", 't', ['BMW', 'b58', 'Mercedes']);
  Q('manifold', 'dp-cobb', 'Downpipe Cobb', 3, 900, { back: 0.92, ve: 1.012 }, "Downpipe grand diamètre pour EcoBoost.", 't', ['Ford', 'Porsche']);
  Q('manifold', 'hdr-tomei', 'Collecteur Tomei Expreme', 4, 2300, { ve: 1.04, back: 0.92 }, "Collecteur inox 4-2-1.", '', JDM);
  Q('manifold', 'hdr-skunk', 'Collecteur Skunk2 Alpha', 3, 750, { ve: 1.03, back: 0.94 }, "Collecteur tubulaire pour moteurs K et F.", '', ['Honda']);
  Q('manifold', 'hdr-fm', 'Collecteur tubulaire MX-5', 3, 650, { ve: 1.03, back: 0.94 }, "Collecteur inox pour le 2.0 SkyActiv.", '', ['mx5']);
  Q('manifold', 'hdr-fab', 'Collecteur Fabspeed Race', 4, 3200, { ve: 1.045, back: 0.9 }, "Collecteur de course pour flat-six.", '', ['Porsche']);
  Q('manifold', 'hdr-bmw', 'Collecteur d\'échappement Dinan', 4, 2100, { ve: 1.035, back: 0.92 }, "Collecteur grand diamètre pour 6 cylindres BMW atmo.", 'n', ['BMW']);
  Q('cat', 'cat-hjs', 'Catalyseur sport HJS 200 cellules', 3, 520, { back: 0.94 }, "Catalyseur haut flux homologué.");
  Q('cat', 'cat-remus', 'Catalyseur sport Remus', 3, 700, { back: 0.93 }, "Catalyseur sport en inox.", '', GERM.concat(FR));

  /* echappements */
  Q('exhaust', 'ex-akra', 'Akrapovič Slip-On Line', 4, 2900, { back: 0.9 }, "Silencieux titane, son et gain de poids.", '', ['BMW', 'Porsche', 'Audi', 'Mercedes', 'Honda', 'Toyota', 'Nissan', 'Volkswagen']);
  Q('exhaust', 'ex-milltek', 'Milltek Sport cat-back', 3, 1500, { back: 0.93 }, "Ligne inox après catalyseur.", '', ['Volkswagen', 'Audi', 'BMW', 'Ford', 'Peugeot', 'Renault', 'Honda', 'Mazda', 'Toyota', 'Nissan']);
  Q('exhaust', 'ex-remus', 'Remus Sport Exhaust', 3, 1700, { back: 0.93 }, "Ligne sport homologuée.", '', ['BMW', 'Audi', 'Porsche', 'Volkswagen', 'Mercedes', 'Peugeot', 'Renault', 'Ford']);
  Q('exhaust', 'ex-borla', 'Borla S-Type', 3, 1300, { back: 0.93 }, "Ligne inox au son plus grave.", '', ['Ford', 'Nissan', 'Toyota', 'Mercedes']);
  Q('exhaust', 'ex-cap', 'Capristo Valved Exhaust', 5, 4800, { back: 0.87 }, "Ligne à valves de course.", '', ['Porsche', 'Audi', 'Mercedes']);
  Q('exhaust', 'ex-ss', 'Supersprint', 3, 1300, { back: 0.93 }, "Ligne inox italienne.", '', ['Renault', 'Peugeot', 'Honda', 'Volkswagen', 'BMW', 'Audi', 'Toyota']);
  Q('exhaust', 'ex-scorp', 'Scorpion Exhausts', 3, 1200, { back: 0.94 }, "Ligne inox, plusieurs diamètres.", '', ['Volkswagen', 'Ford', 'Renault', 'Peugeot', 'Mazda']);
  Q('exhaust', 'ex-hks', 'HKS Legamax / Hi-Power', 3, 1250, { back: 0.93 }, "Silencieux japonais classique.", '', JDM);
  Q('exhaust', 'ex-arm', 'Armytrix Valvetronic', 4, 2600, { back: 0.9 }, "Ligne à valves pilotées.", '', ['BMW', 'Audi', 'Mercedes', 'Porsche', 'Toyota', 'Volkswagen']);
  Q('exhaust', 'ex-dsl', 'Ligne inox 3 pouces diesel (Remus)', 3, 900, { back: 0.94 }, "Ligne grand diamètre sans silencieux principal restrictif.", 'd');
  Q('exhaust', 'ex-eis', 'Eisenmann Race', 4, 2200, { back: 0.9 }, "Ligne de course allemande.", '', ['BMW', 'Audi', 'Mercedes']);

  /* injecteurs et pompes */
  Q('inj', 'inj-ev14', 'Injecteurs Bosch EV14 550 cc', 3, 650, { inj: 1.3 }, "Injecteurs essence haut débit.", 'p');
  Q('inj', 'inj-deka', 'Injecteurs Siemens Deka 750 cc', 4, 1100, { inj: 1.5 }, "Injecteurs essence pour fortes puissances.", 'p');
  Q('inj', 'inj-id', 'Injector Dynamics ID1050X', 5, 1700, { inj: 1.8 }, "Injecteurs de compétition très précis.", 'p');
  Q('inj', 'inj-cri', 'Injecteurs diesel Bosch CRI renforcés', 3, 1300, { inj: 1.25 }, "Injecteurs rail commun à débit supérieur.", 'd');
  Q('inj', 'inj-dsl2', 'Injecteurs diesel Stage 2 (+45 %)', 4, 2200, { inj: 1.45 }, "Gros débit pour diesels préparés.", 'd');
  Q('pump', 'pump-wal', 'Pompe Walbro 255 / DeatschWerks DW300', 2, 280, { pump: 1.15 }, "Pompe basse pression plus costaude.", 'p');
  Q('pump', 'pump-bosch', 'Pompe Bosch 044 compétition', 4, 650, { pump: 1.5 }, "La pompe externe de référence.", 'p');
  Q('pump', 'pump-lpfp', 'Pompe HP renforcée (Cobb / APR)', 3, 900, { pump: 1.3 }, "Alimente l'injection directe à forte charge.", 'p', ['Ford', 'Volkswagen', 'Audi', 'BMW']);
  Q('pump', 'pump-cp4', 'Pompe haute pression diesel Stage 2', 4, 1900, { pump: 1.4 }, "Pompe rail renforcée pour gros couples.", 'd');
  Q('pump', 'pump-aem', 'Pompe AEM 400 LPH (E85)', 5, 520, { pump: 1.7 }, "Pour les gros débits d'éthanol.", 'p');

  /* bas moteur, cames, culasse */
  Q('internals', 'int-arp', 'Goujons de culasse ARP 2000', 3, 480, { pcp: 12, knock: 0.3 }, "Évite le soulèvement de culasse sous forte pression.");
  Q('internals', 'int-man', 'Bielles Manley H-Beam', 4, 1500, { pcp: 18, knock: 0.5 }, "Bielles forgées, le premier maillon faible.");
  Q('internals', 'int-wis', 'Pistons Wiseco forgés', 4, 1900, { pcp: 25, knock: 1.0 }, "Pistons forgés à bonne résistance.");
  Q('internals', 'int-cp', 'Pistons CP-Carrillo + bielles', 5, 4400, { pcp: 42, knock: 1.8, cr: -0.5 }, "Bas moteur de course complet.");
  Q('internals', 'int-pau', 'Bielles Pauter + pistons JE', 5, 5600, { pcp: 48, knock: 2.0, cr: -1.0 }, "Kit forgé haut de gamme.");
  Q('internals', 'int-wss', 'Bas moteur diesel renforcé (Wössner)', 4, 2600, { pcp: 32 }, "Pistons et bielles pour fortes pressions de cylindre.", 'd');
  Q('internals', 'int-s55', 'Kit forgé spécifique S55', 5, 5200, { pcp: 46, knock: 2.0, cr: -1.0 }, "Forgés dimensionnés pour le 6 cylindres M.", '', ['s55']);
  Q('internals', 'int-ea', 'Kit forgé spécifique EA888 / EA855', 5, 3900, { pcp: 44, knock: 1.9, cr: -1.0 }, "Pour les 4 et 5 cylindres VAG.", '', ['ea888', 'ea855']);
  Q('internals', 'int-k20', 'Pistons + bielles Skunk2 / CP (K20)', 5, 3600, { pcp: 40, knock: 1.6, cr: -0.5 }, "Kit forgé pour moteur Honda K20.", '', ['k20']);
  Q('internals', 'int-fa', 'Pistons Manley FA20', 5, 3400, { pcp: 38, knock: 1.5, cr: -0.5 }, "Bas moteur renforcé pour le flat-four.", '', ['fa20']);
  Q('cams', 'cam-kel', 'Arbres à cames Kelford', 4, 1900, { camShift: 0.15, ve: 1.03 }, "Profil sport route/piste.", 'n');
  Q('cams', 'cam-cat', 'Cat Cams Stage 2', 4, 2100, { camShift: 0.16, ve: 1.032 }, "Arbres à cames pour atmo préparé.", 'n');
  Q('cams', 'cam-sk2', 'Arbres à cames Skunk2 Pro Series', 4, 1600, { camShift: 0.14, ve: 1.035 }, "Arbres à cames pour VTEC.", 'n', ['Honda']);
  Q('cams', 'cam-sch', 'Arbres à cames Schrick', 4, 2400, { camShift: 0.16, ve: 1.033 }, "Arbres à cames pour moteurs Porsche et Mazda.", 'n', ['Porsche', 'Mazda']);
  Q('head', 'head-sup', 'Soupapes Supertech + ressorts', 4, 1300, { ve: 1.025 }, "Soupapes et ressorts renforcés.");
  Q('head', 'head-fer', 'Soupapes Ferrea surdimensionnées', 4, 1500, { ve: 1.03 }, "Soupapes plus grosses : plus de flux.");
  Q('head', 'head-pro', 'Culasse portée Kinetic / PRO', 5, 3400, { ve: 1.06 }, "Culasse complète retravaillée.");

  /* refroidissement, huile */
  Q('cooling', 'cool-mishi', 'Radiateur alu Mishimoto', 3, 480, { egt: -18, knock: 0.4 }, "Radiateur alu 2 rangs.");
  Q('cooling', 'cool-csf', 'Radiateur CSF', 4, 1100, { egt: -30, knock: 0.6 }, "Radiateur de compétition.");
  Q('cooling', 'cool-setrab', 'Refroidisseur d\'huile Setrab', 4, 650, { egt: -22, knock: 0.5 }, "Garde l'huile à bonne température sur circuit.");
  Q('cooling', 'cool-samco', 'Durites Samco + thermostat bas', 2, 300, { egt: -8, knock: 0.2 }, "Moteur un peu plus frais.");
  Q('oil', 'oil-motul', 'Huile Motul 300V', 2, 90, { knock: 0.2, egt: -6 }, "Huile 100 % synthèse compétition.");
  Q('oil', 'oil-lm', 'Huile Liqui Moly Racing', 2, 70, { knock: 0.15, egt: -5 }, "Huile sport haute résistance au cisaillement.");
  Q('oil', 'oil-rav', 'Huile Ravenol RSF', 3, 120, { knock: 0.3, egt: -8 }, "Huile estérique haute performance.");

  /* transmission */
  Q('clutch', 'cl-luk', 'Kit embrayage LuK renforcé', 2, 480, { clutch: 1.25 }, "Embrayage de remplacement renforcé.");
  Q('clutch', 'cl-sachs', 'Embrayage Sachs Performance', 3, 650, { clutch: 1.5 }, "Embrayage sport, pédale un peu plus ferme.");
  Q('clutch', 'cl-act', 'Embrayage ACT Heavy Duty', 3, 600, { clutch: 1.45 }, "Embrayage costaud pour moteurs japonais.", '', JDM);
  Q('clutch', 'cl-ex2', 'Embrayage Exedy Stage 2', 4, 1200, { clutch: 1.9 }, "Disque fritté partiel.", '', JDM.concat(['Ford', 'Volkswagen']));
  Q('clutch', 'cl-sb', 'Embrayage South Bend Stage 3', 4, 1100, { clutch: 2.0 }, "Embrayage américain très résistant.");
  Q('clutch', 'cl-ex3', 'Embrayage Exedy Stage 3 / fritté', 5, 1700, { clutch: 2.4 }, "Disque fritté, pour gros couples.");
  Q('clutch', 'cl-twin', 'Embrayage bidisque Tilton / OS Giken', 5, 3100, { clutch: 3.2 }, "Embrayage bidisque de course.");
  Q('clutch', 'cl-dsl', 'Embrayage diesel renforcé (Sachs / LuK)', 3, 750, { clutch: 1.6 }, "Embrayage diesel à gros couple.", 'd');
  Q('flywheel', 'fw-act', 'Volant ACT Streetlite', 3, 520, { fly: 0.75 }, "Volant allégé en acier.");
  Q('flywheel', 'fw-sachs', 'Volant monomasse Sachs', 3, 650, { fly: 0.8 }, "Remplace le bi-masse par un monomasse.");
  Q('flywheel', 'fw-fid', 'Volant Fidanza alu', 4, 700, { fly: 0.6 }, "Volant alu très léger.");
  Q('gearbox', 'gb-quaife', 'Autobloquant Quaife', 3, 1100, { gear: 1.3 }, "Différentiel à glissement limité.");
  Q('gearbox', 'gb-dct', 'Reprog boîte DSG/DCT + huile', 2, 400, { gear: 1.25 }, "Plus de couple accepté par la boîte robotisée.", '', ['Volkswagen', 'Audi', 'Mercedes', 'BMW', 'Porsche', 'Nissan']);
  Q('gearbox', 'gb-sam', 'Boîte séquentielle Samsonas', 5, 9500, { gear: 2.8, ratio: 1.1 }, "Boîte séquentielle de compétition.");
  Q('gearbox', 'gb-hew', 'Boîte Hewland / Xtrac', 5, 11000, { gear: 3.0, ratio: 1.12 }, "Le haut du panier en transmission.");

  /* carburant, allumage, ECU */
  Q('fuel', 'fuel-e30', 'Mélange E30 (essence + éthanol)', 3, 200, { knock: 1.4, egt: -18 }, "Mélange éthanol : plus d'avance possible.", 'p');
  Q('spark', 'spk-ngk', 'Bougies NGK Iridium IX', 2, 70, { knock: 0.3 }, "Bougies iridium au bon indice thermique.", 'p');
  Q('spark', 'spk-den', 'Bougies Denso Iridium TT', 2, 80, { knock: 0.3 }, "Électrode fine, étincelle plus stable.", 'p');
  Q('spark', 'spk-brisk', 'Bougies Brisk Racing', 3, 90, { knock: 0.5 }, "Bougies de course plus froides.", 'p');
  Q('spark', 'spk-coil', 'Bobines IGN renforcées', 3, 380, { knock: 0.4 }, "Étincelle plus stable à forte pression.", 'p');
  Q('ecu', 'ecu-cobb', 'Cobb Accessport V3', 3, 750, { knock: 0.5 }, "Outil de flashage et de suivi du cliquetis.", '', ['Ford', 'Porsche', 'Nissan', 'BMW', 'Mercedes']);
  Q('ecu', 'ecu-jb4', 'Burger Motorsports JB4', 3, 520, { knock: 0.5 }, "Boîtier additionnel pour moteurs BMW, Supra et Mercedes.", '', ['BMW', 'b58', 'Mercedes']);
  Q('ecu', 'ecu-bm3', 'Bootmod3', 3, 600, { knock: 0.6 }, "Plateforme de flashage BMW et Supra.", '', ['BMW', 'b58']);
  Q('ecu', 'ecu-uni', 'Unitronic Stage 2', 3, 850, { knock: 0.6 }, "Reprogrammation VAG par flashage.", '', VAG);
  Q('ecu', 'ecu-hond', 'Hondata FlashPro', 3, 650, { knock: 0.4 }, "Reprogrammation ECU Honda.", '', ['Honda']);
  Q('ecu', 'ecu-tek', 'EcuTek', 3, 620, { knock: 0.5 }, "Reprogrammation ECU pour moteurs japonais.", '', ['Toyota', 'Nissan', 'Mazda']);
  Q('ecu', 'ecu-halt', 'Haltech Elite / MegaSquirt', 5, 2600, { knock: 1.0 }, "ECU programmable de compétition.", 'p');
  Q('ecu', 'ecu-race', 'Racechip GTS', 2, 480, { pump: 1.05 }, "Boîtier additionnel simple à poser.", 't');
  Q('ecu', 'ecu-dsl', 'Boîtier additionnel diesel (Dte / Racechip)', 2, 450, { pump: 1.05, egt: 4 }, "Boîtier additionnel pour rail commun.", 'd');

  const SLOTS = [
    ['intake', 'Admission'], ['intercooler', 'Intercooler'], ['turbo', 'Turbo / kit turbo'], ['manifold', 'Collecteur'],
    ['cat', 'Catalyseur'], ['exhaust', 'Échappement'], ['inj', 'Injecteurs'], ['pump', 'Pompe carburant'],
    ['internals', 'Bas moteur'], ['cams', 'Arbres à cames'], ['head', 'Culasse'], ['bore', 'Cylindrée'],
    ['cooling', 'Refroidissement'], ['pipes', 'Durites / charge pipe'], ['throttle', 'Papillon'], ['fuel', 'Carburant'], ['spark', 'Allumage'], ['oil', 'Huile moteur'], ['ecu', 'ECU / flashage'], ['clutch', 'Embrayage'], ['flywheel', 'Volant'], ['gearbox', 'Boîte'],
  ];

  /* pièces conseillees par stage (cumulatif), selon le type de moteur */
  const PACKS = {
    forced: [[], ['int-kit', 'ic-1', 'ex-cb', 'cat-sport'], ['tb-1', 'inj-1', 'pump-1', 'ic-2', 'hdr', 'fw-1', 'head-1'],
      ['tb-2', 'inj-2', 'pump-2', 'cl-2', 'int-f1', 'ex-str', 'cool-2', 'gb-1'], ['tb-3', 'inj-3', 'pump-3', 'cl-3', 'int-f2', 'gb-1', 'ic-3']],
    na: [[], ['int-kit', 'ex-cb', 'cat-sport'], ['hdr', 'cam-1', 'head-1', 'cool-1', 'fw-1'],
      ['kit-1', 'inj-1', 'pump-1', 'ic-1', 'cl-2', 'int-f1', 'gb-1'], ['kit-3', 'inj-2', 'pump-2', 'ic-2', 'int-f2', 'cl-2', 'gb-1', 'cool-2']],
  };
  /* gain de puissance visé à chaque stage (fraction de la puissance d'origine) */
  const TARGETS = { forced: [0.15, 0.18, 0.28, 0.6, 0.85], na: [0.04, 0.09, 0.12, 0.45, 0.78] };

  const STAGES = [
    { n: 1, name: 'Stage 1', sub: 'Reprogrammation seule', pay: 900 },
    { n: 2, name: 'Stage 2', sub: 'Admission, échappement, refroidissement', pay: 1500 },
    { n: 3, name: 'Stage 3', sub: 'Turbo / culasse, injection, collecteur', pay: 2400 },
    { n: 4, name: 'Stage 4', sub: 'Gros turbo ou kit turbo, bas moteur, embrayage', pay: 3600 },
    { n: 5, name: 'Stage 5', sub: 'Build complet', pay: 5500 },
  ];

  /* explications a la demande */
  const GLOSS = {
    wish: ['Demande conducteur', "Pour chaque position de pédale et chaque régime, le couple que l'ECU essaie de fournir. C'est le point de départ de la chaîne : si cette carte est basse, rien d'autre ne compte."],
    tqlim: ['Limiteur de couple', "Plafond de couple qui protège la boîte et l'embrayage. A 100 % de pédale, c'est souvent lui qui décide du couple maximum. Monter la demande conducteur sans monter ce plafond ne change rien."],
    smoke: ['Limiteur de fumée', "Quantité maximale de carburant autorisée selon l'air disponible (pression de turbo et régime). Trop de carburant pour trop peu d'air donne de la fumée noire et des gaz d'échappement très chauds."],
    boost: ['Pression de suralimentation', "Pression d'air visée par le turbo, en bar absolu (1,00 = pression atmosphérique). Le turbo ne peut pas toujours la tenir : il a des limites de débit et de régime."],
    timing: ['Avance a l\'injection / allumage', "Moment ou le carburant brûlé, en degrés avant le point mort haut. Trop tard : moins de couple et plus de chaleur. Trop tot : pression de combustion élevée (diesel) ou cliquetis (essence)."],
    lambda: ['Richesse (lambda)', "1,00 = mélange parfait. Moins de 1 = riche (plus froid, protège le moteur). Plus de 1 = pauvre (plus chaud, dangereux à pleine charge)."],
    rev: ['Limiteur de régime', "Régime au delà duquel l'ECU coupe l'injection pour protéger le moteur."],
    fuelchain: ['Chaîne de carburant', "L'ECU calculé plusieurs quantités de carburant et applique la PLUS PETITE. La barre claire est la limite qui décide à ce régime."],
    egt: ['EGT', "Température des gaz d'échappement. Trop haute, elle abîme turbo, collecteur et soupapes."],
    smoke_v: ['Fumée', "Part de carburant qui ne brûlé pas faute d'air. Au dessus de 30 % la fumée noire devient visible et le moteur s'encrasse."],
    pcp: ['Pression cylindre', "Pression maximale dans la chambre de combustion. Chaque moteur a un plafond avant d'abîmer pistons et joint de culasse."],
    knock: ['Cliquetis', "Combustion anormale en essence, provoquée par trop d'avance, trop de pression ou de chaleur. L'ECU retire de l'avance pour se protéger, et le moteur perd de la puissance."],
    turbo_v: ['Surrégime turbo', "Le turbo tourne trop vite : il s'use puis casse. Il faut un turbo plus gros ou moins de pression."],
    clutch_v: ['Embrayage', "Quand le couple dépasse la capacité de l'embrayage, il patine. Les gains deviennent inutilisables et il brûlé."],
    limp: ['Mode dégradé', "L'ECU limite fortement la puissance pour protéger le moteur après une erreur grave."],
    stock: ['Courbe d\'origine', "La courbe pointillée montre la même voiture avec ses pièces et ses cartes d'origine, à la même position de pédale."],
    pedal: ['Pédale', "Position de pédale pendant l'essai. 100 % montre le maximum, 50 % et 80 % montrent comment la voiture se comporte en charge partielle."],
    stage: ['Stages', "Un stage est un lot de pièces plus un objectif : Stage 1 = reprogrammation seule, Stage 2 = admission, échappement et refroidissement, Stage 3 = turbo ou culasse, Stage 4 = gros turbo ou kit turbo, Stage 5 = build complet."],
    grade: ['Note de l\'essai', "La note sur 20 additionne la performance par rapport à l'objectif, la sécurité du moteur et l'agrément de conduite."],
  };

  return { ENGINES, CARS, PARTS, SLOTS, PACKS, TARGETS, STAGES, GLOSS };
});
