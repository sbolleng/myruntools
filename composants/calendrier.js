// ===== Calendrier : vues Année, Mois et Semaine =====
//
// docs/module-calendrier-specification.md, § 2 à 4. renderCalendrier(élément, ctx) dessine l'une des trois vues, choisie
// dans le menu « Périodicité » et lue dans l'adresse : #semaines=AAAA-MM-JJ (par défaut : la semaine en cours), #mois=AAAA-MM
// et #annee=AAAA-MM (sans date : le mois en cours) ; le bouton retour du navigateur ramène à la vue d'avant.
// Le bouton « Plan », commun aux trois vues et retenu sur l'appareil (éteint par défaut), ajoute la préparation : barres
// aux couleurs des phases (Année), fond des jours à la couleur de la phase de la semaine (Mois, Semaine).
// Une course touchée ouvre sa page (une course courue : son résultat).
// Séances (case « faite », « + », fenêtre) : preparation.js.
//   ctx.courses, ctx.seances, ctx.semaines, ctx.lectureSeule, ctx.relire() : voir preparation.js.
(function () {
  const P = window.mrtPreparation;
  const { MOIS, JOURS, PHASES, NOM_PHASE, TYPES, iso, parse, addDays, lundiDe, longue, esc, aPlan, visibles, planSaison, phaseDe, lienCourse } = P;
  const { MOIS_LONG } = window.mrtFormat;
  // Choix du menu « Périodicité » : [vue, nom, durée de l'Année en mois].
  const VUES = [['semaines', 'Semaine'], ['mois', 'Mois'], ['annee', '3 mois', '3'], ['annee', '6 mois', '6'], ['annee', 'Année', '12']];
  const CHEVRON = '<svg class="cal-menu-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ----- Réglages retenus sur l'appareil (à défaut de stockage, le temps de la visite) -----
  const visite = {};
  const lire = (cle, ok, defaut) => {
    let v = visite[cle];
    if (v === undefined) try { v = localStorage.getItem(cle); } catch (e) { /* stockage indisponible */ }
    return ok(v) ? v : defaut;
  };
  const ranger = (cle, v) => { visite[cle] = v; try { localStorage.setItem(cle, v); } catch (e) { /* stockage indisponible */ } };
  const phasesVisibles = () => lire('mrt-calendrier-phases', v => v === '1' || v === '0', '0') === '1';
  const legendeVisible = () => lire('mrt-calendrier-legende', v => v === '1' || v === '0', '0') === '1';
  const INITIALE = ['D', 'L', 'M', 'M', 'J', 'V', 'S']; // initiale du jour, de dimanche à samedi (3 et 6 mois)
  const PERIODES = ['3', '6', '12'];
  const periode = () => Number(lire('mrt-calendrier-mois', v => PERIODES.includes(v), '6'));

  // ----- Dates -----
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const moisCourant = () => iso(new Date()).slice(0, 7);
  const decaler = (m, n) => { const [y, mm] = m.split('-').map(Number); return iso(new Date(y, mm - 1 + n, 1)).slice(0, 7); }; // « AAAA-MM » ± n mois
  const an = m => Number(m.slice(0, 4)), rang = m => Number(m.slice(5, 7)) - 1;
  const couleur = c => (c.courue ? 'courue' : 'c-' + c.famille + (c.validee ? '-v' : '-n'));

  // Contenus d'une case (Mois, Semaine, et la grille de la page Préparation) : course, rendez-vous clé, séance (case « faite »,
  // libellé qui ouvre sa fenêtre), « + ».
  function contenus(ctx) {
    const rdvDuJour = jour => ctx.courses.filter(c => aPlan(c) && c.ouverture_inscriptions === jour);
    // Course, rendez-vous clé (ouverture des inscriptions), séance (case « faite », libellé qui ouvre sa fenêtre), « + ».
    const rdvHtml = (c, court) => '<a class="cal-v-rdv" href="' + lienCourse(c.id) + '"><svg class="cal-v-losange" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0.8L9.2 5 5 9.2 0.8 5z" fill="currentColor"/></svg>Ouverture des inscriptions · ' + esc(c.course) + '</a>';
    // La séance : glissable (ordinateur), son type, son libellé, puis durée et distance ; un point à la couleur de son intensité ;
    // un picto quand elle a un commentaire (jamais sur le site partagé : le retour sur une séance n'est pas partagé).
    // Un nombre et son unité ne se coupent jamais en fin de ligne (« 49 m D+ ») ; la ligne se coupe après un « · ».
    const SEP = '\u00a0· ';
    const valeurs = (sec, km, dplus) => [sec ? window.mrtFormat.duree(sec) : '', Number(km) > 0 ? String(km).replace('.', ',') + '\u00a0km' : '', Number(dplus) > 0 ? window.mrtFormat.nombre(dplus) + '\u00a0m\u00a0D+' : ''].filter(Boolean);
    const detail = s => { const r = P.reel(s); return valeurs(r.duree_s, r.distance_km, r.denivele_m).join(SEP); };
    // (38) Le prévu d'une séance faite avec un réalisé (pas une séance hors plan), s'il en diffère : sur sa propre ligne (Mes stats, § 6.1, 47).
    const prevuCarte = s => {
      if (!s.faite || s.origine === 'import' || ![s.duree_reelle_s, s.distance_reelle_km, s.denivele_reel_m].some(v => v != null)) return '';
      const prevu = valeurs(s.duree_s, s.distance_km, s.denivele_m).join(SEP);
      return prevu && prevu !== detail(s) ? 'prévu ' + prevu : '';
    };
    const COMMENTAIRE = '<svg class="cal-v-com" viewBox="0 0 16 16" aria-label="Commentaire" role="img"><path d="M3 3.5h10v7H7l-3 2.5v-2.5H3z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    // Carte d'une course (vue Semaine) : la forme d'une carte de séance, sa couleur en plus ; le nom, puis l'heure de départ (courue : son temps), la distance et le D+.
    const courseHtml = c => {
      const o = ctx.courses.find(x => x.id === c.id) || {}, courue = o.etat === 'courue';
      const det = [courue ? (o.dnf ? 'DNF' : '') : o.heure && !o.date_approx ? window.mrtFormat.heure(o.heure) : ''].concat(valeurs(courue && !o.dnf ? Number(o.temps) : 0, o.distance, o.dplus)).filter(Boolean).join(SEP);
      return '<a class="cal-carte cal-v-course ' + couleur(c) + '" href="' + lienCourse(c.id) + '"><span class="cal-carte-txt"><span class="cal-carte-nom"><span>' + esc(c.nom) + '</span></span>' +
        (det ? '<span class="cal-carte-det">' + esc(det) + '</span>' : '') + '</span></a>';
    };
    // Intensité : trois traits (comme un signal), un, deux ou trois allumés, du gris au rouge en passant par l'orange ; rien sans intensité.
    const traitsHtml = P.traits;
    const plusHtml = jour => (!ctx.lectureSeule ? '<button type="button" class="mrt-rond is-petit cal-v-plus" data-ajout="' + jour + '" aria-label="Ajouter une séance le ' + longue(jour) + '">' + window.mrtIcone.plus + '</button>' : '');
    // Carte d'une séance (vue Semaine du Calendrier) : liseré à gauche (type de séance, P.lisere), traits de l'intensité et nom entier (le libellé avant « : »),
    // puis durée, distance, D+ et picto du commentaire, le prévu dessous ; la case « faite » à droite ; toucher la carte ouvre sa fenêtre.
    const carteHtml = s => {
      const lib = String(s.libelle || ''), l = P.lireLibelle(lib), type = TYPES[s.type] || ''; // l.nom : nom de la liste (un ancien nom reconnu prend le nouveau)
      // Le type ne s'écrit que s'il apprend quelque chose : ni pour un nom de la liste (« Seuil » se court), ni quand le nom le dit déjà.
      const dit = (l.def && (l.def.type || 'run') === s.type) || lib.toLowerCase().startsWith(type.toLowerCase());
      // Séance hors plan importée (48) : bord en pointillés, ni traits d'intensité ; « Strava · hors plan » (49) sur la seconde ligne.
      const hors = s.origine === 'import';
      const ligne1 = [hors || dit ? '' : type, detail(s)].filter(Boolean).join(SEP), ligne2 = hors ? 'Strava' + SEP + 'hors plan' : prevuCarte(s), com = s.commentaire && !ctx.lectureSeule ? COMMENTAIRE : '';
      return '<div class="cal-carte ' + P.lisere(s) + (s.faite ? ' faite' : '') + (hors ? ' is-hors-plan' : '') + '"' + (!ctx.lectureSeule ? (P.deplacable(s) ? ' draggable="true" data-drag="' + esc(s.id) + '"' : '') + ' data-carte="' + esc(s.id) + '"' : '') + '>' +
        (!ctx.lectureSeule ? '<button type="button" class="cal-carte-txt mrt-zone" data-edit="' + esc(s.id) + '" title="' + esc(lib) + (s.intensite ? ' · ' + (P.INTENSITES[s.intensite] || '') : '') + '">' : '<span class="cal-carte-txt" title="' + esc(lib) + '">') +
        '<span class="cal-carte-nom">' + (hors ? '' : traitsHtml(s.intensite)) + '<span>' + esc(hors ? lib : l.nom) + '</span></span>' +
        (ligne1 || com ? '<span class="cal-carte-det">' + esc(ligne1) + com + '</span>' : '') + (ligne2 ? '<span class="cal-carte-det cal-carte-prevu">' + esc(ligne2) + '</span>' : '') +
        (!ctx.lectureSeule ? '</button>' : '</span>') + // « Faite » : la case seule le dit (aria-label), sans libellé à côté
        '<label class="mrt-coche">' + '<input type="checkbox" data-fait="' + esc(s.id) + '"' + (s.faite ? ' checked' : '') + (!ctx.lectureSeule ? '' : ' disabled') + ' aria-label="Faite"></label></div>' +
        (window.mrtAssociation ? window.mrtAssociation.ligneHtml(ctx, s) : ''); // question d'association (Mes stats, § 6.1, 40 et 45)
    };
    return { rdvDuJour, rdvHtml, courseHtml, plusHtml, carteHtml, detail };
  }

  // Total d'une période (une semaine, un mois ; Calendrier, Mon plan) : séances et km, sans la durée ; « fait sur prévu » pour la période
  // en cours et les passées, le prévu seul pour une période à venir ; vide sans séance. Les propositions de l'IA en attente ne comptent pas.
  const km = x => String(Math.round(x * 10) / 10).replace('.', ',');
  function totalPeriode(ctx, de, a, avenir) {
    const ss = (ctx.seances || []).filter(s => s.date >= de && s.date <= a && s.etat !== 'proposee');
    if (!ss.length) return '';
    const somme = (l, f) => l.reduce((t, s) => t + (Number(f(s)) || 0), 0), faites = ss.filter(s => s.faite);
    const prevu = { n: ss.length, km: somme(ss, s => s.distance_km) }, fait = { n: faites.length, km: somme(faites, s => P.reel(s).distance_km) };
    const seances = n => n + (n > 1 ? ' séances' : ' séance');
    if (avenir) return [seances(prevu.n), prevu.km ? km(prevu.km) + ' km' : ''].filter(Boolean).join(' · ');
    return [fait.n + '/' + seances(prevu.n), prevu.km ? km(fait.km) + '/' + km(prevu.km) + ' km' : ''].filter(Boolean).join(' · ');
  }
  const totalSemaine = (ctx, lundi) => totalPeriode(ctx, lundi, addDays(lundi, 6), lundi > lundiDe(iso(new Date())));
  const totalMois = (ctx, m) => totalPeriode(ctx, m + '-01', iso(new Date(an(m), rang(m) + 1, 0)), m + '-01' > iso(new Date()));
  window.mrtTotalSemaine = totalSemaine;
  // Fond de phase d'un jour : les jours de récupération en Récupération, les autres à la phase de leur semaine ; l'Entretien n'en a pas.
  const fondDuJour = (ps, jour) => { const p = ps && P.phaseDuJour(ps, jour); return p && p !== 'entretien' ? p : null; };
  // Place d'une semaine dans le plan de saison : « Semaine 3 sur 16 · Base » (la phase dans sa couleur) ; hors saison, la phase seule
  // (Entretien, Récupération) ; rien après le dernier Objectif.
  function semaineDuPlan(ps, lundi) {
    const x = ps && phaseDe(ps, lundi);
    if (!x) return '';
    const phase = '<span class="cal-ph-nom ph-' + x.phase + '">' + NOM_PHASE[x.phase] + '</span>';
    return x.saison ? 'Semaine ' + x.n + ' sur ' + x.saison.semaines.length + ' · ' + phase : phase;
  }
  window.mrtSemaineDuPlan = semaineDuPlan;
  // ----- Mois et export (spécification du Calendrier, § 4.5 et 4.6) : une ligne par semaine, son libellé à gauche (place dans
  // le plan, date du lundi, total), une colonne par jour ; chaque séance en carte à liseré (couleur du type de séance : Sortie longue,
  // Seuil, Fractionné, Côtes, Renforcement ; neutre sinon), les trois traits de l'intensité devant la mesure en gras (distance, sinon durée),
  // le nom dessous ; un jour vide reste vide. Pas de légende des liserés.
  // opts.mois : rang du mois (jours voisins atténués) ; opts.phases : fond de phase ; opts.impression : sans « + » ni lien (export).
  const dureeTxt = sec => window.mrtFormat.duree(sec);
  // Nom court d'une séance (Mois sur téléphone) : celui de la liste (EF, SL, Décr., Seuil…) ; un nom libre : celui de son sport,
  // « Autre » pour la course à pied (« Course » ferait croire à une compétition). Expliqués dans la légende.
  const nomCourt = (s, l) => (l.def ? l.abr : s.type === 'run' ? 'Autre' : (P.AUTRES.find(x => x.type === s.type) || { abr: l.nom }).abr);
  function carteV2(ctx, s, imp) {
    const l = P.lireLibelle(s.libelle), r = P.reel(s), ecr = !ctx.lectureSeule && !imp, tr = P.traits(s.intensite);
    const mesure = Number(r.distance_km) > 0 ? km(Number(r.distance_km)) + ' km' : Number(r.duree_s) > 0 ? dureeTxt(Number(r.duree_s)) : '';
    // D+ prévu (ou réalisé) devant le détail : « 850 m D+ · 26 km vallonnés ».
    const det = [Number(r.denivele_m) > 0 ? window.mrtFormat.nombre(r.denivele_m) + ' m D+' : '', l.detail || ''].filter(Boolean).join(' · ');
    // Première ligne : traits et mesure, la case « faite » à côté ; le nom dessous, sur toute la largeur.
    // Téléphone : la mesure est masquée, les traits passent devant le nom court (copie muette).
    const noms = '<span class="n-long">' + esc(l.nom) + '</span><span class="n-court">' + esc(nomCourt(s, l)) + '</span>';
    const lignes = '<b class="cal-m2-mes">' + (tr + mesure || '&nbsp;') + '</b><span class="cal-m2-nom">' + (tr ? '<span class="cal-m2-int-tel" aria-hidden="true">' + tr + '</span>' : '') + noms + '</span>' +
      (det ? '<small class="cal-m2-det">' + esc(det) + '</small>' : '');
    return '<div class="cal-m2-se ' + P.lisere(s) + (s.faite ? ' faite' : '') + '"' + (ecr && P.deplacable(s) ? ' draggable="true" data-drag="' + esc(s.id) + '"' : '') + ' title="' + esc(s.libelle) + (s.intensite ? ' · ' + (P.INTENSITES[s.intensite] || '') : '') + '">' +
      (ecr ? '<button type="button" class="cal-m2-txt" data-edit="' + esc(s.id) + '">' : '<span class="cal-m2-txt">') + lignes + (ecr ? '</button>' : '</span>') +
      (imp ? '<i class="cal-m2-coche' + (s.faite ? ' on' : '') + '" aria-hidden="true"></i>' : '<label class="mrt-coche">' + '<input type="checkbox" data-fait="' + esc(s.id) + '"' + (s.faite ? ' checked' : '') + (ecr ? '' : ' disabled') + ' aria-label="Faite">' + '</label>') + '</div>';
  }
  function courseV2(ctx, c, imp) {
    const o = ctx.courses.find(x => x.id === c.id) || {}, dist = o.distance != null ? String(o.distance).replace('.', ',') + ' km' : '';
    const dedans = (dist ? '<b class="cal-m2-mes">' + dist + '</b>' : '') + '<span class="cal-m2-nom">' + esc(c.nom) + '</span>';
    return imp ? '<div class="cal-m2-course ' + couleur(c) + '">' + dedans + '</div>'
      : '<a class="cal-m2-course ' + couleur(c) + '" href="' + lienCourse(c.id) + '">' + dedans + '</a>';
  }
  function grilleSemaines(ctx, debut, fin, opts) {
    const o = opts || {}, auj = iso(new Date()), cc = contenus(ctx), imp = !!o.impression, courses = visibles(ctx.courses, debut, fin, auj), ps = planSaison(ctx);
    let h = '<div class="cal-m2' + (imp ? ' is-imp' : '') + '"><div class="cal-m2-tete"><span></span>' + ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'].map(j => '<span class="cal-libelle">' + j + '</span>').join('') + '</div>';
    for (let l = lundiDe(debut); l <= fin; l = addDays(l, 7)) {
      const x = phaseDe(ps, l), ph = o.phases && x && x.phase !== 'entretien' ? x.phase : null, d = parse(l); // ph : le liseré de la semaine ; le fond, jour par jour
      const total = totalSemaine(ctx, l);
      h += '<div class="cal-m2-ligne' + (ph ? ' ph-' + ph : '') + (l === lundiDe(auj) && !imp ? ' is-courante' : '') + '" data-semaine="' + l + '"><div class="cal-m2-sem">' +
        (x && x.saison ? '<b class="cal-libelle">Sem. ' + x.n + '</b>' : '') + '<span class="cal-m2-lundi">' + (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + '</span>' +
        (x ? '<span class="cal-ph-nom ph-' + x.phase + '">' + NOM_PHASE[x.phase] + '</span>' : '') + (total ? '<small class="cal-m2-total">' + total + '</small>' : '') + '</div>';
      for (let i = 0; i < 7; i++) {
        const j = addDays(l, i), jd = parse(j), cls = ['cal-m2-case'];
        if (j < auj && !imp) cls.push('passe');
        if (j === auj && !imp) cls.push('auj');
        if (jd.getDay() === 0 || jd.getDay() === 6) cls.push('we');
        if (o.mois != null && jd.getMonth() !== o.mois) cls.push('hors');
        const pj = o.phases ? fondDuJour(ps, j) : null;
        if (pj) cls.push('ph-' + pj);
        const cs = courses.filter(c => c.date === j), rdv = imp ? [] : cc.rdvDuJour(j), se = ctx.seances.filter(s => s.date === j && s.etat !== 'proposee');
        h += '<div class="' + cls.join(' ') + '" data-jour="' + j + '"><span class="cal-m2-num' + (j === auj && !imp ? ' auj' : '') + '">' + jd.getDate() + '</span>' +
          cs.map(c => courseV2(ctx, c, imp)).join('') + rdv.map(c => cc.rdvHtml(c, true)).join('') + se.map(s => carteV2(ctx, s, imp)).join('') +
          (imp ? '' : cc.plusHtml(j)) + '</div>';
      }
      h += '</div>';
    }
    return h + '</div>';
  }
  window.mrtGrilleSemaines = grilleSemaines;

  window.renderCalendrier = function (root, ctx) {
    const mobile = window.matchMedia('(max-width: 600px)');
    const ecrit = () => !ctx.lectureSeule;

    // Vue de l'adresse ; sans adresse, la semaine en cours (vue par défaut).
    function lireHash() {
      const [k, v] = location.hash.replace(/^#/, '').split('=');
      if (k === 'annee' || k === 'mois' || k === 'mois2') return { v: k === 'mois2' ? 'mois' : k, mois: /^\d{4}-\d\d$/.test(v || '') ? v : moisCourant() };
      return { v: 'semaines', lundi: lundiDe(/^\d{4}-\d\d-\d\d$/.test(v || '') ? v : iso(new Date())) };
    }

    // Relit les données, puis redessine la vue (à la même place).
    ctx.actualiser = async () => {
      Object.assign(ctx, await ctx.relire());
      dessiner();
    };

    // ----- Éléments communs -----
    // Barre du haut : le menu « Périodicité » (son bouton porte la vue ouverte) à gauche ; à droite, le plein écran (ordinateur), le menu « ⋯ » (36 :
    // phases, légende, exporter, chacun avec son nom ; la barre est la même partout) et « Aujourd'hui ».
    // Année : la durée choisie (3, 6 ou 12 mois) est un choix du menu ; depart garde le premier mois affiché.
    const haut = (vue, depart) => {
      const est = x => x[0] === vue && (vue !== 'annee' || Number(x[2]) === periode());
      const nom = VUES.find(est)[1], quoi = vue === 'semaines' ? 'ces semaines' : vue === 'mois' ? 'le mois' : periode() === 12 ? 'l\'année' : 'ces ' + periode() + ' mois';
      const item = (attr, picto, texte) => '<button type="button" class="mrt-menu-l" role="menuitem" ' + attr + '>' + picto + texte + '</button>';
      const bascule = (attr, on, picto, quoi) => item(attr, picto, (on ? 'Masquer ' : 'Afficher ') + quoi);
      return '<div class="cal-haut"><div class="cal-periodicite">' +
        '<button type="button" class="mrt-btn cal-menu-btn" data-menu aria-expanded="false" aria-controls="cal-menu" aria-label="Vue : ' + nom + '">' + nom + CHEVRON + '</button>' +
        '<nav class="cal-menu" id="cal-menu" aria-label="Vue" hidden><span class="cal-libelle">Vue</span>' + VUES.map(x =>
          '<a href="#' + x[0] + (x[2] && depart ? '=' + depart : '') + '" data-vue="' + x[0] + '"' + (x[2] ? ' data-periode="' + x[2] + '"' : '') +
          (est(x) ? ' class="is-on" aria-current="true"' : '') + '>' + x[1] + '</a>').join('') + '</nav></div>' +
        '<div class="cal-options">' + window.mrtPleinEcran.bouton() +
        '<button type="button" class="mrt-rond" data-reglages aria-expanded="false" aria-controls="cal-actions" aria-label="Autres actions" title="Autres actions">' + window.mrtIcone.points + '</button>' +
        '<div class="mrt-menu" id="cal-actions" role="menu" hidden>' + bascule('data-plan', phasesVisibles(), phasesVisibles() ? window.mrtIcone.oeilBarre : window.mrtIcone.oeil, 'les phases') +
        bascule('data-legende', legendeVisible(), window.mrtIcone.info, 'la légende') + item('data-exporter', window.mrtExport.icone, 'Exporter ' + quoi + ' (PDF ou papier)') + '</div>' +
        '<button type="button" class="mrt-btn cal-auj" data-auj>Aujourd\'hui</button></div></div>';
    };
    // Période (Année, Mois) : titre au centre, la période voisine et sa flèche de chaque côté.
    const bande = (titre, sous, avant, apres) => '<div class="cal-periode">' +
      '<a class="cal-voisin mrt-zone is-etroit" href="' + avant[1] + '" aria-label="' + avant[2] + '"><span class="mrt-rond">' + window.mrtIcone.gauche + '</span><span class="cal-voisin-txt">' + avant[0] + '</span></a>' +
      '<div class="cal-titre-bloc"><h2 class="cal-titre">' + titre + '</h2>' + (sous || '') + '</div>' +
      '<a class="cal-voisin is-suiv mrt-zone is-etroit" href="' + apres[1] + '" aria-label="' + apres[2] + '"><span class="cal-voisin-txt">' + apres[0] + '</span><span class="mrt-rond">' + window.mrtIcone.droite + '</span></a></div>';
    const legendePhases = () => '<span class="cal-groupe"><b class="cal-libelle">Phases</b>' + PHASES.concat([['recuperation', NOM_PHASE.recuperation], ['entretien', NOM_PHASE.entretien]]).map(([k, nom]) => '<span><i class="cal-k ph-' + k + '"></i>' + nom + '</span>').join('') + '</span>';
    // Légende : types de séances, courses (route, trail ; confirmée ou option), puis les phases quand elles sont affichées. Bouton « Légende » éteint : aucune légende nulle part.
    // Téléphone, là où les noms sont abrégés (Mois, 3 et 6 mois) : le nom court devant le nom entier, Endurance et Décrassage compris.
    const TYPES_LEG = [['l-sl', 'Sortie longue'], ['l-seuil', 'Seuil'], ['l-frac', 'Fractionné'], ['l-cotes', 'Côtes'], ['l-renfo', 'Renforcement'], ['l-neutre', 'Endurance', true], ['l-neutre', 'Décrassage', true], ['l-neutre', 'Autre']];
    const typesLeg = courts => TYPES_LEG.filter(x => courts || !x[2]).map(([k, nom]) => {
      const abr = courts ? P.lireLibelle(nom).abr : nom;
      return '<span><i class="cal-k cal-k-se ' + k + '"></i>' + (abr !== nom ? '<b>' + abr + '</b> ' : '') + nom + '</span>';
    }).join('');
    const famille = (nom, f) => '<span class="cal-groupe"><b class="cal-libelle">' + nom + '</b><span><i class="cal-k c-' + f + '-v"></i>Confirmée</span><span><i class="cal-k c-' + f + '-n"></i>Option</span></span>';
    const legende = (phases, abreges) => {
      const h = (legendeVisible() ? '<span class="cal-groupe"><b class="cal-libelle">Séances</b>' + typesLeg(abreges && mobile.matches) + '</span>' +
        famille('Route', 'route') + famille('Trail', 'trail') + '<span><i class="cal-k courue"></i>Courue</span><span><i class="cal-k cal-k-auj"></i>Aujourd\'hui</span>' : '') + (phases ? legendePhases() : '');
      return h ? '<div class="cal-legende">' + h + '</div>' : '';
    };
    // Phase d'un jour : celle de sa semaine dans le plan de saison (spécification Préparation, § 4) ; l'Entretien n'a pas de fond.
    const { rdvDuJour, rdvHtml, courseHtml, plusHtml, carteHtml } = contenus(ctx);

    // Les 12 mois en petit (spécification § 3.3) : l'onglet du mois, son total, les initiales des jours, puis une case par jour (lundi à dimanche) ;
    // numéro discret, samedi et dimanche plus foncés, phase en fond, un point par type de séance, course en case pleine ; un jour touché ouvre sa semaine.
    function miniMois(mois, courses, plans, auj) {
      const tete = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => '<span class="cal-libelle">' + x + '</span>').join('');
      return '<div class="cal-y">' + mois.map(m => {
        const premier = (m.getDay() + 6) % 7, nbj = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), cle = iso(m).slice(0, 7), total = totalMois(ctx, cle);
        let g = '<span class="cal-y-vide"></span>'.repeat(premier);
        for (let d = 1; d <= nbj; d++) {
          const date = new Date(m.getFullYear(), m.getMonth(), d), sj = date.getDay(), j = iso(date), c = courses.find(x => x.date === j), cls = ['cal-y-j'], tip = [longue(j)];
          if (sj === 0 || sj === 6) cls.push('we');
          if (j < auj) cls.push('passe');
          if (j === auj) { cls.push('auj'); tip.push('aujourd\'hui'); }
          if (c) { cls.push(couleur(c)); tip.push(c.nom + ' · ' + (c.courue ? 'courue' : c.validee ? 'confirmée' : 'en option')); }
          const ph = fondDuJour(plans, j);
          if (ph) { cls.push('ph-' + ph); tip.push(NOM_PHASE[ph]); }
          const se = ctx.seances.filter(x => x.date === j);
          se.forEach(x => tip.push(TYPES[x.type] + ' ' + x.libelle + (x.faite ? ' (faite)' : '')));
          const types = se.map(x => P.lisere(x)).filter((k, i, a) => a.indexOf(k) === i);
          g += '<span class="' + cls.join(' ') + '" data-jour="' + j + '"' + (c ? ' data-course="' + esc(c.id) + '"' : '') + ' title="' + esc(tip.join(' · ')) + '">' +
            '<b class="cal-y-num">' + d + '</b>' + (!c && types.length ? '<span class="cal-y-pts">' + types.map(k => '<i class="cal-k-se ' + k + '"></i>').join('') + '</span>' : '') + '</span>';
        }
        return '<section class="cal-y-mois"><b class="cal-a-mois' + (cle === auj.slice(0, 7) ? ' is-courant' : '') + '">' + MOIS[m.getMonth()] + (m.getMonth() === 0 || m.getTime() === mois[0].getTime() ? ' <i>' + String(m.getFullYear()).slice(2) + '</i>' : '') + '</b>' +
          '<span class="cal-y-total">' + (total || '&nbsp;') + '</span><div class="cal-y-tete">' + tete + '</div><div class="cal-y-grille">' + g + '</div></section>';
      }).join('') + '</div>';
    }

    // ----- Année : la grille, jours en lignes et mois en colonnes, sur 3, 6 ou 12 mois (spécification § 3) ;
    // chaque mois a ses jours (initiale et numéro), samedi et dimanche plus foncés, un filet sous chaque dimanche. -----
    function vueAnnee(depart, nb) {
      const auj = iso(new Date()), phases = phasesVisibles();
      const mois = Array.from({ length: nb }, (_, i) => new Date(an(depart), rang(depart) + i, 1));
      const debut = iso(mois[0]), fin = iso(new Date(an(depart), rang(depart) + nb, 0));
      const ensuite = visibles(ctx.courses, debut, '9999-12-31', auj), liste = ensuite.filter(c => c.date <= fin);
      const plans = phases ? planSaison(ctx) : null; // fond de chaque jour : sa phase dans le plan de saison
      const taille = mobile.matches ? 3 : Math.min(6, nb);
      // Année (12 mois) : une mini-grille par mois, sans noms ni numéros (sauf aujourd'hui) ; les couleurs seules (plan : phase, séance : point, course : case pleine).
      let h = nb === 12 ? miniMois(mois, liste, plans, auj) : '';
      for (let i = 0; nb !== 12 && i < nb; i += taille) {
        const cols = mois.slice(i, i + taille);
        // En tête de chaque mois, son onglet (le mois en cours en Accent), au-dessus de ses cases ; une seule colonne de numéros (1 à 31), à gauche du bloc.
        h += '<div class="cal-a-bloc" style="--n:' + cols.length + '"><span></span>' + cols.map(m => '<b class="cal-a-mois' + (iso(m).slice(0, 7) === auj.slice(0, 7) ? ' is-courant' : '') + '">' + MOIS[m.getMonth()] +
          (m.getMonth() === 0 || m.getTime() === mois[0].getTime() ? ' <i>' + String(m.getFullYear()).slice(2) + '</i>' : '') + '</b>').join('');
        for (let d = 1; d <= 31; d++) {
          // Numéro du jour, commun aux mois du bloc ; en pastille Accent quand aujourd'hui est ce jour-là dans un des mois.
          h += '<span class="cal-a-n' + (cols.some(m => iso(new Date(m.getFullYear(), m.getMonth(), d)) === auj) ? ' auj' : '') + '"><b>' + d + '</b></span>';
          cols.forEach(m => {
            if (d > new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()) { h += '<span class="cal-a-j vide"></span>'; return; }
            const date = new Date(m.getFullYear(), m.getMonth(), d), sj = date.getDay(), j = iso(date), c = liste.find(x => x.date === j), cls = ['cal-a-j'], tip = [longue(j)];
            if (sj === 0 || sj === 6) cls.push('we');
            if (sj === 0) cls.push('dim');
            if (j === auj) { cls.push('auj'); tip.push('aujourd\'hui'); }
            if (c) { cls.push(couleur(c)); tip.push(c.nom + ' · ' + (c.courue ? 'courue' : c.validee ? 'confirmée' : 'en option')); }
            const ph = fondDuJour(plans, j);
            if (ph) { cls.push('ph-' + ph); tip.push(NOM_PHASE[ph]); }
            // Séances du jour : leur type en toutes lettres (« Course à pied · Renforcement »), atténué et précédé de « ✓ » quand elles sont faites ; une course l'emporte sur la case.
            const se = ctx.seances.filter(x => x.date === j);
            se.forEach(x => tip.push(TYPES[x.type] + ' ' + x.libelle + (x.faite ? ' (faite)' : '')));
            h += '<span class="' + cls.join(' ') + '" data-jour="' + j + '"' + (c ? ' data-course="' + esc(c.id) + '"' : '') + ' title="' + esc(tip.join(' · ')) + '"><i class="cal-a-ini" aria-hidden="true">' + INITIALE[sj] + '</i>' +
              (c ? '<span class="cal-a-nom">' + esc(c.nom) + '</span>' : se.length ? '<span class="cal-a-nom cal-a-se' + (se.every(x => x.faite) ? ' faite' : '') + '">' + se.map(x => ({ l: P.lireLibelle(x.libelle), k: P.lisere(x) })).filter((o, i, a) => a.findIndex(y => y.l.nom === o.l.nom) === i).map(o => '<span class="cal-a-sn ' + o.k + '"><span class="n-long">' + esc(o.l.nom) + '</span><span class="n-court">' + esc(o.l.abr) + '</span></span>').join('') + '</span>' : '') + '</span>';
          });
        }
        h += '</div>';
      }
      const titre = (m, n, court) => {
        const f = decaler(m, n - 1);
        if (court) return MOIS[rang(m)] + '–' + MOIS[rang(f)] + ' ' + String(an(f)).slice(2); // « avr.–sept. 27 » : l'année distingue les deux voisines
        return an(m) === an(f) ? cap(MOIS_LONG[rang(m)]) + ' – ' + MOIS_LONG[rang(f)] + ' ' + an(m) : cap(MOIS_LONG[rang(m)]) + ' ' + an(m) + ' – ' + MOIS_LONG[rang(f)] + ' ' + an(f);
      };
      return haut('annee', depart) + bande(titre(depart, nb), '', [titre(decaler(depart, -nb), nb, true), '#annee=' + decaler(depart, -nb), 'Période précédente'],
        [titre(decaler(depart, nb), nb, true), '#annee=' + decaler(depart, nb), 'Période suivante']) +
        legende(phases, nb !== 12) + '<div class="cal-a-blocs">' + h + '</div>';
    }

    // ----- Mois : une ligne par semaine, une colonne par jour (spécification § 4.5) -----
    function vueMois(m) {
      const phases = phasesVisibles(), debut = lundiDe(m + '-01'), fin = addDays(lundiDe(iso(new Date(an(m), rang(m) + 1, 0))), 6);
      const court = x => MOIS[rang(x)] + (an(x) !== an(m) ? ' ' + String(an(x)).slice(2) : '');
      return haut('mois') + bande(cap(MOIS_LONG[rang(m)]) + ' ' + an(m), totalMois(ctx, m) ? '<span class="cal-total">' + totalMois(ctx, m) + '</span>' : '', [court(decaler(m, -1)), '#mois=' + decaler(m, -1), 'Mois précédent'],
        [court(decaler(m, 1)), '#mois=' + decaler(m, 1), 'Mois suivant']) + legende(phases, true) + grilleSemaines(ctx, debut, fin, { mois: rang(m), phases });
    }

    // ----- Semaine : un jour par ligne ; les semaines suivantes au fil du défilement, les passées par un lien (spécification § 4.3 et 4.4) -----
    const liste = { cle: null, debut: null, nb: 3 }; // semaines affichées : la première, leur nombre
    // « Semaine du 26 oct. au 1er nov. », l'année de fin quand ce n'est pas l'année en cours (formats communs, comme la préparation).
    // Titre : la place de la semaine dans le plan (« Semaine 3 sur 16 · Base »), puis ses dates ; le total de la semaine à droite.
    const titreSemaine = l => 'Semaine ' + window.mrtFormat.semaine(l, { annee: true });
    function semaineHtml(l, plans) {
      const auj = iso(new Date()), courses = visibles(ctx.courses, l, addDays(l, 6), auj), ps = planSaison(ctx), place = (x => x && x.saison ? semaineDuPlan(ps, l) : '')(phaseDe(ps, l)), total = totalSemaine(ctx, l);
      // Repères du plan sur la ligne du jour : allégé, repos (audit, lot 4a) ; la récupération, une fois par semaine, sous le titre (n° 35 ; audit n° 2, C22).
      const reperes = j => [...new Set(P.reperesDuJour(ps, j).filter(r => r.type !== 'recup').map(r => (r.type === 'allege' ? 'Allégé' : 'Repos')))].map(t => '<span class="cal-v-rep">' + t + '</span>').join('');
      let h = '<section class="cal-s-semaine' + (l === lundiDe(auj) ? ' is-courante' : '') + '" data-semaine="' + l + '"><div class="cal-s-tete"><h3 class="cal-s-titre cal-libelle">' + (place ? place + '<small class="cal-s-dates">' + window.mrtFormat.semaine(l, { annee: true }).replace(/^du/, 'Du') + '</small>' : titreSemaine(l)) + '</h3>' +
        '<div class="cal-s-droite">' + (total ? '<span class="cal-total">' + total + '</span>' : '') + (window.mrtSemaineIA ? window.mrtSemaineIA.lien(ctx, l) : '') + '</div></div>' + P.recupsDeSemaine(ps, l).map(r => '<p class="cal-s-recup">' + esc(P.phraseRecup(r)) + '</p>').join('') + '<div class="cal-s-jours">';
      for (let i = 0; i < 7; i++) {
        const j = addDays(l, i), d = parse(j), cls = ['cal-s-ligne'], ph = fondDuJour(plans, j);
        if (j < auj) cls.push('passe');
        if (d.getDay() === 0 || d.getDay() === 6) cls.push('we');
        if (ph) cls.push('ph-' + ph);
        if (j === auj) cls.push('auj');
        h += '<div class="' + cls.join(' ') + '" data-jour-ligne="' + j + '"><span class="cal-s-date"><b>' + d.getDate() + '</b><small>' + JOURS[d.getDay()] + '</small></span><span class="cal-s-contenu">' +
          courses.filter(c => c.date === j).map(courseHtml).join('') + rdvDuJour(j).map(c => rdvHtml(c, false)).join('') + ctx.seances.filter(s => s.date === j).map(carteHtml).join('') + reperes(j) +
          '</span>' + plusHtml(j) + '</div>';
      }
      return h + '</div></section>';
    }
    function vueSemaine() {
      const phases = phasesVisibles(), plans = phases ? planSaison(ctx) : null;
      let h = haut('semaines') + legende(phases) +
        '<button type="button" class="mrt-lien cal-passees" data-passees>' + window.mrtIcone.haut + 'Afficher les semaines passées</button>' +
        // Rien du tout (compte neuf) : une phrase pour dire quoi faire.
        (!ctx.lectureSeule && !(ctx.seances || []).length && !(ctx.courses || []).length ? '<p class="cal-vide">Touche « + » sur un jour pour ajouter une séance ; tes courses s\'y ajoutent d\'elles-mêmes.</p>' : '');
      for (let i = 0; i < liste.nb; i++) h += semaineHtml(addDays(liste.debut, 7 * i), plans);
      return h + '<div class="cal-fin" aria-hidden="true"></div>';
    }

    // Export (spécification § 4.6) : la période affichée, une ligne par semaine. Semaine : les semaines de la liste ;
    // Mois : les semaines du mois ; Année : sa période.
    function exporter() {
      const vue = lireHash(), auj = iso(new Date());
      let debut, fin, titre;
      if (vue.v === 'semaines') { debut = liste.debut; fin = addDays(liste.debut, 7 * liste.nb - 1); titre = 'Semaines ' + window.mrtFormat.semaine(debut).replace(/ au .*/, '') + ' au ' + window.mrtFormat.date(fin, { annee: false }); }
      else if (vue.v === 'annee') { const nb = periode(); debut = vue.mois + '-01'; fin = iso(new Date(an(vue.mois), rang(vue.mois) + nb, 0)); titre = cap(MOIS_LONG[rang(vue.mois)]) + ' ' + an(vue.mois) + ' – ' + MOIS_LONG[rang(decaler(vue.mois, nb - 1))] + ' ' + an(decaler(vue.mois, nb - 1)); }
      else { debut = vue.mois + '-01'; fin = iso(new Date(an(vue.mois), rang(vue.mois) + 1, 0)); titre = cap(MOIS_LONG[rang(vue.mois)]) + ' ' + an(vue.mois); }
      window.mrtExport.imprimer(ctx, { titre: 'Mon calendrier · ' + titre, debut: lundiDe(debut), fin: addDays(lundiDe(fin), 6), phases: phasesVisibles(), auj });
    }

    // ----- Affichage et événements -----
    // Année : les noms des mois se collent sous la barre du haut, dont la hauteur dépend de l'écran (calendrier.css, --cal-haut-h).
    const mesurerBarre = () => { const b = root.querySelector('.cal-haut'); if (b) root.style.setProperty('--cal-haut-h', b.offsetHeight + 'px'); };
    window.addEventListener('resize', mesurerBarre);
    let vueDessinee = null;
    function dessiner() {
      const vue = lireHash();
      let h;
      if (vue.v === 'annee') h = vueAnnee(vue.mois, periode());
      else if (vue.v === 'mois') h = vueMois(vue.mois);
      else {
        if (liste.cle !== vue.lundi) { liste.cle = vue.lundi; liste.debut = vue.lundi; liste.nb = 3; }
        h = vueSemaine();
      }
      // Barre de la page hors cadre (design.md, § 1 : un bouton à côté de ce qu'il modifie) : elle agit sur tout le Calendrier.
      const fin = h.indexOf('</div></div>', h.indexOf('data-auj')) + 12;
      root.innerHTML = h.slice(0, fin) + '<div class="cal-cadre cal-vue-' + vue.v + '">' + h.slice(fin) + '</div>';
      mesurerBarre();
      // Semaine : quand le bas de la liste approche de l'écran, deux semaines de plus.
      if (observateur) { observateur.disconnect(); const f = root.querySelector('.cal-fin'); if (f) observateur.observe(f); }
      const change = vueDessinee !== null && vueDessinee !== vue.v;
      vueDessinee = vue.v;
      return change;
    }
    const observateur = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
      if (lireHash().v === 'semaines' && es.some(x => x.isIntersecting) && liste.nb < 104) { liste.nb += 2; dessiner(); }
    }, { rootMargin: '300px' }) : null;

    // Menus « Périodicité » et « ⋯ » : un toucher sur leur bouton les ouvre ou les ferme ; ils se ferment aussi au choix, en touchant ailleurs, par Échap ;
    // un seul ouvert à la fois.
    const MENUS = [['[data-menu]', '.cal-menu'], ['[data-reglages]', '#cal-actions']];
    function fermerMenus(sauf) {
      let ferme = null;
      MENUS.forEach(([b, m]) => {
        const menu = root.querySelector(m);
        if (!menu || menu.hidden || m === sauf) return;
        menu.hidden = true; ferme = root.querySelector(b); ferme.setAttribute('aria-expanded', 'false');
      });
      return ferme;
    }
    document.addEventListener('click', e => { if (!MENUS.some(([b, m]) => e.target.closest(b) || e.target.closest(m))) fermerMenus(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { const b = fermerMenus(); if (b) b.focus(); } });

    root.addEventListener('click', e => {
      const t = e.target;
      const m = MENUS.find(([b]) => t.closest(b));
      if (m) {
        const menu = root.querySelector(m[1]);
        fermerMenus(m[1]);
        menu.hidden = !menu.hidden; root.querySelector(m[0]).setAttribute('aria-expanded', String(!menu.hidden));
        if (!menu.hidden && e.detail === 0) (menu.querySelector('a.is-on') || menu.firstElementChild).focus(); // ouvert au clavier : le choix en cours, sinon le premier
        return;
      }
      const lien = t.closest('.cal-menu a');
      if (lien) {
        // Le lien change l'adresse, la vue suit ; un choix de durée (Année) est retenu sur l'appareil, et redessine même à adresse égale.
        fermerMenus();
        if (lien.dataset.periode) {
          e.preventDefault(); ranger('mrt-calendrier-mois', lien.dataset.periode);
          const cible = lien.getAttribute('href');
          if (location.hash !== cible) location.hash = cible; else dessiner();
        }
        return;
      }
      if (t.closest('[data-exporter]')) { fermerMenus(); exporter(); return; }
      // Phases et légende : la page redessinée, le menu est refermé ; au clavier, la main revient au bouton « ⋯ ».
      const bascule = t.closest('[data-legende], [data-plan]');
      if (bascule) {
        if (bascule.matches('[data-legende]')) ranger('mrt-calendrier-legende', legendeVisible() ? '0' : '1');
        else ranger('mrt-calendrier-phases', phasesVisibles() ? '0' : '1');
        dessiner();
        if (e.detail === 0) root.querySelector('[data-reglages]').focus();
        return;
      }
      if (t.closest('[data-passees]')) {
        // Quatre semaines passées de plus, au-dessus, sans que la semaine regardée ne bouge à l'écran.
        const ref = root.querySelector('.cal-s-semaine'), haut0 = ref.getBoundingClientRect().top, l = ref.dataset.semaine;
        liste.debut = addDays(liste.debut, -28); liste.nb += 4; dessiner();
        const apres = root.querySelector('[data-semaine="' + l + '"]');
        if (apres) window.scrollBy(0, apres.getBoundingClientRect().top - haut0);
        return;
      }
      if (t.closest('[data-auj]')) {
        const cible = '#' + lireHash().v;
        liste.cle = null;
        if (location.hash !== cible) location.hash = cible; else dessiner();
        window.scrollTo(0, 0);
        return;
      }
      // Liens (course : sa page en modale ; flèches : l'adresse), case « faite », séance et « + » (preparation.js) : rien de plus ici.
      if (t.closest('a, input, label, button')) return;
      // Année : une course touchée ouvre sa page (une course courue : son résultat) ; un jour touché (Année, Mois), la vue Semaine de ce jour.
      const course = t.closest('[data-course]');
      if (course) {
        if (window.mrtOuvrirCourse) window.mrtOuvrirCourse(course.dataset.course); else location.href = lienCourse(course.dataset.course);
        return;
      }
      const jour = t.closest('[data-jour]');
      if (jour) location.hash = '#semaines=' + lundiDe(jour.dataset.jour);
    });
    root.setAttribute('data-plein-cible', ''); // plein écran (ordinateur) : tout le Calendrier
    P.brancher(root, ctx);
    if (window.mrtSemaineIA) window.mrtSemaineIA.brancher(root, ctx); // « Adapter ma semaine » (Préparation, § 5.6)
    window.addEventListener('hashchange', () => { if (dessiner()) window.scrollTo(0, 0); });
    if (mobile.addEventListener) mobile.addEventListener('change', () => { if (lireHash().v !== 'semaines') dessiner(); });
    dessiner();
    // Course reçue de Strava le jour d'une seule séance de course prévue : l'association se propose, avec l'effort à noter (Mes stats, § 6.1) ;
    // de même quand la synchronisation finit, la page ouverte.
    if (ecrit() && window.mrtAssociation) { window.mrtAssociation.proposer(ctx); window.mrtAssociation.suivreSynchro(ctx); }
  };
})();
