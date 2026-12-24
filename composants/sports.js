// ===== Les sports (Connexion Strava, § 4 bis) =====
//
// docs/module-strava-specification.md, § 4 bis. Une seule table : le type de séance (valeur de `seance_type`), son nom (celui de
// l'application Strava ; « Entraînement aux poids » s'appelle Renforcement), son groupe Strava, ses mesures et les codes Strava
// (`sport_type`) qui y mènent. Lue par la fenêtre d'une séance (preparation.js), l'import et la synchronisation (import-strava.js),
// l'association (association.js), Nutrition (besoin.js) et ce qui part à l'IA (donnees.js).
//   mrtSports.GROUPES, mrtSports.LISTE          groupes dans l'ordre de Strava ; un objet par type { type, nom, groupe, mesures, codes, abr }
//   mrtSports.type(t)                           le type de séance (objet), ou null
//   mrtSports.parCode(code)                     le type d'un code Strava (Ride, WeightTraining, PhysicalTherapy → renfo…), ou null (code inconnu : ignoré)
//   mrtSports.parIntitule(texte)                { def, code } d'un intitulé de l'export (anglais, français ou code), ou null
//   mrtSports.pratique(code, tapis)             pratique d'une activité : course, trail, tapis, marche, randonnee ou autre
//   mrtSports.groupe(t), memeGroupe(t1, t2)     groupe d'un type ; deux types du même groupe (association)
//   mrtSports.sansDistance(t), sansDenivele(t)  mesures du type : t = durée seule ; d = durée et distance ; D = durée, distance et D+
//   mrtSports.libelle(a, def)                   libellé d'une séance hors plan importée (nom générique remplacé par « Vélo · 12,7 km »)
//   mrtSports.ia(t)                             le type part à l'IA quand il vient de Strava (course à pied, marche, randonnée)
(function () {
  const GROUPES = ['Course à pied', 'Sports à pied', 'Sports sur roues', 'Renforcement', 'Sports de raquette', 'Sports nautiques', 'Sports d\'hiver', 'Sports d\'équipe', 'Autres sports'];
  // [type, nom, groupe (indice de GROUPES), mesures, codes Strava, abréviation (vue Mois sur téléphone)]
  // Abréviation longue : \u00ad marque où elle peut se couper (« Bad-minton »), rien ne se voit quand elle tient sur une ligne.
  // Codes vérifiés auprès de Strava le 24 déc. 2026 (§ 4 bis), sauf HybridRacing : code supposé, à relever sur une activité réelle.
  const T = [
    ['run', 'Course à pied', 0, 'D', ['Run', 'TrailRun', 'VirtualRun'], 'Course'],
    ['marche', 'Marche', 1, 'D', ['Walk']],
    ['randonnee', 'Randonnée', 1, 'D', ['Hike'], 'Rando.'],
    ['fauteuil', 'Course en fauteuil', 1, 'D', ['Wheelchair'], 'Fau\u00adteuil'],
    ['velo', 'Vélo', 2, 'D', ['Ride', 'VirtualRide']],
    ['vtt', 'Sortie VTT', 2, 'D', ['MountainBikeRide'], 'VTT'],
    ['gravel', 'Sortie gravel', 2, 'D', ['GravelRide'], 'Gravel'],
    ['velo_electrique', 'Vélo électrique', 2, 'D', ['EBikeRide'], 'Vélo élec.'],
    ['vtt_electrique', 'Sortie en VTT électrique', 2, 'D', ['EMountainBikeRide'], 'VTT élec.'],
    ['handbike', 'Handbike', 2, 'D', ['Handcycle'], 'Hand\u00adbike'],
    ['velomobile', 'Vélomobile', 2, 'D', ['Velomobile'], 'Vélo\u00admobile'],
    ['renfo', 'Renforcement', 3, 't', ['WeightTraining', 'PhysicalTherapy'], 'Renf.'],
    ['entrainement', 'Entraînement', 3, 't', ['Workout'], 'En\u00adtraîn.'],
    ['hybrid_racing', 'Hybrid Racing', 3, 't', ['HybridRacing'], 'Hybrid'],
    ['hiit', 'HIIT', 3, 't', ['HighIntensityIntervalTraining']],
    ['crossfit', 'Crossfit', 3, 't', ['Crossfit'], 'Cross\u00adfit'],
    ['tennis', 'Tennis', 4, 't', ['Tennis']],
    ['padel', 'Padel', 4, 't', ['Padel']],
    ['pickleball', 'Pickleball', 4, 't', ['Pickleball'], 'Pickle\u00adball'],
    ['racquetball', 'Racquetball', 4, 't', ['Racquetball'], 'Rac\u00adquet\u00adball'],
    ['squash', 'Squash', 4, 't', ['Squash']],
    ['badminton', 'Badminton', 4, 't', ['Badminton'], 'Bad\u00admin\u00adton'],
    ['tennis_de_table', 'Tennis de table', 4, 't', ['TableTennis'], 'T. de table'],
    ['natation', 'Natation', 5, 't', ['Swim'], 'Nat.'],
    ['surf', 'Surf', 5, 't', ['Surfing']],
    ['paddle', 'Stand up paddle', 5, 'd', ['StandUpPaddling'], 'Paddle'],
    ['windsurf', 'Windsurf', 5, 't', ['Windsurf'], 'Wind\u00adsurf'],
    ['kitesurf', 'Kitesurf', 5, 't', ['Kitesurf'], 'Kite\u00adsurf'],
    ['kayak', 'Kayak', 5, 'd', ['Kayaking']],
    ['aviron', 'Aviron', 5, 'd', ['Rowing', 'VirtualRow']],
    ['canoe', 'Canoë', 5, 'd', ['Canoeing']],
    ['voile', 'Voile', 5, 't', ['Sail']],
    ['patin', 'Patin à glace', 6, 't', ['IceSkate'], 'Patin'],
    ['ski_alpin', 'Ski alpin', 6, 't', ['AlpineSki']],
    ['ski_nordique', 'Ski nordique', 6, 'D', ['NordicSki'], 'Ski nord.'],
    ['ski_nordique_libre', 'Ski nordique libre', 6, 'D', ['SkateNordicSki'], 'Ski libre'],
    ['ski_nordique_classique', 'Ski nordique classique', 6, 'D', ['ClassicNordicSki'], 'Ski class.'],
    ['ski_randonnee', 'Ski de randonnée', 6, 'D', ['BackcountrySki'], 'Ski rando.'],
    ['snowboard', 'Snowboard', 6, 't', ['Snowboard'], 'Snow\u00adboard'],
    ['raquettes', 'Raquettes', 6, 'D', ['Snowshoe'], 'Ra\u00adquet\u00adtes'],
    ['football', 'Football', 7, 't', ['Soccer'], 'Foot'],
    ['basket', 'Basket-ball', 7, 't', ['Basketball'], 'Basket'],
    ['volley', 'Volley-ball', 7, 't', ['Volleyball'], 'Volley'],
    ['cricket', 'Cricket', 7, 't', ['Cricket']],
    ['roller', 'Roller', 8, 'd', ['InlineSkate']],
    ['ski_roulettes', 'Ski à roulettes', 8, 'd', ['RollerSki'], 'Ski roul.'],
    ['escalade', 'Escalade', 8, 't', ['RockClimbing'], 'Esca\u00adlade'],
    ['elliptique', 'Vélo elliptique', 8, 't', ['Elliptical'], 'Ellip\u00adtique'],
    ['escalier', 'Simulateur d\'escalier', 8, 't', ['StairStepper'], 'Esca\u00adlier'],
    ['yoga', 'Yoga', 8, 't', ['Yoga']],
    ['danse', 'Danse', 8, 't', ['Dance']],
    ['skateboard', 'Skateboard', 8, 't', ['Skateboard'], 'Skate'],
    ['golf', 'Golf', 8, 't', ['Golf']]
  ];
  const LISTE = T.map(([type, nom, g, mesures, codes, abr]) => ({ type, nom, groupe: GROUPES[g], mesures, codes, abr: abr || nom }));
  const PAR_TYPE = Object.fromEntries(LISTE.map(d => [d.type, d]));
  const PAR_CODE = {};
  LISTE.forEach(d => d.codes.forEach(c => { PAR_CODE[c] = d; }));
  // Nom du sport dans Strava, quand il diffère du nom du site : par type, et par code quand un type en a plusieurs (la
  // kinésithérapie est rangée en Renforcement, 21 déc. 2026).
  const NOM_STRAVA = { renfo: 'Entraînement aux poids' };
  const NOM_CODE = { WeightTraining: 'Entraînement aux poids', PhysicalTherapy: 'Séance de kinésithérapie' };

  // Clé de comparaison : minuscules, sans accent ni signe (« E-Bike Ride » → « ebikeride »).
  const cle = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  // Intitulés de l'export : le code (« Weight Training », « WeightTraining »), le nom du site ou celui de Strava, et les anciens
  // intitulés de l'import (course virtuelle, tapis).
  const INTITULES = {};
  LISTE.forEach(d => {
    d.codes.forEach(c => { INTITULES[cle(c)] = { def: d, code: c }; });
    INTITULES[cle(d.nom)] = INTITULES[cle(d.nom)] || { def: d, code: d.codes[0] };
    if (NOM_STRAVA[d.type]) INTITULES[cle(NOM_STRAVA[d.type])] = { def: d, code: d.codes[0] };
  });
  Object.entries(NOM_CODE).forEach(([c, n]) => { INTITULES[cle(n)] = { def: PAR_CODE[c], code: c }; });
  Object.assign(INTITULES, { course: { def: PAR_TYPE.run, code: 'Run' }, trail: { def: PAR_TYPE.run, code: 'TrailRun' }, courseapied: { def: PAR_TYPE.run, code: 'Run' },
    coursevirtuelle: { def: PAR_TYPE.run, code: 'VirtualRun' }, tapis: { def: PAR_TYPE.run, code: 'VirtualRun' } });

  const PRATIQUES = { Run: 'course', TrailRun: 'trail', VirtualRun: 'tapis', Walk: 'marche', Hike: 'randonnee' };
  const pratique = (code, tapis) => { const p = PRATIQUES[code] || 'autre'; return p === 'course' && tapis ? 'tapis' : p; };

  const type = t => PAR_TYPE[t] || null;
  const groupe = t => (PAR_TYPE[t] ? PAR_TYPE[t].groupe : null);
  const memeGroupe = (a, b) => !!groupe(a) && groupe(a) === groupe(b);
  const sansDistance = t => (PAR_TYPE[t] ? PAR_TYPE[t].mesures === 't' : false);
  const sansDenivele = t => (PAR_TYPE[t] ? PAR_TYPE[t].mesures !== 'D' : false);
  const ia = t => t === 'run' || t === 'marche' || t === 'randonnee';

  // Nom générique (§ 4 bis) : emojis ôtés, rien que le nom du sport et un moment ou un lieu (« Vélo en extérieur »,
  // « Natation le soir », « Entraînement d'après-midi 💪 »). Mots du sport : le nom du site, celui de Strava, « sortie »,
  // « course », « entraînement ».
  const MOTS = ['sortie', 'course', 'entrainement', 'matin', 'midi', 'apres', 'soir', 'nuit', 'exterieur', 'interieur',
    'le', 'la', 'l', 'du', 'de', 'd', 'dans', 'en', 'a', 'au'];
  const mots = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  function generique(nom, def, code) {
    const permis = new Set(MOTS.concat(mots(def.nom), mots(NOM_STRAVA[def.type]), mots(NOM_CODE[code])));
    return mots(nom).every(m => permis.has(m));
  }
  const km = m => { const v = Math.round(m / 100) / 10; return String(v).replace('.', ',') + ' km'; };
  const duree = s => { const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
  // Libellé d'une séance hors plan importée : la course à pied garde le nom de l'activité ; un autre sport aussi, sauf un nom
  // générique, remplacé par « Type · distance » (type à distance) ou « Type · durée » ; le Renforcement prend le nom Strava
  // (« Entraînement aux poids », « Séance de kinésithérapie »).
  function libelle(a, def) {
    const nom = String((a && a.nom) || '').trim();
    if (!def || def.type === 'run') return (nom || 'Course à pied').slice(0, 100);
    if (nom && !generique(nom, def, a.sport)) return nom.slice(0, 100);
    const titre = NOM_CODE[a.sport] || NOM_STRAVA[def.type] || def.nom;
    const mesure = def.mesures !== 't' && a.distance_m > 0 ? km(a.distance_m) : a.duree_s > 0 ? duree(a.duree_s) : '';
    return (mesure ? titre + ' · ' + mesure : titre).slice(0, 100);
  }

  window.mrtSports = {
    GROUPES, LISTE, NOM_STRAVA, type, groupe, memeGroupe, sansDistance, sansDenivele, ia, pratique, generique, libelle,
    parCode: code => PAR_CODE[code] || null,
    parIntitule: texte => INTITULES[cle(texte)] || null
  };
})();
