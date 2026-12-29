// ===== Préparation : séances proposées par l'IA =====
//
// docs/module-preparation-specification.md, § 6. Prépare le contexte d'un bloc de 4 semaines (sans nom de course ni nom de
// personne), appelle la fonction Supabase « proposer-seances », vérifie la proposition par les garde-fous (des règles, jamais
// l'IA) et la refait une fois si besoin (cette reprise ne compte pas dans la jauge de l'IA). L'affichage est dans plan-saison.js.
//   mrtSeancesIA.contexte(ctx, lundi), .gardeFous(reponse, ctx, lundi), .proposer(ctx, lundi), .enAttente(ctx, lundi)
//   « Adapter ma semaine » (§ 5.6, l'écran est dans semaine-ia.js) : .aAdapter(ctx, lundi), .proposerSemaine(ctx, lundi, demande), .ecrireSemaine(ctx, p)
(function () {
  const P = window.mrtPreparation;
  const { iso, parse, addDays, lundiDe, longue, TYPES, NOM_PHASE } = P;
  const BLOC = 4;
  const NOMS_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const ROLES = { objectif: 'Objectif', preparatoire: 'Préparatoire', plaisir: 'Plaisir' };
  const numJour = j => ((parse(j).getDay() + 6) % 7) + 1; // 1 lundi … 7 dimanche
  // Semaine du profil : jours possibles pour courir et pour le renforcement (un même jour peut avoir les deux), nombre de sorties
  // et de renforcements par semaine, jour à privilégier pour la sortie longue (spécification, § 5.2). Jours : 1 lundi … 7 dimanche.
  const joursDe = (pr, k) => (Array.isArray(pr && pr[k]) ? pr[k].map(Number) : []);
  const nomJour = n => NOMS_JOURS[n % 7];
  const possibles = (pr, j) => [joursDe(pr, 'jours_course').includes(numJour(j)) ? 'course' : null, joursDe(pr, 'jours_renfo').includes(numJour(j)) ? 'renforcement' : null].filter(Boolean);
  const LIBELLES = {
    anciennete: { debut: 'débute', '1-3': '1 à 3 ans', '3-6': '3 à 6 ans', '6-10': '6 à 10 ans', '10+': 'plus de 10 ans' },
    volume_tranche: { inconnu: 'inconnue (rester prudent)', '0-20': '0 à 20 km', '20-40': '20 à 40 km', '40-60': '40 à 60 km', '60-80': '60 à 80 km', '80+': 'plus de 80 km' },
    sortie_tranche: { '-1h': 'moins de 01:00:00', '1h-1h30': '01:00:00 à 01:30:00', '1h30-2h': '01:30:00 à 02:00:00', '2-3h': '02:00:00 à 03:00:00', '3h+': 'plus de 03:00:00' },
    terrain: { plat: 'pas de dénivelé', cotes: 'petites côtes (moins de 50 m de D+)', vallonne: 'vallonné (50 à 500 m de D+)', montagne: 'montagne (plus de 500 m de D+)' }
  };
  const sb = () => window.mrtSupabase;

  // Courses confirmées à venir du bloc, et repères de chaque jour.
  // Courses d'un jour pour les règles de jour : les confirmées seulement (une option n'applique aucune règle, § 2).
  const coursesDuJour = (ctx, j) => ctx.courses.filter(c => c.statut === 'confirmee' && c.etat === 'a_venir' && c.date === j);
  const temps = s => (s == null ? null : (s >= 3600 ? Math.floor(s / 3600) + ' h ' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') : Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s'));

  // Contexte envoyé à l'IA : la trame du bloc, les repères, les courses (rôle, format, distance, D+ ; jamais leur nom), le profil,
  // les séances des 4 semaines passées.
  // Retour sur une séance (lot 6a) : seulement ce qui est renseigné.
  const DOUL = { aucune: 'aucune', legere: 'légère', forte: 'forte' };
  const retour = s => Object.fromEntries(Object.entries({ ressenti_sur_10: s.ressenti, ressenti: s.ressenti ? (P.niveauRessenti(s.ressenti) || [])[3] : null, // le type de séance qui va avec l'effort
    charge_ua: P.charge(s.ressenti, P.reel(s).duree_s), douleur: s.douleur ? DOUL[s.douleur] + (s.douleur_ou ? ' (' + s.douleur_ou + ')' : '') : null,
    sensations: s.sensations ? ['très bonnes', 'bonnes', 'moyennes', 'pas bonnes', 'très mauvaises'][s.sensations - 1] : null,
    fatigue_sur_5: s.fatigue, commentaire: s.commentaire, deplacee_du: s.date_prevue }).filter(([, v]) => v != null && v !== ''));
  // Réalisé d'une séance faite (seulement ce qui est saisi) : durée, distance, dénivelé, FC, allure.
  const realise = s => {
    if (!s.faite) return {};
    const r = P.reel(s), o = Object.fromEntries(Object.entries({ duree_min: enMin(s.duree_reelle_s), distance_km: s.distance_reelle_km == null ? null : Number(s.distance_reelle_km), denivele_m: s.denivele_reel_m,
      fc_moyenne: s.fc_moyenne, fc_max: s.fc_max }).filter(([, v]) => v != null));
    if (!Object.keys(o).length) return {};
    if (s.type === 'run' && P.allure(r.duree_s, Number(r.distance_km))) o.allure = P.allure(r.duree_s, Number(r.distance_km));
    return { realise: o };
  };
  // Trajectoire (spécification, § 4.1) de la saison qui couvre une semaine ; null hors saison.
  function trajectoireDe(ctx, ps, l) {
    const x = P.phaseDe(ps, l);
    return x && (x.saison || x.maintien) ? P.trajectoire(ctx, x.saison || x.maintien) : null;
  }

  // ----- Construction des séances (spécification Préparation, § 4.2) -----
  // Famille de format : route courte, semi, marathon, trail court, trail long ; en maintien, celle de la distance d'entretien.
  const FAMILLE = { route_5km: 'court', route_10km: 'court', route_20km: 'semi', route_semi: 'semi', route_marathon: 'marathon', route_100km: 'marathon', trail_court: 'trail_court', trail_long: 'trail_long', trail_ultra: 'trail_long' };
  const familleDe = sx => (sx && sx.maintien ? sx.cfg.famille : FAMILLE[sx && sx.course && sx.course.format] || 'semi');
  const SEANCES = {
    base: { court: 'Endurance avec lignes droites ; une qualité courte : fartlek ou côtes courtes', semi: 'Endurance avec lignes droites ; une qualité courte : fartlek ou côtes courtes', marathon: 'Endurance avec lignes droites ; une qualité courte : fartlek ou côtes courtes', trail_court: 'Endurance avec lignes droites ; une qualité courte : côtes courtes', trail_long: 'Endurance avec lignes droites ; côtes courtes ; sortie longue en terrain varié' },
    dev1: { court: 'Seuil ; Fractionné VMA', semi: 'Seuil ; Fractionné', marathon: 'Seuil ; sortie longue facile', trail_court: 'Côtes longues ; Seuil', trail_long: 'Côtes longues ; sortie longue avec D+' },
    dev2: { court: 'Fractionné à allure 5 ou 10 km ; un Seuil court', semi: 'Seuil à allure semi ; Fractionné', marathon: 'Sortie longue avec blocs d\'allure marathon (elle compte alors comme séance de qualité) ; Seuil', trail_court: 'Côtes courtes ; Seuil en côte', trail_long: 'Sortie longue spécifique (D+, descentes, marche active en montée) ; Côtes longues' },
    entretien: { court: 'alterner d\'une semaine à l\'autre : Fractionné, Seuil, Côtes', semi: 'alterner d\'une semaine à l\'autre : Seuil, Fractionné', marathon: 'alterner d\'une semaine à l\'autre : Seuil, sortie longue avec fin soutenue' }
  };
  // Nombre de séances modérées ou intenses par semaine : une avec 3 sorties ou moins, ou pour un Débutant ; deux sinon ;
  // Base, Affûtage et Allègement : une (Expert : deux en Base).
  // En douceur : une ; Engagé : deux dès 4 séances, en Base aussi (§ 4.3 ; calcul dans preparation.js).
  const qualiteMax = (pr, phase) => P.qualitesDe(pr, phase);
  // Doses de la semaine de charge k (1, 2, …) : départ et progression du § 4.2.
  function doses(k, pr, trail) {
    k = Math.max(1, k || 1);
    const deb = (pr || {}).niveau === 'debutant', n = 5 + k - 1;
    const cl = [[3, 3], [4, 3], [5, 3], [5, 4], [5, 5]][Math.min(4, k - 1)];
    return { seuil_min: Math.min(trail ? 30 : 40, (deb ? 15 : 16) + 5 * (k - 1)),
      vma: deb ? Math.min(12, 8 + k - 1) + ' x 1 min' : n <= 8 ? n + ' x 2 min' : n <= 12 ? (n - 4) + ' x 3 min' : '6 x 4 min',
      cotes_courtes: Math.min(12, 6 + k - 1) + ' x ' + (6 + k - 1 > 12 ? '45 s' : '30 s'), cotes_longues: cl[0] + ' x ' + cl[1] + ' min',
      lignes_droites: Math.min(8, 4 + k - 1) + ' x 20 s', allure_marathon_km: Math.min(16, 6 + 2 * (k - 1)) };
  }
  // Plafonds de la distance de travail d'une séance (km) : seuil et côtes 10 % du volume (3 km au moins), fractionné 8 % (2 km au moins, 10 km au plus).
  const plafondTravail = (nom, vol) => (nom === 'Fractionné' ? Math.max(2, Math.min(10, 0.08 * vol)) : Math.max(3, 0.1 * vol));
  const kmUn = v => String(Math.round(v * 10) / 10).replace('.', ',');
  // Allures d'après le repère : seuil vers l'allure semi, VMA vers l'allure 5 km, course au temps visé ou estimé.
  function allures(pr, sx) {
    const a = km => P.tempsEstime(pr, km), o = sx && !sx.maintien ? sx.course : null, R = o ? Number(o.distance) || 0 : 0;
    const t5 = a(5), tSemi = a(21.0975);
    if (!t5) return null;
    const course = o && String(o.format || '').startsWith('route') && R > 0 ? (Number(o.temps_vise_s) > 0 ? Number(o.temps_vise_s) : a(R)) : null;
    return Object.assign({ seuil: P.allure(tSemi, 21.0975), vma: P.allure(t5, 5) }, course ? { course: P.allure(course, R), temps_vise: Number(o.temps_vise_s) > 0 ? temps(Number(o.temps_vise_s)) : null } : {});
  }
  // Ce que l'IA reçoit pour une semaine : la séance de qualité attendue, combien au plus, la dose du jour, les plafonds, les allures.
  function construction(w, sx, pr) {
    const fam = familleDe(sx), trail = fam.startsWith('trail') || (sx && sx.maintien && ['vallonne', 'montagne'].includes((pr || {}).terrain));
    const cle = w.phase === 'developpement' ? (w.moitie === 2 ? 'dev2' : 'dev1') : w.phase;
    let seances = cle === 'deload' ? 'une qualité, aux deux tiers de la dose de la semaine d\'avant'
      : cle === 'affutage' ? (fam.startsWith('trail') ? 'côtes courtes, peu nombreuses' : 'une qualité courte : rappel d\'allure de course (3 à 5 x 1 km), au plus tard 3 jours avant la course')
      : (SEANCES[cle] || {})[fam] || (SEANCES[cle] || {}).semi || null;
    if (cle === 'dev1' && (pr || {}).niveau === 'debutant' && (fam === 'court' || fam === 'semi')) seances = 'fartlek ou côtes courtes ; Seuil en blocs courts (pas de Fractionné VMA)';
    if (cle === 'entretien' && trail) seances += ' ; Côtes une semaine sur deux';
    if (!seances) return null;
    const d = doses(w.charge, pr, fam.startsWith('trail'));
    return Object.assign({ seances_de_qualite: seances, qualite_max_par_semaine: qualiteMax(pr, w.phase),
      doses_du_moment: 'seuil ' + d.seuil_min + ' min au total ; fractionné VMA ' + d.vma + ' ; côtes courtes ' + d.cotes_courtes + ' ; côtes longues ' + d.cotes_longues + ' ; lignes droites ' + d.lignes_droites +
        (fam === 'marathon' && cle === 'dev2' ? ' ; blocs d\'allure marathon ' + d.allure_marathon_km + ' km au total' : ''),
      plafonds_km_travail: w.volume > 0 ? 'Seuil et Côtes ' + kmUn(plafondTravail('Seuil', w.volume)) + ' km au plus ; Fractionné ' + kmUn(plafondTravail('Fractionné', w.volume)) + ' km au plus' : null },
      sx && sx.maintien ? { maintien: 'Me maintenir en forme, distance ' + sx.cfg.nom.toLowerCase() + ' (' + sx.cfg.km + ') : garder l\'intensité, la sortie longue reste' } : {});
  }
  const kmTxt = v => Math.round(v * 10) / 10;
  // Durée en texte (« 2 h 15 », « 45 min »).
  const hMin = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(Math.round(m % 60)).padStart(2, '0') : '') : Math.round(m) + ' min');
  // Semaine bâtie à partir des séances (§ 4.3) : ce que l'IA reçoit pour chaque séance.
  function semaineType(w, pr) {
    const s = w.seances;
    if (!s) return null;
    const ve = P.vitesseEndurance(pr), o = [];
    if (w.course) o.push('la course de la semaine (sortie longue)');
    else if (w.sortieLongue > 0) o.push('1 sortie longue de ' + (w.slMin ? hMin(w.slMin) + ' (environ ' + kmTxt(w.sortieLongue) + ' km' + (w.dplus ? ', ' + w.dplus + ' m D+' : '') + ')' : kmTxt(w.sortieLongue) + ' km (environ ' + hMin(w.sortieLongue / ve * 60) + ')'));
    if (s.qualites) o.push(s.qualites + ' séance' + (s.qualites > 1 ? 's' : '') + ' de qualité d\'environ ' + hMin(s.duree_qualite) + ' (échauffement et retour au calme compris)');
    if (s.endurances) o.push(s.endurances + ' endurance' + (s.endurances > 1 ? 's' : '') + ' d\'environ ' + hMin(s.duree_endurance));
    return Object.assign({ seances: o.join(' ; ') }, s.retirees ? { note: s.retirees + ' séance' + (s.retirees > 1 ? 's' : '') + ' de moins que prévu au profil : volume récent bas, mieux vaut moins de séances que des séances trop courtes ; dis-le dans la recommandation' } : {});
  }
  // ----- Test d'évaluation (§ 4.4) -----
  const TEST = 'Fractionné : test de 6 min';
  const estTest = s => !!s && s.type === 'run' && /^fractionné\s*:\s*test de 6 min/i.test(String(s.libelle || ''));
  // Semaine du bloc qui porte le test (repère « Je ne sais pas ») : la première semaine de charge sans récupération, course, ni
  // jour repère, dès la semaine en cours ; aucun test déjà prévu ; proposé deux fois au plus (le premier, puis une fois encore).
  // Semaine entamée (§ 6) : la semaine en cours, un jour au moins déjà passé.
  // Séance de l'IA que l'IA peut remplacer : pas faite, et pas déplacée par le coureur (une séance déplacée est son choix : elle reste
  // telle quelle, l'IA bâtit autour ; audit du plan, lot 2). Une séance seulement commentée est refaite, le commentaire sert de consigne.
  // Une séance prévue dont la course reçue de Strava attend la réponse du coureur (Mes stats, § 6.1) reste aussi : ctx.seances dit lesquelles.
  const remplacable = (s, ctx) => s.origine === 'ia' && !s.faite && !s.date_prevue && !enQuestion(ctx, s);
  const enQuestion = (ctx, s) => !!window.mrtAssociation && window.mrtAssociation.enAttente(ctx.seances).some(p => p[0].id === s.id);
  const vuesDuPlan = ctx => (window.mrtAssociation ? window.mrtAssociation.pourPlan(ctx.seances) : ctx.seances);
  // Semaine adaptée à la demande du coureur (« Adapter ma semaine », § 5.6 ; ctx.adaptees) : un plan refait plus tard garde sa demande et les jours
  // ouverts pour elle ; comme une semaine entamée, elle n'a ni cible de volume ni minimum, seulement des plafonds.
  const adaptee = (ctx, l) => (ctx.adaptees || []).find(x => x.lundi === l) || null;
  const possiblesDe = (ctx, j) => { const a = adaptee(ctx, lundiDe(j)); return a && (a.jours_ouverts || []).includes(j) ? ['course', 'renforcement'] : possibles(ctx.profil || {}, j); };
  const sansCible = (ctx, l) => entameeDe(l) || !!adaptee(ctx, l);
  // Ce que la page n'a pas lu et que l'IA doit savoir (évolution 078) : les semaines adaptées et les retours sur les courses courues. Illisibles : rien.
  async function completer(ctx) {
    const lire = async (cle, table) => { if (ctx[cle] === undefined) { const { data, error } = await sb().from(table).select('*'); if (error) console.warn(error); ctx[cle] = data || []; } };
    await Promise.all([lire('adaptees', 'semaines_adaptees'), lire('bilans', 'bilans_course')]);
    return ctx;
  }
  const entameeDe = l => { const a = iso(new Date()); return l < a && lundiDe(a) === l; };
  function semaineDuTest(ctx, lundi, ps) {
    const pr = ctx.profil || {}, auj = iso(new Date()), fin = addDays(lundi, 7 * BLOC - 1);
    if (pr.allure_type !== 'inconnu' || pr.blessure) return null;
    const remplacee = s => remplacable(s, ctx) && s.date >= lundi && s.date <= fin;
    const tests = (ctx.seances || []).filter(estTest);
    if (tests.some(s => s.faite) || tests.some(s => s.date >= auj && !remplacee(s)) || tests.filter(s => s.date < auj).length >= 2) return null;
    for (let i = 0; i < BLOC; i++) {
      const l = addDays(lundi, 7 * i), x = P.phaseDe(ps, l);
      if (addDays(l, 6) < auj || !x || !['base', 'developpement', 'entretien'].includes(x.phase)) continue;
      if ([0, 1, 2, 3, 4, 5, 6].some(k => P.reperesDuJour(ps, addDays(l, k)).length || coursesDuJour(ctx, addDays(l, k)).length)) continue;
      return l;
    }
    return null;
  }
  const NOM_ENGAGEMENT = { douceur: 'En douceur', equilibre: 'Équilibré', engage: 'Engagé' };
  const dureesMin = pr => { const D = P.dureesDe(pr); return D.min + ' min pour une Endurance ou une Sortie longue, ' + D.qualite + ' min pour une séance de qualité (échauffement compris) ; sauf un Décrassage'; };
  // Ce qui part à l'IA passe par mrtPourIA (donnees.js ; docs/module-strava-specification.md, § 7).
  const sansStrava = ctx => (window.mrtPourIA ? Object.assign({}, ctx, { seances: window.mrtPourIA.seances(ctx.seances || []) }) : ctx);
  // opts.garder : lundi de la semaine en cours gardée par une mise à jour (§ 6) : aucune séance à y proposer.
  function contexte(ctx, lundi, opts) {
    const garder = (opts && opts.garder) || null;
    ctx = sansStrava(ctx);
    const ps = P.planSaison(ctx), pr = ctx.profil || {}, fin = addDays(lundi, 7 * BLOC - 1);
    const semaines = [], lTest = semaineDuTest(ctx, lundi, ps), auj = iso(new Date());
    for (let i = 0; i < BLOC; i++) {
      const l = addDays(lundi, 7 * i), x = P.phaseDe(ps, l), jours = [];
      for (let k = 0; k < 7; k++) {
        const j = addDays(l, k), rep = P.reperesDuJour(ps, j).map(r => r.type === 'allege' ? 'allégé (avant une course Préparatoire)' : r.type === 'repos' ? 'repos (veille d\'une course Plaisir)' : 'récupération (séances faciles seulement)');
        const cs = coursesDuJour(ctx, j).map(c => ({ role: ROLES[P.roleDe(c)] || c.role, format: c.formatLibelle || c.format, distance_km: c.distance != null ? Number(c.distance) : null, dplus_m: c.dplus != null ? Number(c.dplus) : null }));
        // Un jour passé (§ 6) : aucune séance, rien à rattraper.
        // Séances qui restent ce jour-là (saisies ou déplacées par le coureur ; lot 2) : l'IA les compte et bâtit autour.
        const gardees = j >= auj && l !== garder ? ctx.seances.filter(s => s.date === j && !remplacable(s, ctx) && !s.faite).map(s => Object.assign({ type: s.type, libelle: s.libelle, duree_min: enMin(s.duree_s), distance_km: s.distance_km == null ? null : Number(s.distance_km), intensite: s.intensite || null },
          { garde: (enQuestion(ctx, s) ? 'sans doute déjà courue' : s.origine === 'ia' ? 'déplacée ici par le coureur' : 'saisie par le coureur') + ' : elle reste telle quelle ; compte-la dans la semaine (volume, nombre de séances), ne propose pas d\'autre séance du même type ce jour-là' })) : [];
        jours.push(Object.assign({ date: j, jour: NOMS_JOURS[parse(j).getDay()], possible: j < auj || l === garder ? [] : possiblesDe(ctx, j) }, j < auj ? { passe: 'jour passé : aucune séance' } : l === garder ? { garde: 'semaine en cours gardée : aucune séance' } : {}, rep.length ? { reperes: rep } : {}, cs.length ? { course: cs } : {}, gardees.length ? { seances_gardees: gardees } : {}));
      }
      // Trajectoire de la semaine (§ 4.1) : les chiffres à suivre, vérifiés par les garde-fous.
      const sxw = x && (x.saison || x.maintien), t = sxw ? P.trajectoire(ctx, sxw) : null, w = t && t.semaines.get(l);
      // Semaine entamée (§ 6) : seulement les jours restants, chaque séance à sa durée habituelle ; aucune cible de volume.
      const entamee = entameeDe(l), ad = l !== garder ? adaptee(ctx, l) : null;
      const traj = w && l !== garder ? Object.assign(entamee ? { semaine_entamee: 'seulement les jours restants, chaque séance à sa durée habituelle ; aucune cible de volume, rien à rattraper' } : { volume_km: kmTxt(w.volume) }, ad ? { semaine_adaptee: 'chiffres au plus, jamais au moins : la demande du coureur prime, rien à rattraper' } : {}, { sortie_longue_km: kmTxt(w.sortieLongue) },
        w.slMin ? { sortie_longue_min: w.slMin, sortie_longue_en_duree: 'trail : la sortie longue se juge à sa durée (- 15 % à + 5 %), sa distance n\'est qu\'une estimation' } : {},
        w.sortieLongue > 0 ? { sortie_longue_dplus_m: w.dplus } : { sortie_longue: 'aucune' },
        (st => (st ? { semaine_type: st } : {}))(semaineType(w, pr)),
        w.phase === 'recuperation' ? { note: 'semaine de récupération après une course : séances faciles seulement, aucune sortie longue' } : {},
        w.course ? { note: 'la course de la semaine tient lieu de sortie longue : aucune autre sortie longue' } : {},
        // Une semaine avec des jours repères (récupération, allégés, repos) ne réclame pas de séance de qualité.
        w.qualite && !ad && !jours.some(j => j.reperes) ? { seances_de_qualite: w.phase === 'base' ? 'une, courte, d\'intensité modérée (côtes courtes ou fartlek)' : 'au moins une (intensité modérée ou intense)' + (w.phase === 'affutage' ? ', courte' : '') + (w.cotes ? ' ; une sur deux en côtes' : '') } : {},
        w.phase === 'deload' && x.phase === 'affutage' ? { note: 'affûtage réglé hors fin de préparation : semaine allégée' } : {},
        // Construction des séances (§ 4.2) : la séance attendue, la dose, les plafonds.
        (c => (c ? { construction: c } : {}))(construction(w, sxw, pr))) : null;
      // Test d'évaluation (§ 4.4), porté par la semaine (avec ou sans trajectoire).
      const test = l === lTest ? { seance: TEST, consigne: '15 à 20 min d\'endurance et quelques lignes droites, 6 min à l\'allure la plus rapide tenable d\'un bout à l\'autre, 10 min de retour au calme ; terrain plat (piste ou route) ; intensité intense ; il tient lieu de la séance de qualité de la semaine ; aucune séance modérée ou intense la veille ; libellé exact : « ' + TEST + ' »' } : null;
      semaines.push(Object.assign({ lundi: l, phase: x ? NOM_PHASE[x.phase] : 'Entretien', semaine_de_maintien: x && x.maintien ? x.n : undefined, semaine_de_saison: x && x.saison ? (x.saison.semaines.findIndex(w => w.lundi === l) + 1) + ' sur ' + x.saison.semaines.length : null, jours }, ad ? { demande_du_coureur: ad.demande } : {}, traj ? { trajectoire: traj } : {}, test ? { test } : {}));
    }
    const sx = ps.saisons.find(s => s.jourJ >= lundi);
    const historique = vuesDuPlan(ctx).filter(s => s.date >= addDays(lundi, -28) && s.date < lundi).sort((a, b) => (a.date < b.date ? -1 : 1))
      .map(s => Object.assign({ date: s.date, type: s.type, libelle: s.libelle, duree_min: enMin(s.duree_s), distance_km: s.distance_km == null ? null : Number(s.distance_km), intensite: s.intensite || null, faite: !!s.faite }, s.date >= iso(new Date()) ? { prevue_pas_encore_passee: true } : {}, retour(s)));
    // Séances à venir qui portent un commentaire (une contrainte, une envie : « pas disponible jeudi »).
    const commentaires_a_venir = ctx.seances.filter(s => s.date >= lundi && s.date <= fin && s.commentaire && !s.faite).sort((a, b) => (a.date < b.date ? -1 : 1))
      .map(s => ({ date: s.date, type: s.type, libelle: s.libelle, commentaire: s.commentaire }));
    // Courses courues ces 4 dernières semaines, avec le retour du coureur (bilan d'une course ; Objectif, § 3.8).
    const courues = (ctx.courses || []).filter(c => c.etat === 'courue' && c.date >= addDays(lundi, -28) && c.date <= auj).sort((a, b) => (a.date < b.date ? -1 : 1))
      .map(c => Object.assign({ date: c.date, format: c.formatLibelle || c.format || null, distance_km: Number(c.distance) || null }, c.dnf ? { abandon: true } : {}, retour((ctx.bilans || []).find(b => b.course === c.id) || {})));
    return {
      aujourd_hui: iso(new Date()), bloc: { debut: lundi, fin },
      objectif_de_saison: sx ? Object.assign({ date: sx.jourJ, format: sx.course.formatLibelle || sx.course.format, distance_km: Number(sx.course.distance) || null, dplus_m: Number(sx.course.dplus) || null },
        (t => ({ sortie_longue_visee_km: t.slPic, plafond_sortie_longue_min: t.plafondMin }))(P.trajectoire(ctx, sx)),
        Number(sx.course.temps_vise_s) > 0 ? { temps_vise: temps(Number(sx.course.temps_vise_s)) } : {}) : null,
      me_maintenir_en_forme: !sx && ps.maintien ? { distance: ps.maintien.cfg.nom + ' (' + ps.maintien.cfg.km + ')', sortie_longue_visee_km: ps.maintien.cfg.sl, plafond_sortie_longue_min: ps.maintien.cfg.plafond } : null,
      allures: allures(pr, sx || ps.maintien),
      duree_minimale_d_une_seance: dureesMin(pr),
      temps_disponible: Object.assign({}, Number(pr.duree_max_semaine_min) > 0 ? { seance_en_semaine_au_plus: hMin(Number(pr.duree_max_semaine_min)) + ' (sauf le jour de la sortie longue)' } : {},
        Number(pr.duree_max_longue_min) > 0 ? { sortie_longue_au_plus: hMin(Number(pr.duree_max_longue_min)) } : {}),
      engagement: NOM_ENGAGEMENT[P.engagementDe(pr)] + (pr.blessure && pr.engagement !== 'douceur' ? ' (blessure en cours : plan En douceur jusqu\'à la guérison ; dis-le dans la recommandation)' : ''),
      semaines,
      profil: {
        niveau: (window.mrtProfil && window.mrtProfil.libelleDe('niveau', pr.niveau)) || null, je_cours_depuis: LIBELLES.anciennete[pr.anciennete] || null,
        distance_par_semaine: LIBELLES.volume_tranche[pr.volume_tranche] || null,
        plus_longue_sortie_recente: LIBELLES.sortie_tranche[pr.sortie_tranche] || null,
        jours_possibles_course: joursDe(pr, 'jours_course').map(nomJour), jours_possibles_renforcement: joursDe(pr, 'jours_renfo').map(nomJour),
        sorties_course_par_semaine: pr.nb_sorties || null, renforcements_par_semaine: pr.nb_renfo || 0,
        jour_sortie_longue: pr.jour_long ? nomJour(pr.jour_long) + ' de préférence' : 'peu importe',
        consigne_semaine: 'Au plus ' + (pr.nb_sorties || 0) + ' sorties de course par semaine, seulement les jours possibles pour courir ; au plus ' + (pr.nb_renfo || 0) +
          ' renforcements, seulement les jours possibles pour le renforcement ; course et renforcement peuvent tomber le même jour : adapte alors le volume.',
        repere_allure: pr.allure_type === 'vma' ? 'VMA ' + pr.vma + ' km/h' : pr.allure_type === '5km' ? '5 km en ' + temps(pr.temps_5km_s) : pr.allure_type === '10km' ? '10 km en ' + temps(pr.temps_10km_s) : pr.allure_type === 'semi' ? 'semi-marathon en ' + temps(pr.temps_semi_s) : pr.allure_type === 'marathon' ? 'marathon en ' + temps(pr.temps_marathon_s) : 'inconnu (rester prudent)',
        terrains: LIBELLES.terrain[pr.terrain] || null, niveau_renforcement: pr.renfo_niveau || null, points_fragiles: pr.fragiles || null
      },
      historique,
      ...(courues.length ? { courses_courues: courues } : {}),
      commentaires_a_venir,
      blessure_en_cours: pr.blessure ? { description: pr.blessure, depuis: pr.blessure_debut || null } : null
    };
  }

  // Réponse de l'IA : une recommandation et les séances du bloc ; une réponse plus ancienne, rangée par semaines (chacune avec
  // son explication), est lue de la même façon.
  const seancesDe = r => (!r ? [] : Array.isArray(r.seances) ? r.seances : (r.semaines || []).flatMap(w => w.seances || []));
  // Faute d'année de l'IA (« 2012-12-31 » pour « 2026-12-31 ») : une date hors du bloc dont le jour et le mois ne tombent que sur un
  // seul jour du bloc est ramenée à ce jour, avant les garde-fous et l'écriture. Rend la réponse, corrigée sur place.
  function normaliser(r, lundi) {
    const fin = addDays(lundi, 7 * BLOC - 1), jours = [];
    for (let k = 0; k < 7 * BLOC; k++) jours.push(addDays(lundi, k));
    seancesDe(r).forEach(x => {
      const j = String(x.date || '');
      if (!/^\d{4}-\d\d-\d\d$/.test(j) || (j >= lundi && j <= fin)) return;
      const memes = jours.filter(d => d.slice(5) === j.slice(5));
      if (memes.length === 1) x.date = memes[0];
    });
    return r;
  }
  const recommandationDe = r => (!r ? '' : r.recommandation || (r.semaines || []).map(w => w.explication).filter(Boolean).join(' '));

  // Mesures d'une séance de course (km, minutes) et plus longue des 30 jours avant une date (séances, proposition, courses), pour
  // l'ajustement des sommes : mêmes calculs que dans les garde-fous (à changer ensemble).
  const kmDe = x => (x.type === 'run' ? Number(P.reel(x).distance_km) || 0 : 0);
  const mnDe = x => (x.type === 'run' ? Number(x.duree_min) || (Number(P.reel(x).duree_s) || 0) / 60 : 0);
  function plusLongueAvant(ctx, t, autres, date, enMin) {
    const pr = ctx.profil || {}, dans = x => String(x.date) < date && String(x.date) >= addDays(date, -30);
    const courses = ctx.courses.filter(c => c.date && (c.etat === 'courue' || (c.etat === 'a_venir' && c.statut === 'confirmee')) && dans(c));
    if (enMin) return Math.max(t.sl0Min || 0, ...autres.filter(dans).map(mnDe), ...courses.map(c => P.dureeEffort(c, pr)));
    return Math.max(t.sl0 || 0, ...autres.filter(dans).map(kmDe), ...courses.map(c => Number(c.distance) || 0));
  }
  // Semaines comparées aux cibles (mêmes conditions que dans les garde-fous) : ni course (hors l'Objectif de la saison, semaine de l'affûtage final),
  // ni jours repères, ni blessure.
  function semaineComparee(ctx, ps, l) {
    const t = trajectoireDe(ctx, ps, l), w = t && t.semaines.get(l);
    if (!w || (ctx.profil || {}).blessure) return null;
    const sx = (P.phaseDe(ps, l) || {}).saison;
    if ([0, 1, 2, 3, 4, 5, 6].map(k => addDays(l, k)).some(j => coursesDuJour(ctx, j).some(c => !sx || c.id !== sx.course.id) || P.reperesDuJour(ps, j).length)) return null;
    return { t, w };
  }

  // Le site ajuste les sommes lui-même (audit du plan, lot 7 ; § 6) : après la réponse de l'IA et avant les garde-fous, la sortie longue
  // est ramenée à sa cible (distance, ou durée en trail ; D+ au minimum demandé) et la distance des séances faciles recalée, à leur allure,
  // pour tomber sur le volume de la semaine. Rien ne change dans une semaine non comparée, entamée ou gardée. Ce qui ne peut pas être
  // ajusté (temps disponible, durée minimale, séance sans distance) reste aux garde-fous. Rend la liste des ajustements faits.
  function ajuster(reponse, ctx, lundi, opts) {
    const garder = (opts && opts.garder) || null, pr = ctx.profil || {}, ps = P.planSaison(ctx), fin = addDays(lundi, 7 * BLOC - 1), faits = [];
    const runs = seancesDe(reponse).filter(x => x.type === 'run' && /^\d{4}-\d\d-\d\d$/.test(String(x.date || '')) && x.date >= lundi && x.date <= fin);
    const remplacees = new Set(ctx.seances.filter(x => remplacable(x, ctx) && x.date >= lundi && x.date <= fin && lundiDe(x.date) !== garder).map(x => x.id));
    const restent = ctx.seances.filter(x => !remplacees.has(x.id));
    const D = P.dureesDe(pr), dS = Number(pr.duree_max_semaine_min) || Infinity, dL = Number(pr.duree_max_longue_min) || Infinity;
    const un = v => Math.round(v * 10) / 10;
    // Nouvelle distance, à la même allure (la durée suit) ; ou nouvelle durée, la distance suit.
    const enKm = (x, k) => { const d = Number(x.distance_km); if (d > 0 && x.duree_min > 0) x.duree_min = Math.max(1, Math.round(x.duree_min * k / d)); x.distance_km = un(k); };
    const enMin = (x, m) => { const d = Number(x.distance_km); if (d > 0 && x.duree_min > 0) x.distance_km = un(d * m / x.duree_min); x.duree_min = Math.max(1, Math.round(m)); };
    // 0. Durées (§ 4.3), dans toutes les semaines du bloc sauf la semaine gardée : une séance plus courte que la durée minimale du niveau
    // (sauf un Décrassage) est allongée, une plus longue que le temps disponible raccourcie ; la distance suit, à la même allure.
    runs.filter(x => lundiDe(x.date) !== garder && Number.isInteger(x.duree_min) && x.duree_min > 0).forEach(x => {
      const nom = P.lireLibelle(x.libelle).nom;
      if (nom === 'Décrassage') return;
      const mini = adaptee(ctx, lundiDe(x.date)) ? 1 : Math.min(dS, ['Seuil', 'Fractionné', 'Côtes'].includes(nom) ? D.qualite : D.min), maxi = nom === 'Sortie longue' ? dL : dS;
      // Jour allégé (lot 5) : une séance facile ramenée à la durée minimale du niveau.
      const allege = x.intensite === 'facile' && nom !== 'Sortie longue' && P.reperesDuJour(ps, x.date).some(r => r.type === 'allege') ? D.min : Infinity;
      const n = x.duree_min < mini ? mini : x.duree_min > Math.min(allege, maxi + (nom === 'Sortie longue' ? 5 : 0)) ? Math.min(allege, maxi) : null;
      if (n != null && n !== Infinity) { faits.push(longue(x.date) + ' : ' + nom + ' ' + x.duree_min + ' → ' + n + ' min'); enMin(x, n); }
    });
    [...new Set(runs.map(x => lundiDe(x.date)))].sort().forEach(l => {
      const c = l !== garder && !sansCible(ctx, l) && semaineComparee(ctx, ps, l);
      if (!c) return;
      const { t, w } = c, quand = 'semaine du ' + longue(l);
      const propo = runs.filter(x => lundiDe(x.date) === l), sem = propo.concat(restent.filter(x => x.type === 'run' && lundiDe(x.date) === l));
      const mesure = w.slMin ? mnDe : kmDe;
      const sl = sem.reduce((m, x) => (!m || mesure(x) > mesure(m) || (mesure(x) === mesure(m) && (Number(x.denivele_m) || 0) > (Number(m.denivele_m) || 0)) ? x : m), null);
      // 1. Sortie longue (une séance proposée seulement).
      if (sl && propo.includes(sl) && P.lireLibelle(sl.libelle).nom === 'Sortie longue') {
        const autres = restent.concat(runs).filter(x => x !== sl);
        if (w.slMin) {
          const d = mnDe(sl), M = plusLongueAvant(ctx, t, autres, sl.date, true), haut = Math.min(1.05 * w.slMin, dL + 5, M > 0 ? P.HAUSSE * M + 2 : Infinity);
          if (d > 1.05 * w.slMin || d < 0.85 * w.slMin || d > haut) { const n = Math.floor(Math.min(w.slMin, haut)); faits.push(quand + ' : sortie longue ' + Math.round(d) + ' → ' + n + ' min'); enMin(sl, n); }
        } else if (w.sortieLongue > 0 && Number(sl.distance_km) > 0) {
          const d = kmDe(sl), M = plusLongueAvant(ctx, t, autres, sl.date, false), haut = Math.min(1.05 * w.sortieLongue, M > 0 ? P.HAUSSE * M + 0.25 : Infinity);
          const plafond = mnDe(sl) >= t.plafondMin - 5;
          if (d > haut || (d < 0.85 * w.sortieLongue && !plafond)) {
            const avant = d;
            enKm(sl, Math.floor(Math.min(w.sortieLongue, haut) * 10) / 10);
            const cap = Math.min(t.plafondMin, dL + 5);
            if (sl.duree_min > cap) enMin(sl, cap);
            faits.push(quand + ' : sortie longue ' + kmTxt(avant) + ' → ' + kmTxt(kmDe(sl)) + ' km');
          }
        }
        if (w.dplus > 0 && (Number(sl.denivele_m) || 0) < 0.8 * w.dplus) { faits.push(quand + ' : D+ de la sortie longue ' + (Number(sl.denivele_m) || 0) + ' → ' + Math.round(w.dplus) + ' m'); sl.denivele_m = Math.round(w.dplus); }
      }
      // 2. Volume de la semaine : les séances faciles proposées (hors sortie longue, décrassage et test) absorbent l'écart.
      const ref = w.phase === 'affutage' ? (t.reference > 0 ? t.reference : 0) : 0;
      const [bas, haut, cible] = ref ? [0.40 * ref, 0.59 * ref, 0.5 * ref] : w.volume > 0 ? [0.9 * w.volume, 1.1 * w.volume, w.volume] : [0, Infinity, 0];
      const vol = sem.reduce((a, x) => a + kmDe(x), 0);
      if (!cible || (vol >= bas && vol <= haut)) return;
      const faciles = propo.filter(x => x !== sl && x.intensite === 'facile' && !estTest(x) && Number(x.distance_km) > 0 && Number(x.duree_min) > 0 && !['Sortie longue', 'Décrassage'].includes(P.lireLibelle(x.libelle).nom));
      if (!faciles.length) return;
      const plafondSl = x => (!sl || x === sl ? Infinity : w.slMin ? mnDe(sl) - 1 : kmDe(sl) - 0.5);
      // Deux passes : l'écart se répartit au prorata des distances ; une séance bloquée (durée minimale, temps disponible, plus longue
      // que la sortie longue) laisse le reste aux autres.
      let libres = faciles.slice();
      for (let k = 0; k < 3 && libres.length; k++) {
        const ecart = cible - sem.reduce((a, x) => a + kmDe(x), 0), total = libres.reduce((a, x) => a + kmDe(x), 0);
        if (Math.abs(ecart) < 0.05 || total <= 0) break;
        const bloquees = [];
        libres.forEach(x => {
          const allure = x.duree_min / x.distance_km, mini = Math.min(dS, D.min);
          let nk = kmDe(x) * (total + ecart) / total;
          const kMin = mini / allure, kMax = Math.min(dS / allure, w.slMin ? plafondSl(x) / allure : plafondSl(x));
          if (nk < kMin) { nk = kMin; bloquees.push(x); } else if (nk > kMax) { nk = kMax; bloquees.push(x); }
          x.distance_km = un(Math.max(0.1, nk)); x.duree_min = Math.max(1, Math.round(x.distance_km * allure));
        });
        libres = libres.filter(x => !bloquees.includes(x));
      }
      const apres = sem.reduce((a, x) => a + kmDe(x), 0);
      if (Math.abs(apres - vol) >= 0.05) faits.push(quand + ' : volume ' + kmTxt(vol) + ' → ' + kmTxt(apres) + ' km');
    });
    return faits;
  }

  // Règles du jour d'une séance : jour possible, course, lendemain, semaine de course, jours repères. quand : le jour en toutes lettres ; ouverts : jours
  // ouverts par la demande du coureur (« Adapter ma semaine »).
  function fautesDuJour(ctx, ps, s, quand, ouverts) {
    const err = [], pr = ctx.profil || {}, j = s.date, nomOk = P.lireLibelle(s.libelle);
    const ok = ouverts && ouverts.includes(j) ? ['course', 'renforcement'] : possiblesDe(ctx, j);
    if (s.type === 'run' && !ok.includes('course')) err.push(quand + ' : jour non prévu pour courir');
    if (s.type === 'renfo' && !ok.includes('renforcement')) err.push(quand + ' : jour non prévu pour le renforcement');
    if (coursesDuJour(ctx, j).length) err.push(quand + ' : jour de course, aucune séance');
    // Lendemain d'une course : aucune séance, ou un décrassage seulement.
    if (coursesDuJour(ctx, addDays(j, -1)).length && !(s.type === 'run' && nomOk.nom === 'Décrassage')) err.push(quand + ' : lendemain de course, aucune séance ou un décrassage seulement');
    // Semaine d'une course (autre que l'Objectif de la saison) : la course tient lieu de sortie longue.
    const sxj = (P.phaseDe(ps, lundiDe(j)) || {}).saison;
    if (s.type === 'run' && nomOk.nom === 'Sortie longue' && [0, 1, 2, 3, 4, 5, 6].some(k => coursesDuJour(ctx, addDays(lundiDe(j), k)).some(c => !sxj || c.id !== sxj.course.id)))
      err.push(quand + ' : semaine de course, la course tient lieu de sortie longue');
    const reps = P.reperesDuJour(ps, j);
    if (reps.some(r => r.type === 'repos')) err.push(quand + ' : jour de repos (veille de course), aucune séance');
    if (reps.some(r => r.type === 'recup') && s.intensite !== 'facile') err.push(quand + ' : jour de récupération, séance facile seulement');
    if (reps.some(r => r.type === 'recup') && s.type === 'run' && nomOk.nom === 'Sortie longue') err.push(quand + ' : jour de récupération, pas de sortie longue');
    // Jour allégé (avant une Préparatoire ; audit du plan, lot 5) : une séance courte et facile au plus.
    if (reps.some(r => r.type === 'allege') && s.type === 'run' && (s.intensite !== 'facile' || nomOk.nom === 'Sortie longue' || s.duree_min > P.dureesDe(pr).min))
      err.push(quand + ' : jour allégé, une séance courte et facile au plus (' + P.dureesDe(pr).min + ' min)');
    return err;
  }

  // Garde-fous (spécification, § 6) : rend la liste des règles non respectées, en phrases courtes (renvoyées à l'IA pour corriger).
  function gardeFous(reponse, ctx, lundi, opts) {
    const garder = (opts && opts.garder) || null, err = [], pr = ctx.profil || {}, ps = P.planSaison(ctx), fin = addDays(lundi, 7 * BLOC - 1);
    const seances = seancesDe(reponse);
    if (!seances.length) err.push('aucune séance proposée');
    const vol = {}, nb = {};
    seances.forEach(s => {
      const j = String(s.date || ''), quand = /^\d{4}-\d\d-\d\d$/.test(j) ? longue(j) : '« ' + j + ' »';
      if (!/^\d{4}-\d\d-\d\d$/.test(j) || j < lundi || j > fin) return err.push(quand + ' : date hors du bloc (' + lundi + ' au ' + fin + ')');
      if (j < iso(new Date())) return err.push(quand + ' : jour passé, aucune séance');
      if (garder && lundiDe(j) === garder) return err.push(quand + ' : semaine en cours gardée, aucune séance');
      const prise = ctx.seances.find(x => x.date === j && x.type === s.type && !x.faite && !remplacable(x, ctx));
      if (prise) err.push(quand + ' : jour déjà pris par une séance gardée (« ' + prise.libelle + ' »), aucune autre séance du même type');
      if (!TYPES[s.type]) err.push(quand + ' : type inconnu');
      if (!String(s.libelle || '').trim() || String(s.libelle).length > 100) err.push(quand + ' : libellé vide ou de plus de 100 caractères');
      const nomOk = P.lireLibelle(s.libelle), dispo = P.nomsDuType(s.type).map(x => x.nom);
      if (String(s.libelle || '').trim() && !dispo.includes(nomOk.nom)) err.push(quand + ' : le libellé doit commencer par un nom de la liste (' + dispo.join(', ') + ')');
      if (String(s.description || '').length > 800) err.push(quand + ' : description de plus de 800 caractères');
      if (!Number.isInteger(s.duree_min) || s.duree_min < 1 || s.duree_min > 1440) err.push(quand + ' : durée invalide');
      // § 4.3 : durées minimales du niveau (sauf un Décrassage), et temps disponible du profil.
      else if (s.type === 'run' && nomOk.nom !== 'Décrassage') {
        const D = P.dureesDe(pr), dS = Number(pr.duree_max_semaine_min) || Infinity, dL = Number(pr.duree_max_longue_min) || Infinity;
        const qual = ['Seuil', 'Fractionné', 'Côtes'].includes(nomOk.nom), mini = adaptee(ctx, lundiDe(j)) ? 1 : Math.min(dS, qual ? D.qualite : D.min);
        if (s.duree_min < mini) err.push(quand + ' : ' + (qual ? 'séance de qualité' : nomOk.nom) + ' de ' + s.duree_min + ' min, ' + mini + ' min au moins (sauf un Décrassage)');
        if (nomOk.nom === 'Sortie longue' ? s.duree_min > dL + 5 : s.duree_min > dS) err.push(quand + ' : séance de ' + s.duree_min + ' min, ' + (nomOk.nom === 'Sortie longue' ? dL : dS) + ' min au plus (temps disponible)');
      }
      fautesDuJour(ctx, ps, s, quand).forEach(x => err.push(x));
      const l = lundiDe(j); vol[l] = (vol[l] || 0) + (Number(s.duree_min) || 0);
      nb[l] = nb[l] || { run: 0, renfo: 0 }; if (nb[l][s.type] != null) nb[l][s.type]++;
    });
    // Une séance de course par jour (audit du plan, lot 5).
    const parJour = {};
    seances.filter(x => x.type === 'run' && /^\d{4}-\d\d-\d\d$/.test(String(x.date))).forEach(x => { parJour[x.date] = (parJour[x.date] || 0) + 1; });
    Object.keys(parJour).sort().filter(j => parJour[j] > 1).forEach(j => err.push(longue(j) + ' : ' + parJour[j] + ' séances de course le même jour, une au plus'));
    // Jour de la sortie longue (Mon profil ; audit du plan, lot 5) : un jour d'écart au plus, sauf si ce jour-là ne se prête pas à courir
    // (passé, semaine gardée, jour non prévu, course ou lendemain de course, jour repère, séance gardée).
    if (pr.jour_long) seances.filter(x => x.type === 'run' && P.lireLibelle(x.libelle).nom === 'Sortie longue' && /^\d{4}-\d\d-\d\d$/.test(String(x.date))).forEach(x => {
      const l = lundiDe(x.date), jl = [0, 1, 2, 3, 4, 5, 6].map(k => addDays(l, k)).find(j => numJour(j) === Number(pr.jour_long));
      if (!jl || jl < iso(new Date()) || l === garder || adaptee(ctx, l) || !possibles(pr, jl).includes('course') || coursesDuJour(ctx, jl).length || coursesDuJour(ctx, addDays(jl, -1)).length
        || P.reperesDuJour(ps, jl).length || ctx.seances.some(y => y.date === jl && y.type === 'run' && !y.faite && !remplacable(y, ctx))) return;
      const ecart = Math.abs((parse(x.date) - parse(jl)) / 864e5);
      if (ecart > 1.5) err.push(longue(x.date) + ' : sortie longue loin de son jour (' + longue(jl) + ', un jour d\'écart au plus)');
    });
    // Nombre de séances : pas plus de sorties ni de renforcements par semaine que le profil n'en prévoit.
    Object.keys(nb).forEach(l => {
      if (pr.nb_sorties && nb[l].run > pr.nb_sorties) err.push('semaine du ' + longue(l) + ' : ' + nb[l].run + ' sorties, ' + pr.nb_sorties + ' au plus');
      if (nb[l].renfo > (pr.nb_renfo || 0)) err.push('semaine du ' + longue(l) + ' : ' + nb[l].renfo + ' renforcements, ' + (pr.nb_renfo || 0) + ' au plus');
    });
    // Trajectoire (§ 4.1) : volume, sortie longue et son D+, hausse d'une séance, qualité, affûtage sur sa référence fixe.
    // Les semaines avec une course, des jours repères (récupération, allégés, repos) ou une blessure en cours ne sont pas comparées.
    // Séances qui vont être remplacées : celles de l'IA, non faites, dans les semaines du bloc seulement.
    const remplacees = new Set(ctx.seances.filter(x => remplacable(x, ctx) && x.date >= lundi && x.date <= fin && lundiDe(x.date) !== garder).map(x => x.id));
    const restent = ctx.seances.filter(x => !remplacees.has(x.id));
    const km = x => (x.type === 'run' ? Number(P.reel(x).distance_km) || 0 : 0);
    const intense = x => x.type === 'run' && ['moderee', 'intense'].includes(P.reel(x).intensite || x.intensite);
    const lundis = [...new Set(seances.filter(x => /^\d{4}-\d\d-\d\d$/.test(String(x.date))).map(x => lundiDe(x.date)))].sort();
    lundis.forEach(l => {
      const t = trajectoireDe(ctx, ps, l), w = t && t.semaines.get(l);
      if (!w || pr.blessure) return;
      const jours = [0, 1, 2, 3, 4, 5, 6].map(k => addDays(l, k));
      // L'Objectif de la saison n'empêche pas la comparaison : sa semaine est celle de l'affûtage final.
      const sx = (P.phaseDe(ps, l) || {}).saison;
      if (jours.some(j => coursesDuJour(ctx, j).some(c => !sx || c.id !== sx.course.id) || P.reperesDuJour(ps, j).length)) return;
      const sem = seances.filter(x => lundiDe(String(x.date)) === l).concat(restent.filter(x => lundiDe(x.date) === l));
      const quand = 'semaine du ' + longue(l), vol = sem.reduce((a, x) => a + km(x), 0), entamee = sansCible(ctx, l);
      // Semaine entamée ou adaptée (§ 6) : ni cible de volume, ni minimum ; la sortie longue reste sous ses plafonds.
      if (entamee) {} else if (w.phase === 'affutage') {
        if (t.reference > 0) { const r = vol / t.reference; if (r < 0.40 || r > 0.59) err.push(quand + ' (affûtage) : ' + kmTxt(vol) + ' km, il faut entre 40 et 59 % de ' + kmTxt(t.reference) + ' km (moyenne des 3 semaines avant l\'affûtage)'); }
      } else if (w.volume > 0 && Math.abs(vol - w.volume) > 0.1 * w.volume) err.push(quand + ' : ' + kmTxt(vol) + ' km, il faut ' + kmTxt(w.volume) + ' km à 10 % près');
      // En trail (§ 4.3), la sortie longue est la plus longue en durée, et se juge en durée.
      const mn = x => (x.type === 'run' ? Number(x.duree_min) || (Number(P.reel(x).duree_s) || 0) / 60 : 0);
      const runs = sem.filter(x => x.type === 'run'), mesure = w.slMin ? mn : km;
      const sl = runs.reduce((m, x) => (!m || mesure(x) > mesure(m) || (mesure(x) === mesure(m) && (Number(x.denivele_m) || 0) > (Number(m.denivele_m) || 0)) ? x : m), null);
      if (w.slMin && sl) {
        const d = mn(sl);
        if (d > 1.05 * w.slMin || (d < 0.85 * w.slMin && !entamee)) err.push(quand + ' : sortie longue de ' + Math.round(d) + ' min, il faut ' + w.slMin + ' min (- 15 % à + 5 %)');
        if (w.dplus > 0 && !entamee && (Number(sl.denivele_m) || 0) < 0.8 * w.dplus) err.push(quand + ' : sortie longue avec ' + (Number(sl.denivele_m) || 0) + ' m de D+, il faut au moins ' + Math.round(0.8 * w.dplus) + ' m (80 % de ' + w.dplus + ' m)');
        const dans = x => String(x.date) < sl.date && String(x.date) >= addDays(sl.date, -30);
        const avant = restent.filter(dans).concat(seances.filter(dans)).map(mn).concat(ctx.courses.filter(c => c.date && (c.etat === 'courue' || (c.etat === 'a_venir' && c.statut === 'confirmee')) && dans(c)).map(c => P.dureeEffort(c, pr)));
        const M = Math.max(t.sl0Min || 0, ...avant);
        if (M > 0 && d > P.HAUSSE * M + 2) err.push(quand + ' : sortie longue de ' + Math.round(d) + ' min, plus de 110 % de la plus longue séance des 30 jours d\'avant (' + Math.round(M) + ' min)');
      } else if (w.sortieLongue > 0 && sl) {
        const d = km(sl), plafond = (Number(sl.duree_min) || Number(sl.duree_s) / 60 || 0) >= t.plafondMin - 5;
        if (d > 1.05 * w.sortieLongue || (d < 0.85 * w.sortieLongue && !plafond && !entamee)) err.push(quand + ' : sortie longue de ' + kmTxt(d) + ' km, il faut ' + kmTxt(w.sortieLongue) + ' km (- 15 % à + 5 %, ou ' + t.plafondMin + ' min au plus)');
        if (w.dplus > 0 && !entamee && (Number(sl.denivele_m) || 0) < 0.8 * w.dplus) err.push(quand + ' : sortie longue avec ' + (Number(sl.denivele_m) || 0) + ' m de D+, il faut au moins ' + Math.round(0.8 * w.dplus) + ' m (80 % de ' + w.dplus + ' m)');
        // 30 jours d'avant : les séances qui restent (pas celles de l'IA qui vont être remplacées), la proposition, et les courses (leur distance).
        const dans = x => String(x.date) < sl.date && String(x.date) >= addDays(sl.date, -30);
        const avant = restent.filter(dans).concat(seances.filter(dans), ctx.courses.filter(c => c.date && (c.etat === 'courue' || (c.etat === 'a_venir' && c.statut === 'confirmee')) && dans(c)).map(c => ({ type: 'run', distance_km: Number(c.distance) || 0 })));
        // Même départ que la trajectoire : SL₀ (séances faites, courses courues, sinon la tranche du profil) compte aussi.
        const M = Math.max(t.sl0 || 0, ...avant.map(km));
        if (M > 0 && d > P.HAUSSE * M + 0.25) err.push(quand + ' : sortie longue de ' + kmTxt(d) + ' km, plus de 110 % de la plus longue des 30 jours d\'avant (' + kmTxt(M) + ' km)');
      }
      if (w.qualite && !entamee && !sem.some(intense)) err.push(quand + ' : au moins une séance d\'intensité modérée ou intense');
    });
    // Test d'évaluation (§ 4.4) : un seul, la semaine prévue, sans séance modérée ou intense la veille.
    const lTest = semaineDuTest(ctx, lundi, ps);
    if (lTest) {
      const t6 = seances.filter(y => estTest(y) && lundiDe(String(y.date)) === lTest);
      if (t6.length !== 1) err.push('semaine du ' + longue(lTest) + ' : un « ' + TEST + ' », et un seul (repère d\'allure inconnu)');
      else if (seances.concat(restent).some(y => String(y.date) === addDays(t6[0].date, -1) && intense(y))) err.push(longue(t6[0].date) + ' : veille du test de 6 min, aucune séance modérée ou intense');
    }
    // Construction des séances (§ 4.2) : nombre de séances dures par semaine, jamais deux jours de suite, distance de travail.
    lundis.forEach(l => {
      const x = P.phaseDe(ps, l), max = qualiteMax(pr, x ? x.phase : 'entretien');
      const n = seances.filter(y => lundiDe(String(y.date)) === l).concat(restent.filter(y => lundiDe(y.date) === l)).filter(intense).length;
      if (n > max) err.push('semaine du ' + longue(l) + ' : ' + n + ' séances modérées ou intenses, ' + max + ' au plus');
    });
    // Deux jours de suite : seulement si l'un des deux porte une séance dure proposée ; deux séances qui restent (faites, passées, gardées),
    // l'IA n'y peut rien : sinon chaque mise à jour serait refusée (bilan du 27 décembre 2026).
    const proposees = new Set(seances.filter(y => /^\d{4}-\d\d-\d\d$/.test(String(y.date)) && intense(y)).map(y => y.date));
    const dures = [...new Set([...proposees].concat(restent.filter(y => y.date >= addDays(lundi, -1) && y.date <= addDays(fin, 1) && intense(y)).map(y => y.date)))].sort();
    dures.forEach((j, i) => { if (i && addDays(dures[i - 1], 1) === j && (proposees.has(j) || proposees.has(dures[i - 1]))) err.push(longue(dures[i - 1]) + ' et ' + longue(j) + ' : deux séances modérées ou intenses de suite'); });
    seances.forEach(y => {
      const nomY = P.lireLibelle(y.libelle).nom, kt = Number(y.km_travail);
      if (y.type !== 'run' || !['Seuil', 'Fractionné', 'Côtes'].includes(nomY) || !(kt > 0) || !/^\d{4}-\d\d-\d\d$/.test(String(y.date))) return;
      const l = lundiDe(y.date), t = trajectoireDe(ctx, ps, l), w = t && t.semaines.get(l);
      const vol = w && w.volume > 0 ? w.volume : seances.filter(z => lundiDe(String(z.date)) === l).reduce((a, z) => a + km(z), 0);
      const max = plafondTravail(nomY, vol);
      if (kt > max + 0.05) err.push(longue(y.date) + ' : ' + nomY + ' de ' + kmUn(kt) + ' km de travail, ' + kmUn(max) + ' km au plus (' + (nomY === 'Fractionné' ? '8' : '10') + ' % de ' + kmUn(vol) + ' km)');
    });
    return err;
  }

  // Proposition en attente de validation pour ce bloc : la dernière « brute ».
  const enAttente = (ctx, lundi) => (ctx.propositions || []).filter(x => x.bloc === lundi && x.statut === 'brute').sort((a, b) => (a.cree < b.cree ? 1 : -1))[0] || null;
  const statut = (id, s) => sb().from('propositions').update({ statut: s }).eq('id', id);
  // Raisons d'un refus des garde-fous, rangées sur la proposition (évolution 056) ; un échec d'écriture ne gêne rien.
  const noter = async (id, err) => { const { error } = await sb().from('propositions').update({ corrections: err.slice(0, 30).map(x => String(x).slice(0, 300)) }).eq('id', id); if (error) console.warn(error); };

  // Propositions rangées par cette page (autreCalcul ne les compte pas).
  const MIENNES = new Set();
  // Appel de la fonction ; rend { data } ou { erreur : message pour l'utilisateur } (epuise : le jour où l'IA revient, quand celle du mois est épuisée).
  async function appel(corps) {
    const { data, error } = await sb().functions.invoke('proposer-seances', { body: corps });
    if (!error) { if (data && data.id) MIENNES.add(data.id); return { data }; }
    let code = null, prochaine = null, corpsErreur = null;
    try { const j = corpsErreur = await error.context.json(); code = j.code; prochaine = j.prochaine; } catch (e) { /* réponse sans corps lisible */ }
    if (code === 'reserve') return { erreur: 'Réservé aux comptes pilotes pour l\'instant.' };
    if (code === 'questions') return { erreur: code, questions: corpsErreur.questions || [] }; // les trois questions d'une séance sont posées
    if (code === 'plafond') return { erreur: window.mrtUtilisationIA.epuisee(prochaine), epuise: window.mrtUtilisationIA.retour(prochaine) };
    console.warn(error);
    return { erreur: 'Proposition impossible pour l\'instant, réessaie plus tard.' };
  }

  // Une proposition : essai 1, garde-fous, essai 2 avec les corrections si besoin. opts.suite : bloc suivant d'un plan commencé, qui se termine même si
  // l'IA du mois s'épuise en route.
  async function proposer(ctx, lundi, motif, opts) {
    await completer(ctx);
    const cx = contexte(ctx, lundi, opts), m = motif || 'proposer', suite = opts && opts.suite ? { suite: true } : {};
    const r1 = await appel(Object.assign({ bloc: lundi, essai: 1, motif: m, contexte: cx }, suite));
    if (r1.erreur) return { message: r1.erreur, epuise: r1.epuise };
    normaliser(r1.data.reponse, lundi); ajuster(r1.data.reponse, ctx, lundi, opts);
    const e1 = gardeFous(r1.data.reponse, ctx, lundi, opts);
    if (!e1.length) return { id: r1.data.id, reponse: r1.data.reponse };
    const r2 = await appel(Object.assign({ bloc: lundi, essai: 2, motif: m, contexte: cx, corrections: e1 }, suite));
    if (r2.erreur) { await statut(r1.data.id, 'echec'); await noter(r1.data.id, e1); return { message: r2.erreur, epuise: r2.epuise }; }
    normaliser(r2.data.reponse, lundi); ajuster(r2.data.reponse, ctx, lundi, opts);
    const e2 = gardeFous(r2.data.reponse, ctx, lundi, opts);
    await noter(r1.data.id, e1);
    if (!e2.length) { await statut(r1.data.id, 'invalide'); return { id: r2.data.id, reponse: r2.data.reponse }; }
    await statut(r1.data.id, 'echec'); await statut(r2.data.id, 'echec'); await noter(r2.data.id, e2);
    console.warn('garde-fous', e2);
    return { message: 'Proposition impossible à vérifier, réessaie plus tard.', garde: true };
  }

  // Une proposition restée en attente (page quittée en route, essai 1 en cours de correction…) repasse les garde-fous avant d'être écrite
  // (Préparation 3.60, § 6) : refusée, elle passe en « échec » avec ses corrections, et le bloc est reproposé.
  async function verifier(ctx, prop, lundi) {
    await completer(ctx);
    normaliser(prop.reponse, lundi); ajuster(prop.reponse, ctx, lundi);
    const e = gardeFous(prop.reponse, ctx, lundi);
    if (!e.length) return true;
    await statut(prop.id, 'echec'); await noter(prop.id, e);
    return false;
  }
  // Séances de l'IA déjà acceptées, pas encore faites, dans ces semaines : une nouvelle acceptation les remplace (jamais celles saisies à la main, ni les faites).
  // lues : les séances relues dans la base ; ctx.seances dit celles qui attendent une réponse.
  const aRemplacer = (ctx, lundis, lues) => (lues || ctx.seances).filter(s => remplacable(s, ctx) && lundis.includes(lundiDe(s.date)));
  // Séances retenues : écrites avec leur origine (IA) ; la proposition passe en « acceptée ».
  // Lignes à écrire pour une proposition, dans ces semaines ; la semaine en cours sans aucune séance proposée (gardée par une mise à
  // jour, § 6) en est retirée et garde ses séances. Rend { lignes, lundis }.
  function lignesDe(prop, lundis) {
    if (prop.bloc || lundis[0]) normaliser(prop.reponse, prop.bloc || lundis[0]);
    const enCours = lundiDe(iso(new Date()));
    if (lundis.includes(enCours) && !seancesDe(prop.reponse).some(s => lundiDe(String(s.date)) === enCours)) lundis = lundis.filter(l => l !== enCours);
    const lignes = seancesDe(prop.reponse).filter(s => lundis.includes(lundiDe(s.date))).map(s => ({
      date: s.date, type: s.type, libelle: String(s.libelle).trim().slice(0, 100), duree_s: s.duree_min * 60,
      distance_km: Number(s.distance_km) > 0 ? Math.round(Number(s.distance_km) * 10) / 10 : null, denivele_m: Number(s.denivele_m) >= 1 && Number(s.denivele_m) < 10000 ? Math.round(Number(s.denivele_m)) : null, intensite: s.intensite, description: String(s.description || '').trim().slice(0, 800) || null, origine: 'ia', etat: 'acceptee', course: null }));
    return { lignes, lundis };
  }
  // Séances telles qu'elles seraient une fois la proposition écrite, sans rien écrire : une mise à jour propose ses blocs l'un après
  // l'autre sur ce plan à venir, puis n'écrit que si tous passent (§ 6 ; audit du plan, lot 4).
  function apercu(seances, prop, lundis) {
    const { lignes, lundis: ls } = lignesDe(prop, lundis), parti = new Set(aRemplacer({ seances }, ls).map(s => s.id));
    return seances.filter(s => !parti.has(s.id)).concat(lignes.map((l, k) => Object.assign({ id: 'apercu-' + prop.id + '-' + k, faite: false }, l)));
  }
  // Séances retenues : écrites avec leur origine (IA) ; la proposition passe en « acceptée ». Les nouvelles s'écrivent d'abord, les
  // anciennes partent ensuite (audit du plan, lot 4) : une écriture qui échoue laisse l'ancien plan en place, jamais des semaines vides.
  async function accepter(ctx, prop, lundis) {
    const { lignes, lundis: ls } = lignesDe(prop, lundis);
    lundis = ls;
    if (lignes.length) {
      // Les séances à remplacer sont relues dans la base juste avant : une autre page ou un autre appareil a pu en écrire (P11). Toutes les
      // colonnes que lit « remplacable » : sans date_prevue, une séance déplacée par le coureur partirait.
      const lire = async () => { const { data, error } = await sb().from('seances').select('id, date, faite, origine, date_prevue').eq('origine', 'ia').gte('date', lundis[0]); return { l: aRemplacer(ctx, lundis, data || []).map(s => s.id), error }; };
      const avant = await lire();
      if (avant.error) return avant.error;
      const { data, error } = await sb().from('seances').insert(lignes).select('id');
      if (error) return error;
      const miens = (data || []).map(x => x.id), m = new Set(miens);
      if (avant.l.length) { const { error: e } = await sb().from('seances').delete().in('id', avant.l); if (e) return e; }
      // Deux pages en même temps (P11) : chacune a pu écrire ces semaines. Relues après l'écriture, il n'en reste qu'une version : celle
      // dont le plus petit identifiant est le plus petit ; les deux pages font le même choix. Rien, si les siennes sont déjà parties.
      if (miens.length) {
        const apres = await lire(), autres = apres.l.filter(x => !m.has(x)), premier = l => l.slice().sort()[0];
        if (autres.length && apres.l.some(x => m.has(x))) { const { error: e } = await sb().from('seances').delete().in('id', premier(autres) < premier(miens) ? miens : autres); if (e) console.warn(e); }
      }
    }
    const { error } = await statut(prop.id, 'acceptee');
    return error || null;
  }
  // Séances de l'IA à venir, pas faites, tombées sur un jour interdit après coup (une course ajoutée, déplacée ou confirmée ; audit du
  // plan, lot 3) : jour de course, lendemain de course (sauf un Décrassage), jour de repos avant une course. Mon plan les retire.
  function horsJour(ctx) {
    const ps = P.planSaison(ctx), auj = iso(new Date());
    return ctx.seances.filter(s => remplacable(s, ctx) && s.date >= auj && (coursesDuJour(ctx, s.date).length
      || (coursesDuJour(ctx, addDays(s.date, -1)).length && !(s.type === 'run' && P.lireLibelle(s.libelle).nom === 'Décrassage'))
      || P.reperesDuJour(ps, s.date).some(r => r.type === 'repos')));
  }
  // Un calcul en cours ailleurs (autre onglet, autre appareil ; audit du plan, lot 4) : une proposition de moins de 90 secondes qui n'est
  // pas de cette page (un calcul en range une à chaque appel). Une seule page appelle l'IA à la fois ; les autres attendent.
  async function autreCalcul() {
    const { data, error } = await sb().from('propositions').select('id, cree').gte('cree', new Date(Date.now() - 90000).toISOString());
    if (error) { console.warn(error); return false; }
    // Une heure de création de plus de 5 minutes dans le futur (horloge de l'appareil en retard, donnée d'essai) ne compte pas.
    const max = new Date(Date.now() + 300000).toISOString();
    return (data || []).some(x => !MIENNES.has(x.id) && String(x.cree) <= max);
  }

  async function lirePropositions(ctx) {
    const { data, error } = await sb().from('propositions').select('id, cree, bloc, essai, statut, motif, reponse');
    if (error) console.warn(error);
    ctx.propositions = data || [];
  }

  // Réadaptation (lot 6b) : un commentaire enregistré sur une séance relance aussitôt une proposition pour le bloc qui commence
  // cette semaine, et ses séances s'écrivent ; la proposition en attente de ce bloc, s'il y en a une, est abandonnée.
  // ctx : { courses, seances, semaines, profil? } ; rend { message } (à montrer), { reserve } (compte non pilote : rien à dire) ou {}.
  async function readapter(ctx) {
    const c = Object.assign({}, ctx, { seances: ctx.seances || [], semaines: ctx.semaines || [], courses: ctx.courses || [] });
    if (c.profil === undefined) { const { data } = await sb().from('profil_entrainement').select('*'); c.profil = (data && data[0]) || null; }
    if (window.mrtProfil && window.mrtProfil.manquants(c.profil).length) return { message: 'Commentaire enregistré. Pour que MyRunTools réadapte le plan, complète Mon profil.' };
    await lirePropositions(c);
    const lundi = lundiDe(iso(new Date())), avant = enAttente(c, lundi);
    if (avant) await statut(avant.id, 'abandonnee');
    const r = await proposer(c, lundi, 'readaptation');
    if (r.message === 'Réservé aux comptes pilotes pour l\'instant.') return { reserve: true };
    if (r.message) return { message: r.message };
    // Les séances s'écrivent d'office (spécification Préparation, § 6) : celles de l'IA non faites du bloc sont remplacées.
    const err = await accepter(c, { id: r.id, reponse: r.reponse }, [0, 1, 2, 3].map(i => addDays(lundi, 7 * i)));
    return err ? { message: 'Enregistrement impossible pour l\'instant.' } : { id: r.id };
  }
  // Les durées sont en secondes dans la base ; la fonction IA parle en minutes (champ « duree_min » de ses échanges).
  const enMin = sec => (sec == null ? null : Math.round(sec / 60));
  // ----- Analyse d'une séance faite (fonction « proposer-seances », mode « analyse ») -----
  // La prochaine course confirmée à partir d'un jour, sans son nom ; le profil utile et la blessure en cours : pour une analyse comme pour un bilan.
  function prochaineCourse(ctx, jour) {
    const c = ctx.courses.filter(x => x.statut === 'confirmee' && x.etat === 'a_venir' && x.date >= jour).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    return c ? { role: ROLES[P.roleDe(c)] || c.role, format: c.formatLibelle || c.format, distance_km: c.distance != null ? Number(c.distance) : null,
      dplus_m: c.dplus != null ? Number(c.dplus) : null, jours_restants: Math.round((parse(c.date) - parse(jour)) / 864e5) } : null;
  }
  const profilUtile = pr => ({
    profil: pr ? { niveau: (window.mrtProfil && window.mrtProfil.libelleDe('niveau', pr.niveau)) || null,
      points_fragiles: pr.fragiles || null } : null,
    blessure_en_cours: pr && pr.blessure ? { description: pr.blessure, depuis: pr.blessure_debut || null } : null
  });
  // Contexte : la fiche de la séance et le retour de l'utilisateur (effort, sensations, douleur, commentaire), la phase du plan, la prochaine
  // course (sans son nom), le profil utile et les séances des 4 semaines d'avant avec leur retour. Rien n'est rangé dans « propositions ».
  // La fréquence cardiaque : ce que la fenêtre de la séance affiche (zone visée, résultat ; § 5.7), jamais la FC max ni la FC de repos.
  function contexteAnalyse(ctx, s, pr) {
    ctx = sansStrava(ctx);
    if (window.mrtPourIA) s = window.mrtPourIA.seances([s])[0] || Object.assign({}, s, { duree_s: null, distance_km: null, denivele_m: null });
    const ps = P.planSaison(ctx), x = P.phaseDe(ps, lundiDe(s.date)), l = P.lireLibelle(s.libelle);
    const fiche = Object.assign({ date: s.date, jour: NOMS_JOURS[parse(s.date).getDay()], type: TYPES[s.type] || s.type, nom: l.nom, detail: l.detail || null,
      duree_min: enMin(s.duree_s), distance_km: s.distance_km == null ? null : Number(s.distance_km), denivele_m: s.denivele_m == null ? null : Number(s.denivele_m),
      intensite_prevue: s.intensite ? P.INTENSITES[s.intensite] : null, description: s.description || null },
      s.type === 'run' && s.origine === 'ia' && P.allure(s.duree_s, Number(s.distance_km)) ? { allure_moyenne_prevue: P.allure(s.duree_s, Number(s.distance_km)) } : {}, realise(s), retour(Object.assign({}, s, { commentaire: s.commentaire })));
    const historique = vuesDuPlan(ctx).filter(y => y.id !== s.id && y.date >= addDays(s.date, -28) && y.date < s.date).sort((a, b) => (a.date < b.date ? -1 : 1))
      .map(y => Object.assign({ date: y.date, type: y.type, libelle: y.libelle, duree_min: enMin(y.duree_s), distance_km: y.distance_km == null ? null : Number(y.distance_km),
        intensite: y.intensite || null, faite: !!y.faite }, y.faite ? Object.assign(realise(y), retour(y)) : {}));
    const fc = window.mrtFC ? window.mrtFC.pourSeance(s, ctx.fc) : null;
    return {
      aujourd_hui: iso(new Date()), seance: fiche, ...(fc ? { frequence_cardiaque: fc } : {}),
      phase_du_plan: x ? NOM_PHASE[x.phase] : 'Entretien',
      prochaine_course: prochaineCourse(ctx, s.date),
      ...profilUtile(pr),
      historique
    };
  }
  // Le plan de la page, avec le profil d'entraînement lu s'il manque, et la FC max et la FC de repos (fc-seance.js), d'où viennent les zones.
  async function complet(ctx) {
    const c = Object.assign({ courses: [], seances: [], semaines: [] }, ctx);
    if (c.profil === undefined) { const { data } = await sb().from('profil_entrainement').select('*'); c.profil = (data && data[0]) || null; }
    c.fc = window.mrtFC ? await window.mrtFC.lire() : null;
    return c;
  }
  // Rend { analyse, avis, adapter, questions } (les textes et les questions suggérées sont rangés sur la séance), { reserve } (sport qui ne part pas à l'IA : rien à dire) ou { message }.
  async function analyser(ctx, s) {
    // Autre sport reçu de Strava (vélo, renforcement…) : il ne part pas à l'IA (Connexion Strava, § 7) ; l'analyse n'est pas proposée non plus.
    if (window.mrtPourIA && window.mrtPourIA.horsIA && window.mrtPourIA.horsIA(s)) return { reserve: true };
    const c = await complet(ctx);
    const r = await appel({ mode: 'analyse', contexte: contexteAnalyse(c, s, c.profil) });
    if (r.epuise || /^Réservé/.test(r.erreur || '')) return { message: r.erreur }; // demandée par le coureur : la raison est dite
    if (r.erreur) { console.warn('analyse : ' + r.erreur); return { message: 'Analyse impossible pour l\'instant, réessaie plus tard.' }; }
    const texte = String((r.data && r.data.analyse) || '').trim();
    if (!texte) { console.warn('analyse : réponse sans texte', r.data); return { message: 'Analyse impossible pour l\'instant, réessaie plus tard.' }; }
    const { error } = await sb().from('seances').update({ analyse_ia: texte }).eq('id', s.id);
    if (error) console.warn('analyse non rangée (évolution 041 passée ?)', error);
    // « L'avis du coach » (71), écrit à part : sans sa colonne (évolution 080), l'analyse se range quand même ; une analyse refaite sans avis efface l'ancien.
    const avis = String(r.data.avis || '').trim();
    if (avis || s.avis_ia) { const x = await sb().from('seances').update({ avis_ia: avis || null }).eq('id', s.id); if (x.error) console.warn('avis non rangé (évolution 080 passée ?)', x.error); }
    // Les questions suggérées s'écrivent à part : sans leur colonne (évolution 077), l'analyse se range quand même.
    const questions = (Array.isArray(r.data.questions) ? r.data.questions : []).map(String).slice(0, 3);
    if (s.questions_ia !== undefined) { const x = await sb().from('seances').update({ questions_suggerees: questions }).eq('id', s.id); if (x.error) console.warn(x.error); }
    return { analyse: texte, avis, adapter: r.data.adapter === true, questions };
  }
  // ----- Question sur l'analyse d'une séance (mode « question » ; spécification Préparation, § 5.5, 63 à 69) -----
  // La fonction lit l'analyse et les échanges dans la base et y range la réponse. Rend { questions, adapter } ou { message }.
  async function demander(ctx, s, question) {
    const c = await complet(ctx);
    const r = await appel({ mode: 'question', seance: s.id, question, contexte: contexteAnalyse(c, s, c.profil) });
    if (!r.erreur && Array.isArray((r.data || {}).questions)) return { questions: r.data.questions, adapter: r.data.adapter === true };
    // Les trois sont déjà posées (depuis une autre page) : elles s'affichent, sans message.
    if (r.questions) return { questions: r.questions, adapter: false };
    if (r.epuise || /^Réservé/.test(r.erreur || '')) return { message: r.erreur };
    return { message: 'Réponse impossible pour l\'instant, réessaie plus tard.' };
  }
  // ----- « Adapter ma semaine » (§ 5.6) -----
  // Les séances de l'IA à venir d'une semaine, que sa demande peut changer : ni faites, ni saisies, ni déplacées par le coureur.
  const aAdapter = (ctx, lundi) => { const auj = iso(new Date()); return (ctx.seances || []).filter(s => s.date >= auj && lundiDe(s.date) === lundi && remplacable(s, ctx)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)); };
  const INTENSITE = { facile: 1, moderee: 2, intense: 3 };
  const DUREE_MINI = 15; // une séance adaptée dure 15 min au moins
  // Ce que l'IA reçoit : la demande, la semaine, ses séances à venir numérotées, celles déjà faites, les 14 derniers jours, le profil.
  function contexteSemaine(ctx, lundi, demande) {
    const c = contexte(ctx, lundi), w = c.semaines[0], avant = adaptee(ctx, lundi);
    const fiche = s => ({ date: s.date, jour: NOMS_JOURS[parse(s.date).getDay()], type: s.type, libelle: s.libelle, duree_min: enMin(s.duree_s), distance_km: s.distance_km == null ? 0 : Number(s.distance_km), denivele_m: Number(s.denivele_m) || 0, intensite: s.intensite || 'facile' });
    return Object.assign({ aujourd_hui: c.aujourd_hui, demande }, avant ? { demande_precedente_pour_cette_semaine: avant.demande } : {}, {
      semaine: { lundi, phase: w.phase, jours: w.jours },
      seances_a_adapter: aAdapter(ctx, lundi).map((s, k) => Object.assign({ numero: k + 1 }, fiche(s), { description: s.description || null }, s.commentaire ? { commentaire: s.commentaire } : {})),
      deja_passees: vuesDuPlan(sansStrava(ctx)).filter(s => lundiDe(s.date) === lundi && (s.faite || s.date < c.aujourd_hui)).map(s => Object.assign(fiche(s), { faite: !!s.faite }, realise(s), retour(s))),
      quatorze_derniers_jours: c.historique.filter(s => s.date >= addDays(lundi, -14)),
      objectif_de_saison: c.objectif_de_saison && { date: c.objectif_de_saison.date, format: c.objectif_de_saison.format, distance_km: c.objectif_de_saison.distance_km },
      allures: c.allures, temps_disponible: c.temps_disponible, blessure_en_cours: c.blessure_en_cours, courses_courues: c.courses_courues,
      profil: { niveau: c.profil.niveau, jours_possibles_course: c.profil.jours_possibles_course, jours_possibles_renforcement: c.profil.jours_possibles_renforcement, repere_allure: c.profil.repere_allure, points_fragiles: c.profil.points_fragiles }
    });
  }
  // La réponse, séance par séance : [{ s, action, apres }] (apres : la séance changée, telle qu'elle s'écrira), les jours ouverts et l'explication. Le site
  // tient lui-même les plafonds : une séance changée n'est ni plus longue ni avec plus de D+ que celle qu'elle remplace ; sans différence, elle est gardée.
  function lireSemaine(ctx, lundi, r) {
    normaliser(r, lundi);
    const l = aAdapter(ctx, lundi), auj = iso(new Date()), fin = addDays(lundi, 6), parNumero = n => (Array.isArray(r.seances) ? r.seances : []).filter(x => Number(x.numero) === n);
    const ouverts = [...new Set((Array.isArray(r.jours_ouverts) ? r.jours_ouverts : []).map(String))].filter(j => /^\d{4}-\d\d-\d\d$/.test(j) && j >= auj && j >= lundi && j <= fin && possiblesDe(ctx, j).length < 2);
    const lignes = l.map((s, k) => {
      const d = parNumero(k + 1), x = d[0];
      if (d.length !== 1 || !['garder', 'changer', 'retirer'].includes(x.action)) return { s, action: null };
      if (x.action !== 'changer') return { s, action: x.action };
      const D = Math.round(s.duree_s / 60) || Infinity, km0 = Number(s.distance_km) || 0, demandee = Number(x.duree_min) || 0, duree = Math.min(D, Math.round(demandee));
      const km = km0 ? Math.round(Math.min(km0, (Number(x.distance_km) || 0) * (demandee > duree ? duree / demandee : 1)) * 10) / 10 : 0;
      const apres = { date: String(x.date || ''), type: s.type, libelle: String(x.libelle || '').trim(), duree_s: duree * 60, distance_km: km > 0 ? km : null, denivele_m: Math.min(Number(s.denivele_m) || 0, Math.round(Number(x.denivele_m) || 0)) || null,
        intensite: x.intensite, description: String(x.description || '').trim() || null };
      const meme = apres.date === s.date && apres.libelle === s.libelle && apres.duree_s === s.duree_s && (apres.distance_km || 0) === km0 && (apres.denivele_m || 0) === (Number(s.denivele_m) || 0) && apres.intensite === s.intensite;
      return meme ? { s, action: 'garder' } : { s, action: 'changer', apres };
    });
    return { lundi, lignes, ouverts, explication: String(r.explication || '').trim() };
  }
  // Garde-fous d'une semaine adaptée : une décision par séance ; chaque séance changée garde les règles du jour (§ 6), reste de même nature et pas plus
  // intense ; une séance de course par jour, jamais deux jours durs de suite de son fait. Restée à son jour, elle n'est pas jugée sur une règle que la séance
  // d'avant ne tenait déjà pas : la raccourcir ne fait rien de pire. Rend les règles non respectées.
  function gardeFousSemaine(ctx, p) {
    const err = [], ps = P.planSaison(ctx), auj = iso(new Date()), fin = addDays(p.lundi, 6), dS = Number((ctx.profil || {}).duree_max_semaine_min) || Infinity, changees = new Set();
    p.lignes.forEach(({ s, action, apres: x }, k) => {
      const qui = 'séance n° ' + (k + 1) + ' (' + s.libelle + ')';
      if (!action) return err.push(qui + ' : une décision, et une seule (garder, changer ou retirer)');
      if (action !== 'changer') return;
      changees.add(x);
      if (!/^\d{4}-\d\d-\d\d$/.test(x.date) || x.date < p.lundi || x.date > fin) return err.push(qui + ' : date hors de la semaine (' + p.lundi + ' au ' + fin + ')');
      const quand = longue(x.date), nom = P.lireLibelle(x.libelle).nom, avant = P.lireLibelle(s.libelle).nom, noms = P.nomsDuType(s.type).map(y => y.nom);
      if (x.date < auj) err.push(quand + ' : jour passé, aucune séance');
      if (!x.libelle || x.libelle.length > 100 || !noms.includes(nom)) err.push(quand + ' : le libellé doit commencer par un nom de la liste (' + noms.join(', ') + '), 100 caractères au plus');
      if (!x.description || x.description.length > 800) err.push(quand + ' : description vide ou de plus de 800 caractères');
      if (!(x.duree_s >= DUREE_MINI * 60)) err.push(quand + ' : séance de moins de ' + DUREE_MINI + ' min, retire-la plutôt');
      if (!INTENSITE[x.intensite] || INTENSITE[x.intensite] > (INTENSITE[s.intensite] || 1)) err.push(quand + ' : plus intense que la séance qu\'elle remplace (' + s.libelle + ')');
      if (nom === 'Sortie longue' && avant !== 'Sortie longue') err.push(quand + ' : une autre séance ne devient pas une sortie longue');
      if (s.type === 'run' && nom !== 'Sortie longue' && avant === 'Sortie longue' && x.duree_s > dS * 60) err.push(quand + ' : séance de ' + x.duree_s / 60 + ' min, ' + dS + ' min au plus (temps disponible)');
      const duJour = y => fautesDuJour(ctx, ps, Object.assign({}, y, { duree_min: y.duree_s / 60 }), quand, p.ouverts.concat(s.date)), deja = x.date === s.date ? duJour(s) : [];
      duJour(x).filter(y => !deja.includes(y)).forEach(y => err.push(y));
    });
    const adaptees = new Set(p.lignes.map(x => x.s.id)), sem = p.lignes.filter(x => x.action === 'garder' || x.action === 'changer').map(x => x.apres || x.s)
      .concat(ctx.seances.filter(s => !adaptees.has(s.id) && (s.faite || s.date >= auj) && s.date >= addDays(p.lundi, -1) && s.date <= addDays(fin, 1)));
    [...changees].filter(x => x.type === 'run' && sem.some(y => y !== x && y.type === 'run' && y.date === x.date)).forEach(x => err.push(longue(x.date) + ' : une autre séance de course ce jour-là, une au plus'));
    const dure = x => x.type === 'run' && ['moderee', 'intense'].includes((x.faite ? P.reel(x).intensite : null) || x.intensite);
    const etaitDure = x => p.lignes.some(l => l.apres === x && l.s.date === x.date && dure(l.s));
    [...changees].filter(x => dure(x) && !etaitDure(x)).forEach(x => { const v = sem.find(y => y !== x && dure(y) && (y.date === addDays(x.date, -1) || y.date === addDays(x.date, 1))); if (v) err.push([x.date, v.date].sort().map(longue).join(' et ') + ' : deux séances modérées ou intenses de suite'); });
    return [...new Set(err)];
  }
  // Demande l'adaptation, la vérifie, la refait une fois si besoin ; rien n'est écrit. Rend { lundi, demande, lignes, ouverts, explication } ou { message }.
  async function proposerSemaine(ctx, lundi, demande) {
    if (ctx.profil === undefined) { const { data } = await sb().from('profil_entrainement').select('*'); ctx.profil = (data && data[0]) || null; }
    await completer(ctx);
    if (await autreCalcul()) return { message: 'Ton plan est en cours de mise à jour (autre onglet ou autre appareil) : reviens dans une minute.' };
    const cx = contexteSemaine(ctx, lundi, demande);
    let corrections = null;
    for (const essai of [1, 2]) {
      const r = await appel(Object.assign({ mode: 'semaine', essai, contexte: cx }, corrections ? { corrections } : {}));
      if (r.epuise || /^Réservé/.test(r.erreur || '')) return { message: r.erreur };
      if (r.erreur || !(r.data || {}).reponse) return { message: 'Adaptation impossible pour l\'instant, réessaie plus tard.' };
      const p = Object.assign(lireSemaine(ctx, lundi, r.data.reponse), { demande });
      corrections = gardeFousSemaine(ctx, p);
      if (!corrections.length) return p;
      console.warn('garde-fous', corrections);
    }
    return { message: 'Adaptation impossible à vérifier : ta semaine reste telle quelle. Réessaie en précisant ce qui change.' };
  }
  // « Remplacer » : les séances changées s'écrivent, puis celles d'avant et les retirées partent (comme « accepter »). Relues juste avant : une séance faite,
  // déplacée ou refaite entre-temps arrête tout. La demande est gardée avec la semaine, pour un plan refait plus tard. Rend {} ou { message }.
  async function ecrireSemaine(ctx, p) {
    const touchees = p.lignes.filter(x => x.action !== 'garder'), ids = touchees.map(x => x.s.id), PANNE = { message: 'Enregistrement impossible pour l\'instant.' };
    if (!ids.length) return {};
    const lues = await sb().from('seances').select('id, date, faite, date_prevue').in('id', ids);
    if (lues.error) { console.warn(lues.error); return PANNE; }
    if (touchees.some(({ s }) => { const x = (lues.data || []).find(y => y.id === s.id); return !x || x.faite || x.date_prevue || x.date !== s.date; })) return { message: 'Ta semaine a changé entre-temps : recommence depuis la page à jour.' };
    const lignes = touchees.filter(x => x.apres).map(({ s, apres }) => Object.assign({}, apres, { commentaire: s.commentaire || null, origine: 'ia', etat: 'acceptee', course: null }));
    const ecrites = lignes.length ? await sb().from('seances').insert(lignes).select('id') : { data: [] };
    if (ecrites.error) { console.warn(ecrites.error); return PANNE; }
    const { error } = await sb().from('seances').delete().in('id', ids);
    if (error) { // les anciennes sont restées : les nouvelles repartent, la semaine reste telle quelle
      console.warn(error);
      if (ecrites.data.length) await sb().from('seances').delete().in('id', ecrites.data.map(x => x.id));
      return PANNE;
    }
    const avant = adaptee(ctx, p.lundi), deux = avant ? avant.demande + ' ; ' + p.demande : '', jours = new Set(touchees.filter(x => x.apres).map(x => x.apres.date));
    const ligne = { lundi: p.lundi, demande: deux && deux.length <= 200 ? deux : p.demande, jours_ouverts: [...new Set(((avant && avant.jours_ouverts) || []).concat(p.ouverts.filter(j => jours.has(j))))] };
    const memoire = await sb().from('semaines_adaptees').upsert(ligne, { onConflict: 'utilisateur,lundi' });
    if (memoire.error) console.warn('demande non gardée (évolution 078 passée ?)', memoire.error);
    ctx.adaptees = (ctx.adaptees || []).filter(x => x.lundi !== p.lundi).concat([ligne]);
    return {};
  }
  // Historique (élément 10) : une ligne par proposition (la reprise d'une proposition refusée par les garde-fous n'en fait qu'une).
  const MOTIFS = { proposer: 'Proposer', refaire: 'Refaire', readaptation: 'Réadaptation' };
  const STATUTS = { brute: 'En attente', acceptee: 'Acceptée', abandonnee: 'Abandonnée', echec: 'Impossible à vérifier' };
  const historique = ctx => (ctx.propositions || []).filter(x => x.statut !== 'invalide' && !(x.statut === 'echec' && x.essai === 2)).sort((a, b) => (a.cree < b.cree ? 1 : -1));

  // Pour le bilan d'une course courue (bilan-course.js) : l'appel de la fonction, le profil lu s'il manque, le retour du coureur en mots, la prochaine course.
  window.mrtSeancesIA = { appel, complet, retour, prochaineCourse, profilUtile, aAdapter, proposerSemaine, ecrireSemaine, lireSemaine, gardeFousSemaine, verifier, ajuster, horsJour, apercu, autreCalcul, qualiteMax, semaineDuTest, estTest, TEST, semaineType, doses, plafondTravail, construction, normaliser, analyser, demander, readapter, historique, MOTIFS, STATUTS, seancesDe, recommandationDe, contexte, gardeFous, enAttente, proposer, accepter, aRemplacer, abandonner: prop => statut(prop.id, 'abandonnee'), lirePropositions };
})();
