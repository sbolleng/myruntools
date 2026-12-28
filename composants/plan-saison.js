// ===== Mon plan : la vue d'ensemble =====
//
// docs/module-preparation-specification.md, § 5.1. renderSaison(élément, ctx) dessine la page Mon plan : la carte de l'Objectif
// visé, sa place dans la préparation, ✎ (phases) et ⋯ (Changer d'Objectif, Exporter) ; le bandeau de MyRunTools (le fil du plan,
// les alertes, la recommandation) ; le graphique de la sortie longue (faite, prévue) et le détail d'une semaine (§ 5.1 bis, audit, lot 6b).
// Après la course : son résultat et la récupération (« Course courue »). Sans Objectif à venir : le parcours
// « Construire mon plan » (plan-parcours.js, § 5.0). L'IA ne part jamais seule (§ 6) : ce qu'elle peut refaire se propose en tête du bandeau
// (43), « … avec l'IA » ; une fois demandées, ses séances vérifiées s'écrivent, chacune reste modifiable.
// Le calcul (saisons, repères, alertes, phases) est dans preparation.js, partagé avec le Calendrier ; les séances aussi.
//   ctx.courses, ctx.seances, ctx.semaines, ctx.lectureSeule, ctx.relire() : voir preparation.js.
(function () {
  const P = window.mrtPreparation;
  const { MOIS, NOM_PHASE, iso, parse, addDays, lundiDe, esc, roleDe } = P;
  const BLOC = 4; // semaines d'une proposition de l'IA
  const lien = c => 'course.html?id=' + encodeURIComponent(c.id);
  const nom = c => '<a class="ps-course mrt-zone is-texte" href="' + lien(c) + '">' + esc(c.course) + '</a>';
  const texteAlerte = a => P.texteAlerte(a, nom);
  const manquants = pr => window.mrtProfil.manquants(pr);
  const ouvrirProfil = ctx => { ctx.profilOuvert = true; window.mrtProfil.feuille({ etat: { id: ctx.id, mesures: ctx.mesures || {}, entrainement: ctx.profil || null, courses: ctx.courses },
    surMaj: e => { ctx.profil = e.entrainement; ctx.mesures = e.mesures; ctx.redessiner(); }, surFermer: () => { ctx.profilOuvert = false; if (ctx.majPlan) ctx.majPlan(); } }); };
  const IA = () => window.mrtSeancesIA;
  const lundisDu = lundi => [0, 1, 2, 3].map(i => addDays(lundi, 7 * i));
  // « du 4 au 31 janv. », « du 28 déc. au 24 janv. » : une suite de semaines.
  const periode = (a, b) => { const F = window.mrtFormat, [, ma, ja] = a.split('-').map(Number), [, mb, jb] = b.split('-').map(Number);
    return 'du ' + F.jour(ja) + (ma === mb ? '' : ' ' + F.MOIS[ma - 1]) + ' au ' + F.jour(jb) + ' ' + F.MOIS[mb - 1]; };
  // La recommandation en deux phrases au plus (§ 5.1, n° 9).
  const deuxPhrases = t => String(t || '').split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
  // La proposition qui couvre une semaine : la plus récente en attente (sauf ecrite : écrites seulement) ou acceptée dont le bloc de 4 semaines la contient.
  const couvrante = (ctx, lundi, ecrite) => (ctx.propositions || []).filter(x => ((!ecrite && x.statut === 'brute') || x.statut === 'acceptee') && x.bloc <= lundi && lundi < addDays(x.bloc, 7 * BLOC))
    .sort((a, b) => (a.cree < b.cree ? 1 : -1))[0] || null;
  const PICTO = { exporter: '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7.5M4.8 7L8 10.2 11.2 7M3 13h10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    profil: '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.2" r="2.7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2.8 14c.6-2.9 2.6-4.4 5.2-4.4s4.6 1.5 5.2 4.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    objectif: '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 14V2.5M3.5 3h8l-1.8 2.7 1.8 2.8h-8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' };

  PICTO.info = '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 7.2v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="4.9" r="0.85" fill="currentColor"/></svg>'; // celui de l'effort perçu (preparation.js)
  // Audit, lot 6b (spécification, § 5.1 bis) : la raison de chaque phase, en une ligne.
  const RAISON = { base: 'L\'endurance d\'abord : du volume facile et une séance courte d\'intensité modérée.',
    deload: 'On souffle pour assimiler : environ 30 % de moins que la semaine d\'avant.',
    affutage: 'Moins de kilomètres, le même rythme : on arrive frais le jour J.',
    recuperation: '', // sa phrase (P.phraseRecup) donne la date de fin
    entretien: 'Garder ton niveau : surtout de l\'endurance facile, et une séance de qualité pour garder l\'intensité.' };
  // « en côtes » pour un trail seulement (audit n° 2, C29).
  const raisonDe = (phase, trail) => (phase === 'developpement' ? 'Les séances dures arrivent : une à deux fois par semaine' + (trail ? ', en côtes.' : '.') : RAISON[phase] || '');
  const F = window.mrtFormat;
  const km = v => String(Math.round(v * 10) / 10).replace('.', ',') + ' km';
  // En trail, la sortie longue est une durée (§ 4.3), écrite comme partout : « 02:45:00 ».
  const chrono = m => F.duree(Math.round(m) * 60);
  const mesure = (plan, v) => (plan.duree ? chrono(v) : km(v));
  const jourMois = l => { const d = parse(l); return (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()]; };
  const SL_FAITE = 0.85;
  // (3) Une séance en km-effort (distance + D+ ÷ 100), la même mesure sur route et en trail.
  const keDe = s => { const r = P.reel(s); return (Number(r.distance_km) || 0) + (Number(r.denivele_m) || 0) / 100; };
  const keTxt = v => F.nombre(Math.round(v)) + ' km-effort';
  // Les semaines de la préparation de l'Objectif visé, du début au jour J : la phase, la sortie longue prévue (trajectoire, § 4.1 :
  // celle d'aujourd'hui pour les semaines à venir, celle du début pour les semaines passées) et la sortie longue faite
  // (la plus longue séance de course à pied faite de la semaine, ou une course courue).
  function semainesDuPlan(ctx, sx, lundi) {
    const maintenant = P.trajectoire(ctx, sx), debut = sx.premier < lundi ? P.trajectoire(ctx, sx, sx.premier) : maintenant;
    const duree = !!maintenant.trail, pr = ctx.profil || {};
    // Trail : la sortie longue prévue et faite en minutes (une course à sa durée estimée, son km-effort à la vitesse d'endurance).
    const kmDe = duree ? (s => (s && s.type === 'run' ? (Number(P.reel(s).duree_s) || 0) / 60 : 0)) : (s => (s && s.type === 'run' ? Number(P.reel(s).distance_km) || 0 : 0));
    const courseDe = c => (duree ? P.dureeEffort(c, pr) : Number(c.distance) || 0);
    const ps = P.planSaison(ctx), vues = window.mrtAssociation ? window.mrtAssociation.pourPlan(ctx.seances || []) : ctx.seances || []; // une course reçue, pas encore confirmée : une seule brique
    return { depart: debut, duree, semaines: sx.semaines.map((w, i) => {
      const t = (w.lundi >= lundi ? maintenant : debut).semaines.get(w.lundi) || {};
      const fin = addDays(w.lundi, 6), dansSem = d => d && d >= w.lundi && d <= fin;
      const courues = (ctx.courses || []).filter(c => c.etat === 'courue' && dansSem(c.date));
      const plusLongue = w.lundi > lundi ? null : Math.max(0, ...(ctx.seances || []).filter(s => s.faite && dansSem(s.date)).map(kmDe), ...courues.map(courseDe));
      const cs = (ctx.courses || []).filter(c => c.date && dansSem(c.date) && (c.statut === 'confirmee' || c.etat === 'courue') && (c.id === sx.course.id || roleDe(c)));
      const prevue = !duree ? t.sortieLongue || 0 : t.slMin || (t.course && t.sortieLongue ? Math.round(courseDe(cs.find(c => c.id !== sx.course.id) || { distance: t.sortieLongue, dplus: t.dplus })) : 0);
      // La semaine en cours : « faite » seulement quand la sortie longue l'est (85 % de la prévue, la tolérance des séances de l'IA) ou
      // qu'une course a été courue ; un footing du mardi n'est pas la sortie longue (audit n° 2, C32).
      const faite = w.lundi === lundi && !courues.length && !(prevue > 0 && plusLongue >= SL_FAITE * prevue) ? null : plusLongue;
      // Les briques (3) : une par séance de course à pied de la semaine (du plan ou hors plan), à la couleur de son type (celle du Calendrier),
      // la sortie longue en bas ; faite en plein, prévue en contour. Une semaine à venir sans séance : la trajectoire (sortie longue, reste du volume).
      const runs = vues.filter(s => s.type === 'run' && dansSem(s.date) && keDe(s) > 0).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      const slT = (t.sortieLongue || 0) + (t.dplus || 0) / 100, reste = Math.max(0, (t.volume || 0) - (t.sortieLongue || 0));
      const briques = runs.length ? runs.map(s => ({ l: P.lisere(s), v: keDe(s), faite: !!s.faite, sl: P.lireLibelle(s.libelle).nom === 'Sortie longue' })).sort((a, b) => b.sl - a.sl)
        : w.lundi < lundi ? [] : [slT > 0 ? { l: 'l-sl', v: slT, faite: false, sl: true } : null, reste > 0 ? { l: 'l-neutre', v: reste, faite: false } : null].filter(Boolean);
      const volume = briques.reduce((a, b) => a + b.v, 0), volFait = briques.reduce((a, b) => a + (b.faite ? b.v : 0), 0);
      return { n: i + 1, lundi: w.lundi, phase: t.phase || w.phase, prevue, km: t.sortieLongue || 0, dplus: t.dplus || 0, faite, courses: cs, recups: P.recupsDeSemaine(ps, w.lundi), briques, volume, volFait };
    }) };
  }
  // (32) Le fil du plan en une phrase, juste à toutes les dates (audit n° 2, C28, C29) : avant la plus longue sortie, sa semaine,
  // entre elle et l'affûtage, l'affûtage, le jour J. L'affûtage n'est annoncé que lorsqu'il a commencé.
  function filDuPlan(sx, plan, lundi, auj) {
    const fini = s => s.replace(/\.*$/, '.'); // « 30 nov. » en fin de phrase : un seul point
    if (auj === sx.jourJ) return fini('C\'est aujourd\'hui' + (sx.course.heure ? ' : départ à ' + F.heure(sx.course.heure) : ''));
    const ws = plan.semaines;
    let aff = 0; for (let i = ws.length - 1; i >= 0 && ws[i].phase === 'affutage'; i--) aff++;
    const affutage = aff ? ws[ws.length - aff].lundi : null;
    if (affutage && lundi >= affutage) return 'Place à l\'affûtage : ' + (aff > 1 ? aff + ' semaines plus légères' : 'une semaine plus légère') + ' pour arriver frais.';
    // La plus longue sortie à venir : le plus haut des semaines de charge (hors semaines d'une course), la dernière fois qu'il est atteint.
    // Elle est « passée » quand ce qui reste est sous la plus longue sortie déjà faite (5 % de tolérance), ou à la fois sous la visée du
    // plan et sous la plus longue course courue. Une semaine sans rien de noté ne compte pas, comme dans la trajectoire.
    const charges = ws.filter(w => (w.phase === 'base' || w.phase === 'developpement') && !w.courses.some(c => roleDe(c) === 'preparatoire' || roleDe(c) === 'plaisir'));
    const reste = charges.filter(w => w.lundi >= lundi), haut = Math.max(0, ...reste.map(w => w.prevue)), pic = haut > 0 ? reste.filter(w => w.prevue >= haut).pop() : null;
    const passe = l => Math.max(0, ...l.filter(w => w.lundi < lundi).map(w => w.faite || 0)), visee = plan.duree ? plan.depart.slPicMin : plan.depart.slPic;
    if (!pic || haut < 0.95 * passe(charges) || (haut < 0.95 * visee && haut < 0.95 * passe(ws))) return !charges.length ? '' : fini('Ta plus grosse sortie longue est passée. Encore du travail' + (affutage ? ' : l\'affûtage commence le ' + jourMois(affutage) : ' avant ta course'));
    if (pic.lundi === lundi) return 'C\'est la semaine de ta plus grosse sortie longue : ' + mesure(plan, haut) + '.';
    const depart = plan.duree ? plan.depart.sl0Min : plan.depart.sl0;
    if (visee > 0 && depart >= visee) return 'Tu tiens déjà la distance : on l\'entretient.';
    return fini('Ta plus grosse sortie longue : ' + mesure(plan, haut) + ', la semaine du ' + jourMois(pic.lundi)) + (depart < haut ? (sx.premier < lundi ? ' Tu es parti de ' : ' Tu pars de ') + mesure(plan, depart) + '.' : '');
  }
  // Après un Objectif (audit n° 2, C30) : P.derniereCourue, tant que sa récupération n'est pas finie ; après une autre course : P.recupEnCours (n° 41, C23).
  const jourSem = l => F.date(l, { semaine: true, annee: false });
  const resultatDe = c => (c.etat !== 'courue' ? '' : c.dnf ? 'DNF' : c.temps != null ? F.duree(Number(c.temps)) : '');
  // La suite est déjà choisie (un autre Objectif, ou Me maintenir en forme) : une ligne du bandeau rappelle la récupération et le résultat à saisir.
  const recupHtml = (ctx, r) => (r ? '<p class="ps-recup">' + nom(r.course) + ' : récupération jusqu\'au ' + esc(jourSem(r.recupFin)) +
    (r.role !== 'objectif' || ctx.lectureSeule || resultatDe(r.course) ? ', séances faciles seulement.' : ' <span class="ps-insec">· <button type="button" class="mrt-lien" data-resultat="' + esc(r.course.id) + '">Saisir ton résultat</button></span>') + '</p>' : '');
  // (3, 33) Le graphique des semaines : une barre par semaine, une brique par séance de course à pied, en km-effort, à la couleur de son type ;
  // faite en plein, prévue en contour ; la phase en trait sous la barre ; la semaine en cours repérée ; un toucher montre le détail (34).
  const TYPES_G = [['l-sl', 'Sortie longue'], ['l-seuil', 'Seuil'], ['l-frac', 'Fractionné'], ['l-cotes', 'Côtes'], ['l-neutre', 'Endurance et autres']];
  function grapheHtml(plan, lundi, choisie, fin, legende) {
    const ws = plan.semaines, max = Math.max(1, ...ws.map(w => w.volume));
    const pc = v => Math.round(v / max * 1000) / 10;
    const cols = ws.map(w => {
      const lib = 'Semaine du ' + jourMois(w.lundi) + ' · ' + NOM_PHASE[w.phase] + ' · ' + (w.volume ? keTxt(w.volume) + (w.volFait ? ', dont ' + F.nombre(Math.round(w.volFait)) + ' faits' : '') : 'aucune séance') +
        ' · sortie longue prévue ' + (w.prevue ? mesure(plan, w.prevue) : 'aucune') + (w.faite ? ', faite ' + mesure(plan, w.faite) : w.faite === 0 && w.prevue ? ', pas faite' : '');
      return '<button type="button" class="ps-g-col ph-' + w.phase + (w.lundi === lundi ? ' is-courante' : '') + (w.lundi === choisie ? ' is-choisie' : '') + (w.lundi < lundi ? ' is-passee' : '') + '" data-semaine="' + w.lundi + '" aria-label="' + esc(lib) + '" title="' + esc(lib) + '">' +
        '<span class="ps-g-zone">' + w.briques.map(b => '<span class="ps-g-b ' + b.l + (b.faite ? ' is-faite' : '') + '" style="height:' + pc(b.v) + '%"></span>').join('') + '</span><span class="ps-g-ph"></span>' +
        '<span class="ps-g-rep">' + w.courses.map(c => '<span class="ps-g-c r-' + (roleDe(c) || 'objectif') + '" title="' + esc(c.course) + '">' + window.mrtIcone.repere + '</span>').join('') + '</span></button>';
    }).join('');
    // (37) Le « i » : ce que veulent dire les couleurs (les phases du graphique), le triangle et « max. » (audit n° 2, C33).
    const phases = [...new Set(ws.map(w => w.phase))], courses = ws.some(w => w.courses.length), types = new Set([].concat(...ws.map(w => w.briques.map(b => b.l))));
    const aide = '<div class="ps-g-aide" id="ps-g-legende"' + (legende ? '' : ' hidden') + '>' + TYPES_G.filter(([l]) => types.has(l)).map(([l, n]) => '<span><i class="ps-g-k ps-g-b is-faite ' + l + '"></i>' + n + '</span>').join('') +
      phases.map(p => '<span><i class="ps-g-k is-trait ph-' + p + '"></i>' + NOM_PHASE[p] + '</span>').join('') +
      (courses ? '<span>' + window.mrtIcone.repere + 'Course</span>' : '') + '<span>km-effort : distance + D+ ÷ 100 · max. : la semaine la plus chargée</span></div>';
    return '<section class="ps-graphe"><div class="ps-g-tete"><h3 class="ps-libelle">Volume<button type="button" class="cal-info ps-g-i" data-legende aria-expanded="' + !!legende + '" aria-controls="ps-g-legende" aria-label="Légende du graphique" title="Légende">' + PICTO.info + '</button></h3>' +
      '<span class="ps-g-max">max. ' + keTxt(max) + '</span></div>' + aide +
      '<div class="ps-g-cols">' + cols + '</div>' +
      '<div class="ps-g-bornes"><span>' + jourMois(ws[0].lundi) + '</span><span>' + (fin || 'Jour J') + '</span></div>' +
      '<p class="ps-g-legende"><span class="ps-g-l-faite"></span>faite <span class="ps-g-l-prevue"></span>prévue</p></section>';
  }
  // (34) Le détail d'une semaine : sa phase et sa raison, la sortie longue prévue et faite, la course qui en tient lieu ; le lien vers Mon calendrier.
  function detailHtml(plan, l, lundi, ctx) {
    const w = plan.semaines.find(x => x.lundi === l) || plan.semaines[0];
    const autre = w.courses.find(c => roleDe(c) === 'preparatoire' || roleDe(c) === 'plaisir');
    const jourJ = w.courses.some(c => roleDe(c) === 'objectif'), sl = plan.duree ? 'prévue ' + chrono(w.prevue) + ' (environ ' + km(w.km) + (w.dplus ? ', ' + F.nombre(w.dplus) + '\u00a0m\u00a0D+' : '') + ')'
      : 'prévue ' + km(w.prevue) + (w.dplus ? ' (' + F.nombre(w.dplus) + '\u00a0m\u00a0D+)' : '');
    return '<div class="ps-detail" aria-live="polite"><p class="ps-detail-t">Semaine ' + w.n + ' · du ' + jourMois(w.lundi) + ' · <span class="ps-detail-ph ph-' + w.phase + '">' + NOM_PHASE[w.phase] + '</span>' + (w.lundi === lundi ? ' · cette semaine' : '') + '</p>' +
      w.recups.map(r => '<p class="ps-detail-r">' + esc(P.phraseRecup(r)) + '</p>').join('') +
      (raisonDe(w.phase, plan.duree) ? '<p class="ps-detail-r">' + raisonDe(w.phase, plan.duree) + '</p>' : '') +
      (w.volume ? '<p class="ps-detail-v">Volume : ' + keTxt(w.volume) + (w.lundi > lundi ? ' prévus' : ', dont ' + F.nombre(Math.round(w.volFait)) + ' faits') + '</p>' : '') +
      '<p class="ps-detail-sl">' + (w.prevue ? 'Sortie longue : ' + sl : w.phase === 'recuperation' ? 'Pas de sortie longue' : jourJ ? 'Pas de sortie longue : c\'est la semaine de ta course' : 'Pas de sortie longue prévue') + (w.faite ? (w.phase === 'recuperation' ? ' · plus longue séance : ' : ' · faite ') + mesure(plan, w.faite) : w.faite === 0 && w.prevue ? ' · pas faite' : '') + (autre ? ' · ' + esc(autre.course) + ' en tient lieu' : '') + '</p>' +
      '<p class="ps-detail-liens">' + (window.mrtSemaineIA ? window.mrtSemaineIA.lien(ctx, w.lundi) : '') + '<a class="mrt-lien" href="calendrier.html#semaines=' + w.lundi + '">Voir la semaine' + window.mrtIcone.droite + '</a></p></div>';
  }

  // (9) Le bandeau de MyRunTools, toujours ouvert : les alertes, la préparatoire conseillée, la recommandation de l'IA.
  // (43) En tête : ce que l'IA peut refaire (titre, raison, bouton, « Plus tard »), son attente quand on l'a demandé, ou ce qui l'a empêchée.
  function propositionHtml(ctx) {
    const etat = ctx.ia || {}, x = ctx.aProposer, msg = etat.message ? '<p class="ps-ia-msg" role="alert">' + etat.message + '</p>' : '';
    const suite = etat.blocs > 1 ? ' (bloc ' + etat.bloc + ' sur ' + etat.blocs + ')' : '';
    if (etat.encours) return '<div class="ps-propose">' + window.mrtPatience(etat.revue ? 'MyRunTools révise tes prochaines semaines avec l\'IA…' : etat.maj ? 'MyRunTools met à jour ton plan avec l\'IA…' + suite : 'MyRunTools prépare tes séances avec l\'IA…' + suite, 'ligne') + '</div>';
    if (!x || x.tard) return msg ? '<div class="ps-propose">' + msg + '</div>' : '';
    return '<div class="ps-propose"><p class="ps-propose-t' + (x.alerte ? ' is-alerte' : '') + '">' + esc(x.titre) + '</p><p>' + esc(x.texte) + '</p>' +
      '<div class="ps-propose-act">' + window.mrtBoutonIA(x.verbe, 'data-plan-ia="' + x.type + '"') + (x.alerte ? '' : '<button type="button" class="mrt-lien" data-plan-tard>Plus tard</button>') + '</div>' + msg + '</div>';
  }
  function bandeauHtml(ctx, lundi, alertes, o, fil, recup) {
    const al = alertes.map(a => '<li class="ps-alerte" data-alerte="' + a.type + '">' + texteAlerte(a) + '</li>').join('');
    const lignes = fil ? ['<p class="ps-fil">' + esc(fil) + '</p>'] : [];
    // (16) La préparatoire conseillée, tant que sa fenêtre n'est pas passée et qu'aucune Préparatoire conseillée n'y est.
    const sg = !ctx.lectureSeule && o ? P.suggestion(ctx, o) : null;
    if (sg) lignes.push('<p class="ps-sg-ligne"><b>Préparatoire conseillée</b> : ' + sg.fenetre.texte + ', du ' + P.longue(sg.debut) + ' au ' + P.longue(sg.fin) + '. <button type="button" class="mrt-lien" data-prepa="fenetre">Ajouter une course</button></p>');
    if (!ctx.lectureSeule && IA() && ctx.profil !== undefined) {
      const manque = manquants(ctx.profil), prop = couvrante(ctx, lundi), reco = prop && !manque.length && !(ctx.ia || {}).encours ? deuxPhrases(IA().recommandationDe(prop.reponse)) : '';
      if (manque.length) lignes.push('<p class="ps-ia-aide">Pour que MyRunTools propose tes séances : <button type="button" class="mrt-lien" data-profil>Compléter mon profil</button></p>');
      if (reco) lignes.push('<p class="ps-reco"><b>MyRunTools</b> : ' + esc(reco) + '</p>');
    }
    const propose = ctx.lectureSeule ? '' : propositionHtml(ctx);
    if (!al && !lignes.length && !recup && !propose) return '';
    // (41) La récupération en cours d'abord : c'est la consigne du jour.
    return '<section class="ps-bandeau">' + propose + (recup || '') + (lignes[0] && fil ? lignes.shift() : '') + (al ? '<ul class="ps-alertes">' + al + '</ul>' : '') + lignes.join('') + '</section>';
  }

  window.renderSaison = function (root, ctx) {
    // (28) La feuille d'une course de la saison : son rôle et son avis ; Passer en Plaisir ou en Préparatoire, Retirer du plan, Voir la course.
    function feuilleCourse(c) {
      const role = roleDe(c), ROLE = { objectif: 'Objectif', preparatoire: 'Préparatoire', plaisir: 'Plaisir' }, nomS = x => '<b>' + esc(x.course) + '</b>';
      const voile = document.createElement('div');
      voile.className = 'mc-voile';
      voile.innerHTML = '<div class="mc-panneau mc-etroit mc-court ps-feuille-c" role="dialog" aria-modal="true" aria-labelledby="ps-fc-titre" tabindex="-1"><div class="mc-corps">' +
        '<div class="pc-barre ps-profil-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
        '<p class="fc-libelle" id="ps-fc-titre">' + ROLE[role] + '</p><h3 class="ps-fc-nom">' + esc(c.course) + '</h3><p class="ps-fc-d">' + esc([window.mrtFormat.date(c.date, { semaine: true }), window.mrtCartes.distance(c)].filter(Boolean).join(' · ')) + '</p>' +
        (role === 'objectif' ? '' : P.avisHtml(P.avisCourse(ctx, c), nomS)) +
        '<div class="ps-fc-actions">' + (role === 'preparatoire' ? '<button type="button" class="mrt-btn" data-role="plaisir">Passer en Plaisir</button>' : role === 'plaisir' ? '<button type="button" class="mrt-btn" data-role="preparatoire">Passer en Préparatoire</button>' : '') +
        '<a class="mrt-btn" href="' + lien(c) + '">Voir la course</a><button type="button" class="mrt-btn is-danger" data-role="retirer">Retirer du plan</button></div><p class="ps-msg" role="alert"></p></div></div>';
      document.body.appendChild(voile);
      document.documentElement.classList.add('mc-ouvert');
      const fermer = () => { voile.remove(); document.documentElement.classList.remove('mc-ouvert'); document.removeEventListener('keydown', clavier); };
      const clavier = ev => { if (ev.key === 'Escape' && !document.querySelector('.mrt-dialogue')) fermer(); };
      document.addEventListener('keydown', clavier);
      voile.addEventListener('mousedown', ev => { if (ev.target === voile) fermer(); });
      voile.addEventListener('click', async ev => {
        if (ev.target.closest('[data-fermer]')) return fermer();
        if (ev.target.closest('a[href^="course.html"]')) return fermer(); // la page de la course s'ouvre (modale du site)
        const b = ev.target.closest('[data-role]');
        if (!b) return;
        const r = b.dataset.role;
        if (r === 'retirer' && !(await window.mrtConfirmer({ texte: 'Retirer ' + c.course + ' du plan ? La course reste dans Ma saison ; elle n\'agit plus sur le plan.', action: 'Retirer du plan' }))) return;
        const { error } = await window.mrtSupabase.from('courses').update({ role: r === 'retirer' ? null : r }).eq('id', c.id);
        if (error) { console.warn(error); voile.querySelector('.ps-msg').textContent = 'Enregistrement impossible pour l\'instant.'; return; }
        await ctx.saisonChangee();
        fermer();
        await ctx.actualiser();
      });
      voile.querySelector('.mc-panneau').focus({ preventScroll: true });
    }

    // `plan_maj` est relu aussi : la base le pose elle-même quand une course change (§ 6).
    ctx.actualiser = async () => {
      const [r, { data }] = await Promise.all([ctx.relire(), ctx.lectureSeule ? {} : window.mrtSupabase.from('preferences').select('plan_maj')]);
      Object.assign(ctx, r);
      if (data && data[0] && String(data[0].plan_maj || '') > String((ctx.prefs || {}).plan_maj || '')) ctx.prefs = Object.assign({}, ctx.prefs, { plan_maj: data[0].plan_maj });
      dessiner();
    };

    // Me maintenir en forme (§ 2.1) : la carte du maintien (distance d'entretien, ✎ pour la changer, ⋯ Préparer une course et Exporter),
    // le bandeau, le graphique de la sortie longue sur 8 semaines et le détail d'une semaine.
    // Proposition remise à « Plus tard » : elle reste dans le menu « ⋯ ».
    const itemIA = item => (ctx.aProposer && ctx.aProposer.tard ? item('data-plan-ia="' + ctx.aProposer.type + '"', window.mrtIcone.refaire, ctx.aProposer.verbe + ' avec l\'<span class="mrt-ia-mot">IA</span>') : '');
    function dessinerMaintien(ps, lundi) {
      ctx.aProposer = proposition(lundi);
      const m = ps.maintien, M = window.mrtCartes;
      const vue = Object.assign({}, m, { semaines: m.semaines.filter(w => w.lundi <= addDays(lundi, 49)) });
      const w0 = m.semaines.find(w => w.lundi === lundi);
      const item = (attr, picto, texte) => '<button type="button" class="mrt-menu-l" role="menuitem" ' + attr + '>' + picto + texte + '</button>';
      const items = itemIA(item) + item('data-parcours', PICTO.objectif, 'Préparer une course') + (window.mrtExport ? item('data-exporter', PICTO.exporter, 'Exporter') : '');
      const reglages = '<button type="button" class="mrt-rond" data-distance aria-label="Changer de distance" title="Changer de distance">' + window.mrtIcone.crayon + '</button>' +
        '<div class="ps-reglages"><button type="button" class="mrt-rond" data-reglages aria-expanded="false" aria-controls="ps-reglages-menu" aria-label="Autres actions" title="Autres actions">' + window.mrtIcone.points + '</button>' +
        '<div class="mrt-menu" id="ps-reglages-menu" role="menu" hidden>' + items + '</div></div>';
      const plan = semainesDuPlan(ctx, vue, lundi);
      ctx.planVu = plan; ctx.objectifVise = null; ctx.maintienVu = vue;
      if (!ctx.semaineVue || !plan.semaines.some(w => w.lundi === ctx.semaineVue)) ctx.semaineVue = plan.semaines.some(w => w.lundi === lundi) ? lundi : plan.semaines[0].lundi;
      const t = plan.depart, fil = 'Sortie longue visée : ' + km(t.slPic) + (t.sl0 < t.slPic ? ' ; tu pars de ' + km(t.sl0) + '.' : ', une semaine sur deux un peu plus courte.');
      let h = '<section class="ob-carte sans-cpt ps-objectif ps-maintien"><h2 class="ps-titre">Me maintenir en forme</h2><p class="ps-sous">' + esc(m.cfg.nom + ' · ' + m.cfg.km) + '</p>' +
        '<p class="ps-place">' + (w0 ? 'Semaine ' + w0.n + ' · ' + NOM_PHASE[P.phaseDe(ps, lundi).phase] : 'Début le ' + esc(P.longue(m.premier))) + '</p>' +
        '<div class="ps-saison"><div class="ps-outils"><span class="ps-ronds">' + reglages + '</span></div></div></section>';
      h += bandeauHtml(ctx, lundi, ps.alertes, null, fil, recupHtml(ctx, P.derniereCourue(ps) || P.recupEnCours(ps)));
      root.innerHTML = '<div class="ps-vue"><div class="ps-cadre ps-volet ps-volet-objectif">' + h + '</div><div class="ps-cadre ps-volet ps-volet-graphe">' + grapheHtml(plan, lundi, ctx.semaineVue, jourMois(addDays(vue.semaines[vue.semaines.length - 1].lundi, 6)), ctx.legende) + detailHtml(plan, ctx.semaineVue, lundi, ctx) + '</div>' +
        '<p class="mrt-guide ps-guide-bas"><a class="mrt-lien" href="guide.html#saison">Comment MyRunTools construit ton plan</a></p></div>';
      if (M.couperNoms) M.couperNoms();
      verifierPlan(lundi);
    }

    // L'Objectif dont seul le mois est connu, ce mois-ci (audit n° 2, lot 9) : pas encore couru ; sa date précise recale le plan.
    function dessinerDuMois(c) {
      const M = window.mrtCartes;
      ctx.planVu = null; ctx.objectifVise = null; ctx.maintienVu = null;
      root.innerHTML = '<div class="ps-vue"><div class="ps-cadre ps-volet ps-volet-objectif"><section class="ob-carte sans-cpt ps-objectif ps-courue">' +
        '<h2 class="ps-titre"><a href="' + lien(c) + '">' + M.nomHtml(c) + '</a></h2><p class="ps-sous">Ce mois-ci · ' + esc(F.date(c.date.slice(0, 7))) + '</p>' +
        '<p class="ps-sous">' + (ctx.lectureSeule ? 'La date précise n\'est pas encore connue.' : 'Donne sa date précise : ton plan se cale dessus.') + '</p>' +
        (ctx.edition ? '<div class="ps-saison"><button type="button" class="mrt-btn is-principal" data-preciser="' + esc(c.id) + '">Préciser la date</button></div>' : '') + '</section></div></div>';
      if (M.couperNoms) M.couperNoms();
    }

    // L'état « Course courue » (§ 5.1 bis, n° 38 à 40) : le résultat (ou le bouton pour le saisir), la récupération, le prochain Objectif.
    function dessinerCourue(r) {
      const c = r.course, M = window.mrtCartes, t = resultatDe(c);
      ctx.planVu = null; ctx.objectifVise = null; ctx.maintienVu = null;
      root.innerHTML = '<div class="ps-vue"><div class="ps-cadre ps-volet ps-volet-objectif"><section class="ob-carte sans-cpt ps-objectif ps-courue">' +
        '<h2 class="ps-titre"><a href="' + lien(c) + '">' + M.nomHtml(c) + '</a></h2><p class="ps-sous">Course courue · ' + esc(F.date(c.date, { semaine: true })) + '</p>' +
        (t ? '<p class="ps-resultat">' + t + '</p>' : ctx.lectureSeule ? '' : '<div class="ps-saison"><button type="button" class="mrt-btn is-principal" data-resultat="' + esc(c.id) + '">Saisir ton résultat</button></div>') + '</section>' +
        '<section class="ps-bandeau"><p class="ps-fil">Récupération jusqu\'au ' + esc(jourSem(r.recupFin)) + ' : séances faciles seulement.</p>' +
        (ctx.lectureSeule ? '' : '<p class="ps-suite"><button type="button" class="mrt-lien" data-parcours>Choisir ton prochain Objectif' + window.mrtIcone.droite + '</button></p>') + '</section></div>' +
        (ctx.lectureSeule ? '' : '<p class="mrt-guide ps-guide-bas"><a class="mrt-lien" href="guide.html#saison">Comment MyRunTools construit ton plan</a></p>') + '</div>';
      if (M.couperNoms) M.couperNoms();
    }

    function dessiner() {
      const auj = iso(new Date()), lundi = lundiDe(auj), ps = P.planSaison(ctx);
      const prochaine = ps.saisons.find(x => x.jourJ >= auj);
      // Sans Objectif à venir : le profil (lu après le premier dessin) dit s'il s'agit du maintien (§ 2.1) ou du parcours.
      if (!ctx.lectureSeule && !prochaine && !ctx.parcours) {
        if (ctx.profil === undefined) { root.innerHTML = '<div class="ps-cadre"></div>'; return; }
        if (ps.maintien) return dessinerMaintien(ps, lundi);
      }
      // L'Objectif est couru et rien n'est encore choisi : la course, son résultat et la récupération, jusqu'à la fin de celle-ci (audit n° 2, C30).
      const mois = !prochaine && !ctx.parcours && P.objectifDuMois(ps);
      if (mois) return dessinerDuMois(mois.course);
      const finie = !prochaine && !ctx.parcours && P.derniereCourue(ps);
      if (finie) return dessinerCourue(finie);
      // Le parcours « Construire mon plan » (§ 5.0) : la page elle-même, sans Objectif à venir ou après « Changer d'Objectif ».
      if (!ctx.lectureSeule && window.mrtParcours && (ctx.parcours || !prochaine)) {
        if (!ctx.parcours) ctx.parcours = window.mrtParcours.nouveau(ctx);
        return window.mrtParcours.dessiner(root, ctx);
      }
      if (!prochaine) { root.innerHTML = '<div class="ps-cadre"><p class="ps-vide">Aucun Objectif à venir.</p></div>'; return; }
      const o = prochaine.course, M = window.mrtCartes;
      ctx.aProposer = proposition(lundi);
      // (1) La carte de l'Objectif : nom et parcours, date complète, distance et D+, J-138 ; un plan plus court que le minimum du format.
      const n = prochaine.semaines.length, mini = P.minimumDe(o);
      const infos = [window.mrtFormat.date(o.date, { semaine: true }), M.distance(o)].filter(Boolean).join(' · ');
      // (35) ✎ Régler les phases ; (36) ⋯ Changer d'Objectif et Exporter (audit, lot 6b : le menu « Réglages du plan » est éclaté ;
      // « Mon profil » s'ouvre par la pastille). Sur le site partagé : Exporter seul.
      const item = (attr, picto, texte) => '<button type="button" class="mrt-menu-l" role="menuitem" ' + attr + '>' + picto + texte + '</button>';
      const items = (ctx.lectureSeule ? '' : itemIA(item) + item('data-parcours', PICTO.objectif, 'Changer d\'Objectif')) + (window.mrtExport ? item('data-exporter', PICTO.exporter, 'Exporter') : '');
      const reglages = (ctx.lectureSeule ? '' : '<button type="button" class="mrt-rond" data-preparer="' + esc(o.id) + '" aria-label="Régler les phases" title="Régler les phases">' + window.mrtIcone.crayon + '</button>') +
        (items ? '<div class="ps-reglages"><button type="button" class="mrt-rond" data-reglages aria-expanded="false" aria-controls="ps-reglages-menu" aria-label="Autres actions" title="Autres actions">' + window.mrtIcone.points + '</button>' +
        '<div class="mrt-menu" id="ps-reglages-menu" role="menu" hidden>' + items + '</div></div>' : '');
      // (26) Les courses de la saison : les Préparatoires et les Plaisirs avant l'Objectif, puis lui ; chacune ouvre sa feuille (28).
      const avant = ctx.courses.filter(c => c.statut === 'confirmee' && c.etat === 'a_venir' && c.date && c.date >= auj && c.date < o.date && (roleDe(c) === 'preparatoire' || roleDe(c) === 'plaisir'))
        .sort((a, b) => (a.date < b.date ? -1 : 1));
      // Un lien commun par course (design, § 11) : le nom et le chevron dessiné ; la date et le rôle dans l'infobulle (la feuille de la course les donne).
      const puce = (c, role) => '<button type="button" class="mrt-lien ps-sc" data-sc="' + esc(c.id) + '" title="' + esc(c.course + ' · ' + P.dateCourte(c.date) + ' · ' + role) + '"' + (ctx.lectureSeule ? ' disabled' : '') + '><span class="ps-sc-n">' + esc(c.course) + '</span>' + window.mrtIcone.droite + '</button>';
      // (30) Comment MyRunTools construit le plan : un lien vers le Guide en bas de la page, comme Ma nutrition (le « i » est
      // réservé aux légendes, audit, lot 2c) ; le Guide demande une connexion : pas sur le site partagé.
      // (5) Seules les courses avant l'Objectif, après « Avant : » (l'Objectif est le titre) ; (6) « + Préparatoire » au bout de la ligne.
      const saison = '<div class="ps-saison"><div class="ps-sc-liste">' + (avant.length ? '<span class="ps-sc-avant">Avant :</span>' : '') +
        avant.map(c => puce(c, roleDe(c) === 'preparatoire' ? 'Préparatoire' : 'Plaisir')).join('') +
        '</div>' +
        // Barre d'outils commune (audit, lot 2c) : (25) Réglages du plan à gauche, (6) « + Préparatoire » à droite.
        '<div class="ps-outils"><span class="ps-ronds">' + reglages + '</span>' +
        (ctx.lectureSeule ? '' : '<button type="button" class="mrt-btn is-principal ps-sc-plus" data-prepa title="Ajouter une course Préparatoire" aria-label="Ajouter une course Préparatoire">' + window.mrtIcone.plus + 'Préparatoire</button>') + '</div></div>';
      let h = '<section class="ob-carte sans-cpt ps-objectif">' +
        '<h2 class="ps-titre"><a href="' + lien(o) + '">' + M.nomHtml(o) + '</a></h2><span class="ps-droite">' + M.compteurHtml(o, true) + '</span><p class="ps-sous">' + esc(infos) + '</p>' +
        '<p class="ps-place">' + (lundi < prochaine.premier ? 'Début le ' + esc(P.longue(prochaine.premier)) : 'Semaine ' + (prochaine.semaines.findIndex(w => w.lundi === lundi) + 1) + ' sur ' + n) + '</p>' +
        (mini && n < mini ? '<p class="ps-court">Plan court : ' + n + (n > 1 ? ' semaines' : ' semaine') + ' (' + mini + ' au minimum)</p>' : '') + saison + '</section>';
      const plan = semainesDuPlan(ctx, prochaine, lundi);
      ctx.planVu = plan;
      if (!ctx.semaineVue || !plan.semaines.some(w => w.lundi === ctx.semaineVue)) ctx.semaineVue = plan.semaines.some(w => w.lundi === lundi) ? lundi : plan.semaines[0].lundi;
      h += bandeauHtml(ctx, lundi, ps.alertes, o, filDuPlan(prochaine, plan, lundi, auj), recupHtml(ctx, P.derniereCourue(ps) || P.recupEnCours(ps)));
      // Deux blocs (design.md, § 1 : un cadre par bloc) : l'Objectif et son fil, avec ses actions (✎, ⋯, + Préparatoire) ; puis le graphique et la semaine choisie.
      const blocs = '<div class="ps-cadre ps-volet ps-volet-objectif">' + h + '</div><div class="ps-cadre ps-volet ps-volet-graphe">' + grapheHtml(plan, lundi, ctx.semaineVue, null, ctx.legende) + detailHtml(plan, ctx.semaineVue, lundi, ctx) + '</div>';
      ctx.objectifVise = o;
      root.innerHTML = '<div class="ps-vue">' + blocs + (ctx.lectureSeule ? '' : '<p class="mrt-guide ps-guide-bas"><a class="mrt-lien" href="guide.html#saison">Comment MyRunTools construit ton plan</a></p>') + '</div>';
      M.lancerCompteurs(); // compte à rebours commun à Ma saison (jours pleins jusqu'au départ)
      if (M.couperNoms) M.couperNoms();
      verifierPlan(lundi);
    }


    // ----- Ce que l'IA peut refaire (§ 6) : toujours proposé, jamais d'office (27 décembre 2026) -----
    // Rend null (rien à refaire), ou { semaine } : vrai si la semaine en cours est refaite aussi (jours possibles, nombre de séances ou
    // blessure changés : maj_semaine) ; sinon elle reste telle quelle et seules les suivantes sont refaites (audit du plan, lot 1).
    // La saison (rôle donné, course ajoutée ou retirée) ou le profil a changé depuis la dernière proposition écrite.
    function aMettreAJour() {
      // Une proposition en attente d'une mise à jour interrompue ne compte pas : la mise à jour est à refaire.
      const d = derniere(), pm = (ctx.prefs || {}).plan_maj, pr = ctx.profil || {};
      const apres = x => !!(d && x && String(x) > String(d.cree));
      if (!apres(pr.maj) && !apres(pm)) return null;
      return { semaine: apres(pr.maj_semaine), saison: apres(pm), profil: apres(pr.maj), quand: depuis(), derniere: d };
    }
    const derniere = () => IA().historique(ctx).find(x => x.statut === 'acceptee');
    const depuis = () => [String((ctx.prefs || {}).plan_maj || ''), String((ctx.profil || {}).maj || '')].sort().pop();
    // Couvert : une proposition acceptée depuis le dernier changement de saison ou de profil (un bloc resté à l'ancien plan est à refaire).
    const accepteePour = (l, apres) => (ctx.propositions || []).some(x => x.statut === 'acceptee' && x.bloc <= l && l < addDays(x.bloc, 7 * BLOC) && String(x.cree) > apres);
    const couvert = l => accepteePour(l, depuis());
    // Propositions déjà faites et restées en attente (page quittée en route) : écrites sans nouvel appel, sauf celles d'avant le dernier changement.
    const enAttente = lundi => { const { fin } = blocsDuPlan(lundi), vus = new Set();
      return (ctx.propositions || []).filter(x => x.statut === 'brute' && addDays(x.bloc, 7 * BLOC) > lundi && x.bloc <= fin && String(x.cree) > depuis() && !couvert(x.bloc < lundi ? lundi : x.bloc))
        .sort((a, b) => (a.cree < b.cree ? 1 : -1)).filter(x => !vus.has(x.bloc) && vus.add(x.bloc)).sort((a, b) => (a.bloc < b.bloc ? -1 : 1)); };
    const TARD = 'mrt-plan-tard';
    const lireTard = () => { try { return localStorage.getItem(TARD); } catch (e) { return null; } };
    // « du 19 oct. au 15 nov. et du 14 déc. au 10 janv. » : les semaines de ces blocs, celles qui se suivent réunies.
    const plages = (blocs, fin) => blocs.reduce((r, l) => {
      const f = addDays([addDays(l, 7 * (BLOC - 1)), fin].sort()[0], 6), p = r[r.length - 1];
      if (p && addDays(p[1], 1) === l) p[1] = f; else r.push([l, f]);
      return r; }, []).map(p => periode(p[0], p[1])).join(' et ');
    const RESTENT = ' Tes séances faites, saisies ou déplacées restent.';
    // La proposition du bandeau (43) : { type, cle (ce qui l'a fait naître), titre, texte, verbe, alerte?, semaine?, suite?, tard } ou null.
    function proposition(lundi) {
      if (ctx.lectureSeule || !IA() || ctx.profil === undefined || ctx.propositions === undefined || manquants(ctx.profil).length || ctx.ecriture || (ctx.ia || {}).ailleurs) return null;
      const x = trouver(lundi);
      return x && Object.assign(x, { tard: !x.alerte && lireTard() === x.cle });
    }
    function trouver(lundi) {
      const { lundis, fin } = blocsDuPlan(lundi), maj = aMettreAJour(), pr = ctx.profil;
      // La dernière semaine de l'Objectif, ou la dernière des blocs proposés (6 blocs au plus).
      const bout = [fin, addDays(lundis[lundis.length - 1], 7 * (BLOC - 1))].sort()[0], semaines = l => Math.round((parse(bout) - parse(l)) / (7 * 864e5)) + 1;
      if (maj) {
        const n = semaines(addDays(lundi, 7)), cle = 'maj|' + maj.quand;
        if (maj.semaine && String(pr.blessure || '').trim()) {
          const notee = !!pr.blessure_debut && pr.blessure_debut > iso(new Date(maj.derniere.cree));
          return { type: 'blessure', cle, semaine: true, alerte: true, verbe: notee ? 'Alléger mon plan' : 'Mettre à jour mon plan',
            titre: notee ? 'Blessure notée : ton plan n\'est pas allégé' : 'Blessure en cours : ton plan n\'est pas à jour',
            texte: 'À refaire dès cette semaine, ' + (notee ? 'en plus léger.' : 'en tenant compte de ta blessure.') + RESTENT };
        }
        if (!maj.semaine && n < 1) return null; // la semaine en cours est la dernière, et elle reste telle quelle
        const jour = iso(new Date(maj.quand)), qui = maj.saison && maj.profil ? 'Ta saison et ton profil ont' : maj.saison ? 'Ta saison a' : 'Ton profil a';
        return { type: 'maj', cle, semaine: maj.semaine, titre: 'Ton plan n\'est plus à jour', verbe: 'Mettre à jour mon plan',
          texte: qui + ' changé ' + (jour === iso(new Date()) ? 'aujourd\'hui.' : 'le ' + F.date(jour, { annee: false }).replace(/\.$/, '') + '.') +
            (maj.semaine ? ' À refaire dès cette semaine.' : n === 1 ? ' À refaire : la semaine prochaine.' : ' À refaire : les ' + n + ' semaines à venir.') + RESTENT };
      }
      const manque = lundis.filter(l => !couvert(l)), prop = couvrante(ctx, lundi, true), age = prop ? Math.floor((Date.now() - new Date(prop.cree).getTime()) / 864e5) : 0;
      if (enAttente(lundi).length && ctx.autoCle !== cleAttente(lundi)) return null; // écrites dans l'instant, sans appel
      // Revue : la proposition qui couvre cette semaine date de 4 semaines ou plus ; les 4 prochaines tiennent compte de ce qui a été fait.
      if (prop && age >= 28 && !manque.includes(lundi)) {
        const n = Math.min(BLOC, semaines(lundi)), debut = iso(new Date(prop.cree)), auj = iso(new Date());
        const vues = (window.mrtAssociation ? window.mrtAssociation.pourPlan(ctx.seances) : ctx.seances).filter(s => s.origine !== 'import' && s.date >= debut && s.date < auj), faites = vues.filter(s => s.faite).length;
        return { type: 'revue', cle: ['revue', prop.id, Math.floor(age / 28)].join('|'), suite: manque.length > 0, titre: 'Ton plan a ' + Math.floor(age / 7) + ' semaines',
          texte: (vues.length ? 'Tu as fait ' + faites + ' séance' + (faites > 1 ? 's' : '') + ' sur ' + vues.length + ' : ' + (n > 1 ? 'les ' + n + ' prochaines semaines peuvent' : 'cette semaine peut') + ' en tenir compte.'
            : (n > 1 ? 'Les ' + n + ' prochaines semaines peuvent' : 'Cette semaine peut') + ' tenir compte de ce que tu as fait.') + (manque.length ? ' Pas encore de séances proposées ' + plages(manque, bout) + '.' : ''),
          verbe: manque.length ? 'Réviser et compléter' : n > 1 ? 'Réviser ' + n + ' semaines' : 'Réviser cette semaine' };
      }
      if (!manque.length) return null;
      const d = derniere(), cle = ['manque', depuis(), d ? d.cree : '', manque[0] === lundi ? 'ici' : ''].join('|'), quand = plages(manque, bout);
      return manque.some(l => accepteePour(l, '')) ? { type: 'manque', cle, maj: true, titre: 'Ton plan n\'est plus à jour', texte: 'À refaire : les semaines ' + quand + '.' + RESTENT, verbe: 'Mettre à jour mon plan' }
        : { type: 'manque', cle, titre: 'Ton plan n\'est pas complet', texte: 'Pas encore de séances proposées ' + quand + '.', verbe: 'Compléter mon plan' };
    }
    // « … avec l'IA » (43), touché : rien d'autre ne lance l'IA sur cette page, hors « Construire mon plan ».
    async function demander() {
      const lundi = lundiDe(iso(new Date())), x = proposition(lundi);
      if (!x || ctx.ia.encours) return;
      const attendre = () => { ctx.ia = { encours: true, revue: x.type === 'revue', maj: x.type !== 'manque' || !!x.maj }; dessiner(); };
      attendre();
      if (await IA().autreCalcul()) return ailleurs();
      // Une autre page l'a peut-être fait entre-temps : relu juste avant, sans appel pour rien.
      await IA().lirePropositions(ctx);
      const y = proposition(lundi);
      if (!y || y.cle !== x.cle) { ctx.ia = {}; return recharger(); }
      if (x.type === 'maj' || x.type === 'blessure') return proposerPlan(lundi, { tout: true, semaine: x.semaine });
      if (x.type === 'revue') {
        const r = await IA().readapter(ctx), message = r.reserve ? 'Réservé aux comptes pilotes pour l\'instant.' : r.message;
        if (message || !x.suite) { ctx.ia = { message }; return recharger(); }
        await IA().lirePropositions(ctx); Object.assign(ctx, await ctx.relire());
      }
      return proposerPlan(lundi, { maj: !!x.maj });
    }
    // Un calcul déjà en cours ailleurs (audit du plan, lot 4) : pas d'appel ici ; la page se relit dans une minute.
    function ailleurs() {
      ctx.ia = { ailleurs: true, message: 'Ton plan est déjà en cours de mise à jour (autre onglet ou autre appareil) : reviens dans une minute.' };
      dessiner();
      setTimeout(() => { if (ctx.ia.ailleurs) { ctx.ia = {}; ctx.autoCle = null; recharger(); } }, 60000);
    }
    const cleAttente = lundi => enAttente(lundi).map(x => x.id).join('|');
    // À chaque dessin, sans l'IA : l'association d'une course reçue de Strava se propose, les séances tombées sur un jour de course partent,
    // une proposition déjà faite et restée en attente s'écrit.
    async function verifierPlan(lundi) {
      if (ctx.lectureSeule || !IA() || ctx.profil === undefined || ctx.propositions === undefined || ctx.ia.encours || ctx.ecriture || ctx.profilOuvert) return;
      // Course reçue de Strava le jour d'une seule séance de course prévue : l'association se propose ; sans réponse, le plan ne la croit pas manquée.
      if (window.mrtAssociation && !ctx.parcours) window.mrtAssociation.proposer(ctx);
      // Séances de l'IA tombées sur un jour de course, un lendemain ou un jour de repos (course changée après coup ; audit du plan, lot 3) :
      // retirées ; la mise à jour, si on la demande, refait ces semaines.
      const fautives = IA().horsJour(ctx).map(s => s.id);
      if (fautives.length) {
        const { error } = await window.mrtSupabase.from('seances').delete().in('id', fautives);
        if (error) console.warn(error); else await ctx.actualiser();
      }
      if (manquants(ctx.profil).length || ctx.ia.encours || ctx.ecriture || aMettreAJour()) return;
      const cle = cleAttente(lundi);
      if (!cle || ctx.autoCle === cle) return;
      ctx.autoCle = cle; ctx.ecriture = true;
      if (await IA().autreCalcul()) { ctx.ecriture = false; return ailleurs(); }
      // Elles repassent les garde-fous : refusées, leurs semaines sont à compléter.
      const { fin } = blocsDuPlan(lundi);
      try {
        for (const x of enAttente(lundi)) {
          if (!(await IA().verifier(ctx, x, x.bloc))) continue;
          const err = await IA().accepter(ctx, x, lundisDu(x.bloc).filter(l => l <= fin));
          if (err) console.warn(err); else Object.assign(ctx, await ctx.relire());
        }
      } finally { ctx.ecriture = false; }
      await recharger();
    }
    // Les blocs du plan : de la semaine en cours à la semaine de l'Objectif visé, 6 blocs de 4 semaines au plus (la revue ajoute la suite).
    function blocsDuPlan(lundi) {
      const ps = P.planSaison(ctx), x = ps.saisons.find(z => z.jourJ >= iso(new Date()));
      // Me maintenir en forme (§ 2.1) : 8 semaines à l'avance, la revue ajoute la suite.
      const fin = x ? lundiDe(x.jourJ) : ps.maintien ? addDays(lundi, 7 * (2 * BLOC - 1)) : lundi, l = [];
      for (let b = lundi; b <= fin && l.length < 6; b = addDays(b, 7 * BLOC)) l.push(b);
      return { lundis: l.length ? l : [lundi], fin };
    }
    // Propose, bloc après bloc, ceux qu'aucune proposition acceptée ne couvre encore (§ 6) ; chacun s'écrit aussitôt et sert d'historique au suivant.
    // Un bloc dont la proposition est restée en attente (page quittée en route) est écrit sans nouvel appel.
    // Les blocs suivants sont de motif « readaptation », et « suite » : un plan commencé se termine, même si l'IA du mois s'épuise en route.
    async function proposerPlan(lundi, opts) {
      const tout = !!(opts && opts.tout);
      // Mise à jour (§ 6) : la semaine en cours reste telle quelle, sauf si les jours, le nombre de séances ou la blessure ont changé.
      const garder = tout && !opts.semaine ? lundiDe(iso(new Date())) : null;
      const { lundis, fin } = blocsDuPlan(lundi), ecrire = l => lundisDu(l).filter(x => x <= fin);
      const enAttenteDe = l => (ctx.propositions || []).filter(x => x.statut === 'brute' && x.bloc === l).sort((a, b) => (a.cree < b.cree ? 1 : -1))[0];
      const aFaire = tout ? lundis : lundis.filter(l => !couvert(l)), manques = [];
      if (tout) return miseAJour(aFaire, ecrire, garder);
      for (let i = 0; i < aFaire.length; i++) {
        ctx.ia = { encours: true, bloc: i + 1, blocs: aFaire.length, maj: !!(opts && opts.maj) }; dessiner();
        let att = enAttenteDe(aFaire[i]);
        if (att && !(await IA().verifier(ctx, att, aFaire[i]))) att = null; // refusée par les garde-fous : reproposée
        const r = att ? { id: att.id, reponse: att.reponse } : await IA().proposer(ctx, aFaire[i], i === 0 ? 'proposer' : 'readaptation', i ? { suite: true } : undefined);
        // Bloc refusé par les garde-fous : on passe au suivant ; ses semaines restent à compléter (43). Toute autre erreur arrête le plan.
        if (r.message && r.garde) { manques.push(ecrire(aFaire[i])); continue; }
        if (r.message) { ctx.ia = { message: r.message }; break; }
        if (r.id) {
          const err = await IA().accepter(ctx, r, ecrire(aFaire[i]));
          if (err) { console.warn(err); ctx.ia = { message: 'Enregistrement impossible pour l\'instant.' }; break; }
        }
        await IA().lirePropositions(ctx); await ctx.actualiser();
      }
      if (ctx.ia.encours) ctx.ia = {};
      // Aucun bloc écrit : le message général ; sinon les semaines restées à l'ancien plan ou sans séances.
      if (manques.length && manques.length === aFaire.length && !ctx.ia.message) ctx.ia = { message: 'Proposition impossible à vérifier, réessaie plus tard.' };
      else if (manques.length && !ctx.ia.message) ctx.ia = { message: 'Semaines ' + manques.map(ls => periode(ls[0], addDays(ls[ls.length - 1], 6))).join(' et ') + ' : séances refusées par les vérifications, réessaie plus tard.' };
      await recharger();
    }
    // Mise à jour (§ 6 ; audit du plan, lot 4) : tous les blocs sont proposés l'un après l'autre sur le plan à venir (aperçu, rien d'écrit),
    // chacun servant d'historique au suivant ; ils ne s'écrivent que si tous passent. Un bloc refusé deux fois, ou une erreur, arrête tout :
    // les propositions déjà retenues sont abandonnées, l'ancien plan reste entier, et le message le dit ; la proposition (43) reste.
    async function miseAJour(aFaire, ecrire, garder) {
      const vu = Object.assign({}, ctx, { seances: ctx.seances.slice() }), retenues = [];
      let refus = null;
      for (let i = 0; i < aFaire.length; i++) {
        ctx.ia = { encours: true, bloc: i + 1, blocs: aFaire.length, maj: true }; dessiner();
        const r = await IA().proposer(vu, aFaire[i], 'readaptation', Object.assign(aFaire[i] === garder ? { garder } : {}, i ? { suite: true } : {}));
        if (r.message) { refus = r.epuise ? 'Ton IA du mois est épuisée : ton plan reste tel quel jusqu\'au ' + r.epuise : r.garde ? 'Mise à jour pas encore possible (semaines ' + periode(aFaire[i], addDays(ecrire(aFaire[i]).slice(-1)[0], 6)) + ' refusées par les vérifications) : ton plan reste tel quel, réessaie plus tard.' : r.message; break; }
        const semaines = ecrire(aFaire[i]).filter(x => x !== garder);
        retenues.push({ r, semaines });
        vu.seances = IA().apercu(vu.seances, r, semaines);
      }
      if (refus) {
        for (const x of retenues) await IA().abandonner(x.r);
        ctx.ia = { message: refus };
        return recharger();
      }
      // Propositions restées en attente d'une mise à jour interrompue : abandonnées, le plan est à jour.
      for (const x of (ctx.propositions || []).filter(y => y.statut === 'brute')) await IA().abandonner(x);
      for (const x of retenues) {
        const err = await IA().accepter(ctx, x.r, x.semaines);
        if (err) { console.warn(err); ctx.ia = { message: 'Enregistrement impossible pour l\'instant.' }; return recharger(); }
      }
      ctx.ia = {};
      return recharger();
    }
    const recharger = async () => { await IA().lirePropositions(ctx); await ctx.actualiser(); };
    // « Construire mon plan avec l'IA » (plan-parcours.js), et ses phases réglées à la main si on les a personnalisées.
    ctx.proposer = async () => {
      if (ctx.lectureSeule || !IA() || ctx.profil === undefined || manquants(ctx.profil).length || ctx.ia.encours) return;
      await proposerPlan(lundiDe(iso(new Date())));
    };

    ctx.redessiner = dessiner;
    ctx.majPlan = () => dessiner(); // la feuille Mon profil se ferme : la proposition suit
    ctx.ia = {};
    // La saison a changé (un rôle donné, une course ajoutée ou retirée) : la date est retenue dans les préférences (§ 5.1, n° 9).
    ctx.saisonChangee = async () => {
      const t = new Date().toISOString();
      ctx.prefs = Object.assign({}, ctx.prefs, { plan_maj: t });
      const { error } = await window.mrtSupabase.from('preferences').upsert({ utilisateur: ctx.id, plan_maj: t });
      if (error) console.warn(error);
    };
    root.__ctx = ctx; // pour le banc d'essai
    if (window.mrtSemaineIA) window.mrtSemaineIA.brancher(root, ctx); // « Adapter ma semaine » (§ 5.6)
    root.addEventListener('click', async e => {
      // (10) Menu « Réglages du plan » : il s'ouvre et se ferme d'un toucher ; un choix le referme.
      const bouton = e.target.closest('[data-reglages]'), menu = root.querySelector('#ps-reglages-menu');
      if (bouton && menu) { const ouvert = menu.hidden; menu.hidden = !ouvert; bouton.setAttribute('aria-expanded', String(ouvert)); return; }
      if (menu && !menu.hidden && e.target.closest('.mrt-menu-l')) { menu.hidden = true; root.querySelector('[data-reglages]').setAttribute('aria-expanded', 'false'); }
      if (e.target.closest('[data-plan-ia]')) return demander();
      if (e.target.closest('[data-plan-tard]')) { try { localStorage.setItem(TARD, ctx.aProposer.cle); } catch (err) { /* cachée jusqu'au prochain dessin seulement */ } ctx.ia = {}; dessiner(); const m = root.querySelector('[data-reglages]'); if (m) m.focus({ preventScroll: true }); return; } // elle reste dans « ⋯ »
      if (e.target.closest('[data-profil]')) return ouvrirProfil(ctx);
      // « Saisir ton résultat » : la fiche du résultat, comme à l'accueil ; le « i » du graphique : la légende, dessous.
      const res = e.target.closest('[data-resultat]');
      if (res) { if (window.mrtOuvrirCourse) window.mrtOuvrirCourse(res.dataset.resultat, '', { marquer: true }); return; }
      const pd = e.target.closest('[data-preciser]');
      if (pd) return ctx.edition.modifier(pd.dataset.preciser, { champ: 'date_approx' });
      const info = e.target.closest('[data-legende]');
      if (info) { ctx.legende = !ctx.legende; info.setAttribute('aria-expanded', String(ctx.legende)); root.querySelector('#ps-g-legende').hidden = !ctx.legende; return; }
      if (e.target.closest('[data-distance]') && window.mrtParcours) { ctx.parcours = window.mrtParcours.nouveau(ctx, { distance: true }); dessiner(); return window.scrollTo(0, 0); }
      if (e.target.closest('[data-exporter]') && !ctx.objectifVise && ctx.maintienVu) {
        const v = ctx.maintienVu, l = P.lundiDe(iso(new Date()));
        return window.mrtExport.imprimer(ctx, { titre: 'Mon plan · Me maintenir en forme', debut: l, fin: P.addDays(v.semaines[v.semaines.length - 1].lundi, 6), phases: true });
      }
      if (e.target.closest('[data-exporter]') && ctx.objectifVise) {
        const o = ctx.objectifVise, l = P.lundiDe(iso(new Date()));
        return window.mrtExport.imprimer(ctx, { titre: 'Mon plan · ' + o.course, debut: l, fin: P.addDays(P.lundiDe(o.date), 6), phases: true });
      }
      if (e.target.closest('[data-parcours]') && window.mrtParcours) { ctx.parcours = window.mrtParcours.nouveau(ctx); dessiner(); return window.scrollTo(0, 0); }
      const pr = e.target.closest('[data-prepa]');
      if (pr && window.mrtParcours && ctx.objectifVise) { ctx.parcours = window.mrtParcours.nouveau(ctx, { prepa: true, objectif: ctx.objectifVise.id, fenetre: pr.dataset.prepa === 'fenetre' }); dessiner(); return window.scrollTo(0, 0); }
      const sc = e.target.closest('[data-sc]');
      if (sc) { const c = ctx.courses.find(x => x.id === sc.dataset.sc); if (c) feuilleCourse(c); return; }
      const col = e.target.closest('[data-semaine]');
      if (col && ctx.planVu) return choisirSemaine(col);
    });
    function choisirSemaine(col) {
      ctx.semaineVue = col.dataset.semaine;
      root.querySelectorAll('.ps-g-col').forEach(x => x.classList.toggle('is-choisie', x === col));
      const d = root.querySelector('.ps-detail'); if (d) d.outerHTML = detailHtml(ctx.planVu, ctx.semaineVue, P.lundiDe(iso(new Date())), ctx);
    }
    // Graphique de la sortie longue (audit n° 2, lot 9) : glisser le doigt choisit la semaine, sans viser une barre de 19 px ;
    // le défilement de la page reste libre dans l'autre sens (touch-action, plan-saison.css).
    let glisse = null;
    const sousLeDoigt = x => {
      const cols = [...glisse.querySelectorAll('.ps-g-col')], i = cols.findIndex(c => x < c.getBoundingClientRect().right);
      const col = cols[i < 0 ? cols.length - 1 : i];
      if (col && ctx.planVu && col.dataset.semaine !== ctx.semaineVue) choisirSemaine(col);
    };
    root.addEventListener('pointerdown', e => { glisse = e.pointerType === 'mouse' ? null : e.target.closest('.ps-g-cols'); });
    root.addEventListener('pointermove', e => { if (glisse) sousLeDoigt(e.clientX); });
    ['pointerup', 'pointercancel'].forEach(t => root.addEventListener(t, () => { glisse = null; }));
    P.brancher(root, ctx);
    dessiner();
    if (!ctx.lectureSeule && window.mrtAssociation) window.mrtAssociation.suivreSynchro(ctx);
    // Le profil d'entraînement (sa ligne : règle par ligne) et les propositions de l'IA, lus après le premier dessin ; jamais sur le site partagé.
    if (!ctx.lectureSeule) Promise.all([window.mrtSupabase.from('profil_entrainement').select('*'), IA() ? IA().lirePropositions(ctx) : null]).then(([{ data, error }]) => {
      if (error) console.warn(error);
      ctx.profil = (data && data[0]) || null;
      if (!IA()) ctx.propositions = [];
      dessiner();
    });
  };
})();
