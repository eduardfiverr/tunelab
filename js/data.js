/* TuneLab - donnees : moteurs, voitures, pieces, stages, glossaire.
   Les chiffres moteur sont des ordres de grandeur issus des fiches techniques publiques (de memoire, non verifies un par un).
   Les cartographies ECU ne sont PAS celles des vraies voitures : elles sont generees par le modele physique de model.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TLData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* fuel: d = diesel, p = essence ; asp: t = turbo, n = atmospherique
     T0 = couple max (Nm) a tqRpm ; P = puissance max (kW) a pRpm ; red = regime max ; knee = debut de la chute de couple (turbo) */
  const E = (id, name, code, fuel, asp, cyl, displ, T0, tqRpm, P, pRpm, red, comp, knee) =>
    ({ id, name, code, fuel, asp, cyl, displ, T0, tqRpm, P, pRpm, red, comp, knee });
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
    E('m5p-280', '1.8 TCe 280', 'M5P turbo', 'p', 't', 4, 1.798, 390, 2500, 206, 6000, 6700, 9.5, 4500),
    E('b58-340', '3.0 6 cyl. turbo', 'B58 turbo', 'p', 't', 6, 2.998, 500, 2200, 250, 5800, 7000, 11.0, 4500),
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
  ];

  /* ------------------------------------------------------------ pieces
     slot, tier (stage a partir duquel elle est proposee), prix, effets, filtre moteur.
     only : 'd' diesel, 'p' essence, 'n' atmo, 't' turbo (le moteur courant). */
  const PARTS = [];
  const P = (slot, id, name, tier, price, fx, desc, only, rec) => PARTS.push({ slot, id, name, tier, price, fx, desc, only: only || '', rec: rec || [] });

  P('intake', 'int-sport', 'Filtre a air sport', 2, 90, { ve: 1.008, iat: -1 }, "Filtre moins restrictif. Gain minime mais gratuit en chaleur.");
  P('intake', 'int-kit', 'Kit admission directe', 2, 450, { ve: 1.022, iat: -3 }, "Boite a air + tuyau lisse. Plus d'air, un peu plus de bruit d'admission.");
  P('intake', 'int-itb', 'Papillons individuels (ITB)', 4, 3200, { ve: 1.05, iat: -4, camShift: 0.02 }, "Un papillon par cylindre : reponse tres vive et meilleur remplissage a haut regime.", 'n');

  P('intercooler', 'ic-1', 'Intercooler plus gros', 2, 700, { iat: -14 }, "Refroidit mieux l'air comprime : plus dense, moins de cliquetis, moins de chaleur.", 't');
  P('intercooler', 'ic-2', 'Intercooler face avant', 3, 1400, { iat: -26 }, "Grosse surface d'echange, perte de charge faible.", 't');
  P('intercooler', 'ic-3', 'Echangeur air/eau course', 5, 2800, { iat: -40 }, "Meilleur refroidissement possible, pour les puissances elevees.", 't');

  P('turbo', 'tb-1', 'Turbo hybride', 3, 2400, { gain: 1.18, rS: 150, tau: 0.05, pr: 1.25 }, "Meme carter, roue plus grosse : plus de debit sans trop de temps de reponse.", 't');
  P('turbo', 'tb-2', 'Turbo plus gros', 4, 4200, { gain: 1.4, rS: 350, tau: 0.15, pr: 1.55 }, "Beaucoup plus de debit, mais il se reveille plus haut en regime.", 't');
  P('turbo', 'tb-3', 'Gros turbo', 5, 6800, { gain: 1.8, rS: 650, tau: 0.3, pr: 2.0 }, "Pour les gros objectifs : puissant, tres long a se reveiller.", 't');
  P('turbo', 'kit-1', 'Kit turbo basse pression (0,5 bar)', 4, 5200, { kit: 1.5 }, "Transforme l'atmo en turbo. Pression douce : le moteur d'origine encaisse a peu pres.", 'n', ['inj-1', 'ic-1']);
  P('turbo', 'kit-2', 'Kit turbo moyenne pression (0,9 bar)', 5, 7800, { kit: 1.9 }, "Gros gain, mais il faut des pistons forges et plus de carburant.", 'n', ['int-f1', 'inj-2', 'pump-2', 'ic-2']);
  P('turbo', 'kit-3', 'Kit turbo haute pression (1,3 bar)', 5, 10500, { kit: 2.3 }, "Pour un moteur renforce. Le cliquetis et l'embrayage deviennent les limites.", 'n', ['int-f2', 'inj-3', 'pump-3', 'ic-3', 'cl-2']);

  P('manifold', 'hdr', 'Collecteur tubulaire / headers', 3, 1300, { ve: 1.03, back: 0.93 }, "Evacuation des gaz plus fluide : gain surtout a haut regime, bruit en plus.");
  P('cat', 'cat-sport', 'Catalyseur sport', 2, 450, { back: 0.96 }, "Moins de contre-pression, depollution conservee.");
  P('cat', 'cat-none', 'Catalyseur supprime (circuit)', 3, 180, { back: 0.88, noCat: 1 }, "Meilleur debit mais non homologue : usage circuit uniquement.");
  P('exhaust', 'ex-cb', 'Ligne cat-back inox', 2, 850, { back: 0.95 }, "Silencieux moins restrictif, sonorite plus marquee.");
  P('exhaust', 'ex-str', 'Ligne libre (straight-through)', 4, 1500, { back: 0.9 }, "Quasiment pas de contre-pression. Tres bruyant.");

  P('inj', 'inj-1', 'Injecteurs +20 %', 3, 900, { inj: 1.2 }, "Plus de debit de carburant possible avant que l'ECU plafonne.");
  P('inj', 'inj-2', 'Injecteurs +40 %', 4, 1800, { inj: 1.4 }, "Pour les gros gains de puissance.");
  P('inj', 'inj-3', 'Injecteurs +70 %', 5, 3400, { inj: 1.7 }, "Debit tres eleve, pour les builds extremes.");
  P('pump', 'pump-1', 'Pompe haute pression renforcee', 3, 800, { pump: 1.2 }, "Alimente les injecteurs : sans elle, le debit chute a haut regime.");
  P('pump', 'pump-2', 'Pompe HP + regulateur', 4, 1700, { pump: 1.45 }, "Debit nettement superieur, rail plus stable.");
  P('pump', 'pump-3', 'Pompe double / rail course', 5, 3000, { pump: 1.8 }, "Pour les builds extremes.");

  P('internals', 'int-f1', 'Pistons et bielles forges', 4, 3800, { pcp: 25, knock: 1.0 }, "Le bas moteur tient plus de pression cylindre et de cliquetis.");
  P('internals', 'int-f2', 'Forges + compression abaissee', 5, 5200, { pcp: 45, knock: 2.0, cr: -1.0 }, "Pistons forges a compression reduite : indispensable pour de fortes pressions de turbo en essence.");
  P('cams', 'cam-1', 'Arbres a cames sport', 3, 1800, { camShift: 0.1, ve: 1.025 }, "Ouvrent les soupapes plus longtemps : gain en haut, perte en bas.", 'n');
  P('cams', 'cam-2', 'Arbres a cames course', 4, 3200, { camShift: 0.18, ve: 1.03 }, "Profil tres agressif. Ralenti nerveux, gain important a haut regime.", 'n');
  P('head', 'head-1', 'Culasse polie / portee', 3, 1500, { ve: 1.03 }, "Conduits mieux ecoules : plus d'air a tous les regimes.");
  P('bore', 'bore-1', 'Alesage / course +8 % (cylindree)', 4, 3600, { disp: 1.08 }, "Plus de cylindree : plus d'air et plus de couple partout. Demande des internes forges.", '', ['int-f1']);
  P('bore', 'bore-2', 'Stroker +15 % (cylindree)', 5, 5200, { disp: 1.15 }, "Grosse augmentation de cylindree. Moteur renforce obligatoire.", '', ['int-f2']);
  P('cooling', 'cool-1', 'Radiateur et circuit d\'huile renforces', 2, 600, { knock: 0.4, egt: -20 }, "Moteur plus frais : moins de cliquetis, EGT un peu plus basse.");
  P('cooling', 'cool-2', 'Radiateur alu + refroidisseur d\'huile', 4, 1400, { knock: 0.8, egt: -40 }, "Meilleur refroidissement en usage intensif.");

  P('clutch', 'cl-1', 'Embrayage renforce', 2, 700, { clutch: 1.4 }, "Supporte plus de couple avant de patiner.");
  P('clutch', 'cl-2', 'Embrayage fritte', 4, 1400, { clutch: 2.0 }, "Tient bien le couple, plus raide a la pedale.");
  P('clutch', 'cl-3', 'Embrayage bidisque', 5, 2600, { clutch: 3.0 }, "Pour les gros couples.");
  P('flywheel', 'fw-1', 'Volant moteur allege', 3, 650, { fly: 0.7 }, "Moteur plus vif. Le banc monte plus vite en regime : le turbo a moins de temps pour reagir.");
  P('gearbox', 'gb-1', 'Boite renforcee', 3, 3500, { gear: 1.5 }, "Pignons renforces : supporte plus de couple.");
  P('gearbox', 'gb-2', 'Boite sequentielle', 5, 7000, { gear: 2.6, ratio: 1.12 }, "Pour tres gros couples, rapports plus courts.");

  const SLOTS = [
    ['intake', 'Admission'], ['intercooler', 'Intercooler'], ['turbo', 'Turbo / kit turbo'], ['manifold', 'Collecteur'],
    ['cat', 'Catalyseur'], ['exhaust', 'Echappement'], ['inj', 'Injecteurs'], ['pump', 'Pompe carburant'],
    ['internals', 'Bas moteur'], ['cams', 'Arbres a cames'], ['head', 'Culasse'], ['bore', 'Cylindree'],
    ['cooling', 'Refroidissement'], ['clutch', 'Embrayage'], ['flywheel', 'Volant'], ['gearbox', 'Boite'],
  ];

  /* pieces conseillees par stage (cumulatif), selon le type de moteur */
  const PACKS = {
    forced: [[], ['int-kit', 'ic-1', 'ex-cb', 'cat-sport', 'cool-1', 'cl-1'], ['tb-1', 'inj-1', 'pump-1', 'ic-2', 'hdr', 'fw-1', 'head-1'],
      ['tb-2', 'inj-2', 'pump-2', 'cl-2', 'int-f1', 'ex-str', 'cool-2', 'gb-1'], ['tb-3', 'inj-3', 'pump-3', 'cl-3', 'int-f2', 'gb-1', 'ic-3']],
    na: [[], ['int-kit', 'ex-cb', 'cat-sport'], ['hdr', 'cam-1', 'head-1', 'cool-1', 'fw-1'],
      ['kit-1', 'inj-1', 'pump-1', 'ic-1', 'cl-2', 'int-f1', 'gb-1'], ['kit-3', 'inj-2', 'pump-2', 'ic-2', 'int-f2', 'cl-2', 'gb-1', 'cool-2']],
  };
  /* gain de puissance vise a chaque stage (fraction de la puissance d'origine) */
  const TARGETS = { forced: [0.15, 0.25, 0.4, 0.6, 0.85], na: [0.04, 0.09, 0.17, 0.45, 0.85] };

  const STAGES = [
    { n: 1, name: 'Stage 1', sub: 'Reprogrammation seule', pay: 900 },
    { n: 2, name: 'Stage 2', sub: 'Admission, echappement, refroidissement', pay: 1500 },
    { n: 3, name: 'Stage 3', sub: 'Turbo / culasse, injection, collecteur', pay: 2400 },
    { n: 4, name: 'Stage 4', sub: 'Gros turbo ou kit turbo, bas moteur, embrayage', pay: 3600 },
    { n: 5, name: 'Stage 5', sub: 'Build complet', pay: 5500 },
  ];

  /* explications a la demande */
  const GLOSS = {
    wish: ['Demande conducteur', "Pour chaque position de pedale et chaque regime, le couple que l'ECU essaie de fournir. C'est le point de depart de la chaine : si cette carte est basse, rien d'autre ne compte."],
    tqlim: ['Limiteur de couple', "Plafond de couple qui protege la boite et l'embrayage. A 100 % de pedale, c'est souvent lui qui decide du couple maximum. Monter la demande conducteur sans monter ce plafond ne change rien."],
    smoke: ['Limiteur de fumee', "Quantite maximale de carburant autorisee selon l'air disponible (pression de turbo et regime). Trop de carburant pour trop peu d'air donne de la fumee noire et des gaz d'echappement tres chauds."],
    boost: ['Pression de suralimentation', "Pression d'air visee par le turbo, en bar absolu (1,00 = pression atmospherique). Le turbo ne peut pas toujours la tenir : il a des limites de debit et de regime."],
    timing: ['Avance a l\'injection / allumage', "Moment ou le carburant brule, en degres avant le point mort haut. Trop tard : moins de couple et plus de chaleur. Trop tot : pression de combustion elevee (diesel) ou cliquetis (essence)."],
    lambda: ['Richesse (lambda)', "1,00 = melange parfait. Moins de 1 = riche (plus froid, protege le moteur). Plus de 1 = pauvre (plus chaud, dangereux a pleine charge)."],
    rev: ['Limiteur de regime', "Regime au dela duquel l'ECU coupe l'injection pour proteger le moteur."],
    fuelchain: ['Chaine de carburant', "L'ECU calcule plusieurs quantites de carburant et applique la PLUS PETITE. La barre claire est la limite qui decide a ce regime."],
    egt: ['EGT', "Temperature des gaz d'echappement. Trop haute, elle abime turbo, collecteur et soupapes."],
    smoke_v: ['Fumee', "Part de carburant qui ne brule pas faute d'air. Au dessus de 30 % la fumee noire devient visible et le moteur s'encrasse."],
    pcp: ['Pression cylindre', "Pression maximale dans la chambre de combustion. Chaque moteur a un plafond avant d'abimer pistons et joint de culasse."],
    knock: ['Cliquetis', "Combustion anormale en essence, provoquee par trop d'avance, trop de pression ou de chaleur. L'ECU retire de l'avance pour se proteger, et le moteur perd de la puissance."],
    turbo_v: ['Surregime turbo', "Le turbo tourne trop vite : il s'use puis casse. Il faut un turbo plus gros ou moins de pression."],
    clutch_v: ['Embrayage', "Quand le couple depasse la capacite de l'embrayage, il patine. Les gains deviennent inutilisables et il brule."],
    limp: ['Mode degrade', "L'ECU limite fortement la puissance pour proteger le moteur apres une erreur grave."],
    stock: ['Courbe d\'origine', "La courbe pointillee montre la meme voiture avec ses pieces et ses cartes d'origine, a la meme position de pedale."],
    pedal: ['Pedale', "Position de pedale pendant l'essai. 100 % montre le maximum, 50 % et 80 % montrent comment la voiture se comporte en charge partielle."],
    stage: ['Stages', "Un stage est un lot de pieces plus un objectif : Stage 1 = reprogrammation seule, Stage 2 = admission, echappement et refroidissement, Stage 3 = turbo ou culasse, Stage 4 = gros turbo ou kit turbo, Stage 5 = build complet."],
    grade: ['Note de l\'essai', "La note sur 20 additionne la performance par rapport a l'objectif, la securite du moteur et l'agrement de conduite."],
  };

  return { ENGINES, CARS, PARTS, SLOTS, PACKS, TARGETS, STAGES, GLOSS };
});
