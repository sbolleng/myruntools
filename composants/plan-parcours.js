// ===== Mon plan : le parcours « Construire mon plan » =====
//
// docs/module-preparation-specification.md, § 5.0. Un écran par question, dans la page Mon plan elle-même (colonne de 40 rem) :
// ton plan, ta course (et le chevauchement de deux Objectifs), niveau, blessures, volume, repère d'allure, ma semaine, début,
// récapitulatif. Les questions du coureur s'enregistrent dans Mon profil (profil.js) dès la réponse ; le rôle et la durée
// ne s'écrivent qu'à « Construire mon plan ».
//   mrtParcours.nouveau(ctx)          état d'un parcours (ctx.parcours), à créer quand la page l'ouvre
//   mrtParcours.dessiner(root, ctx)   dessine l'écran en cours ; ctx.parcours.fin() et ctx.parcours.fermer() : voir plan-saison.js
//   mrtParcours.visite                les mêmes écrans, un à la fois, dans les Premiers pas (premiers-pas.js) ; voir plus bas
// ctx : celui de renderSaison (courses, profil, id, mesures, edition, actualiser, lectureSeule).
(function () {
  const P = window.mrtPreparation, PR = () => window.mrtProfil;
  const { iso, parse, addDays, lundiDe, esc, roleDe, longue } = P;
  const auj = () => iso(new Date());
  // Le lundi d'un jour, ou le suivant : un plan commence toujours un lundi.
  const lundiSuivant = j => (lundiDe(j) === j ? j : addDays(lundiDe(j), 7));
  const semaines = (debut, jourJ) => Math.round((parse(lundiDe(jourJ)) - parse(debut)) / (7 * 86400000)) + 1;
  const ecartJours = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const nombreFr = n => String(n).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const ROLE = { objectif: 'Objectif', preparatoire: 'Préparatoire', plaisir: 'Plaisir' };

  // ----- Les courses -----
  const aVenir = c => c.etat === 'a_venir' && !!c.date && c.date >= auj();
  const sousTitre = c => (c.date_approx ? 'date à préciser' : longue(c.date)) + (Number(c.distance) ? ' · ' + nombreFr(Number(c.distance)) + ' km' : '') +
    (Number(c.dplus) ? ' · ' + nombreFr(Number(c.dplus)) + ' m D+' : '');
  // Début de la saison d'une course pour n semaines ; sa fin : la fin de sa récupération.
  const debutDe = (c, n) => (n ? addDays(lundiDe(c.date), -7 * (n - 1)) : lundiDe(c.date));
  const finDe = c => addDays(c.date, P.joursRecup(c));
  const autresObjectifs = (ctx, x) => ctx.courses.filter(c => c.id !== x.id && c.statut === 'confirmee' && aVenir(c) && roleDe(c) === 'objectif');
  // Les Objectifs dont la saison chevauche celle de la course choisie (durée conseillée de son format) : § 2.
  function conflits(ctx, x) {
    const d = debutDe(x, x.prepaFormat || x.prepaSemaines), f = finDe(x);
    return autresObjectifs(ctx, x).filter(o => debutDe(o, o.prepaSemaines) <= f && d <= finDe(o)).sort((a, b) => (a.date < b.date ? -1 : 1));
  }
  // Fourchette de distance d'une préparatoire pertinente avant un Objectif (§ 3.5) ; null : pas de règle (ultras : en attente).
  function fourchette(o) {
    const d = Number(o.distance) || 0;
    if (P.famille(o) === 'trail') return d >= 42 && d < 60 ? [21, 30] : null;
    return d >= 42 ? [21, 30] : d >= 21 ? [10, 15] : null;
  }
  // Rôle d'une course qui perd le rôle Objectif face à w : Préparatoire si les règles fixes le permettent, sinon Plaisir (§ 2, § 3.5).
  function rolePerdant(ctx, l, w) {
    if (l.date > w.date) return 'plaisir';
    const f = P.fenetreConseillee(w), r = fourchette(w), dist = Number(l.distance) || 0;
    if (!f || !r || P.famille(l) !== P.famille(w) || dist < r[0] || dist > r[1]) return 'plaisir';
    const sem = Math.floor(ecartJours(l.date, w.date) / 7);
    if (sem < f.min || sem > f.max) return 'plaisir';
    // Sans alerte en Préparatoire, w seul Objectif de la saison : l'avis le dit.
    const essai = Object.assign({}, ctx, { courses: ctx.courses.filter(c => c.id !== l.id && c.id !== w.id).map(c => (roleDe(c) === 'objectif' && c.date <= w.date && c.date >= l.date ? Object.assign({}, c, { role: 'plaisir' }) : c))
      .concat([Object.assign({}, w, { role: 'objectif', statut: 'confirmee' }), Object.assign({}, l, { role: 'preparatoire', statut: 'confirmee' })]) });
    const av = P.avisCourse(essai, Object.assign({}, l, { role: 'preparatoire', statut: 'confirmee' }));
    return av && av.niveau === 'conseillee' ? 'preparatoire' : 'plaisir';
  }
  // Une course en carte, comme sur la page Courses (sans lien ni inscription) : rôle et date complète, nom complet, lieu et format, distance.
  function carte(c, role, enCours) {
    const M = window.mrtCartes, dist = M.distance(c), info = M.lieuFormat(c);
    return '<article class="ob-carte sans-cpt pp-carte' + (enCours ? ' is-obj' : '') + '"><span class="ob-role' + (enCours ? ' is-obj' : '') + '">' + role + '</span><span class="ob-date">' + window.mrtFormat.date(c.date, { semaine: true }) + '</span>' +
      '<h3 class="ob-nom">' + M.nomHtml(c) + '</h3>' + (info ? '<p class="ob-info">' + esc(info) + '</p>' : '') +
      (dist ? '<div class="ob-lignes">' + M.ligne('Distance', '<span class="ob-val">' + esc(dist) + '</span>') + '</div>' : '') + '</article>';
  }
  const devient = (c, role) => esc(c.course) + ' devient ' + ROLE[role];

  // ----- Le parcours : la suite des écrans -----
  const PROFIL = ['niveau', 'engagement', 'blessures', 'volume', 'allure', 'semaine'];
  const TITRES = { plan: 'Ton plan', course: 'Ta course', distance: 'Ta distance', but: 'Ton but', conflit: 'Deux Objectifs se chevauchent', niveau: 'Ton niveau', engagement: 'Ton engagement', blessures: 'Tes blessures', volume: 'Ton volume actuel',
    allure: 'Repère d\'allure', semaine: 'Ta semaine', debut: 'Début', recap: 'Récapitulatif', prepa: 'Ta course préparatoire', avis: 'Ta course préparatoire' };
  const e = st => st.etat.entrainement || {};
  const semaineFaite = pr => !!PR().resumeCourse(pr) && PR().joursDe(pr, 'jours_course').length >= (pr.nb_sorties || 0);
  // Blessures : facultatif, posé une fois, au premier parcours (donc fait dès que le niveau l'est).
  const FAIT = { niveau: pr => !!pr.niveau, engagement: pr => !!pr.engagement, blessures: pr => !!(pr.niveau || pr.fragiles || pr.blessure), volume: pr => !!pr.volume_tranche && !!pr.sortie_tranche && !!pr.volume_max_tranche, allure: pr => PR().allureFaite(pr), semaine: semaineFaite };

  // opts.prepa : l'ajout d'une course préparatoire (§ 5.1, n° 27), pour l'Objectif opts.objectif ; opts.fenetre : la fenêtre conseillée d'abord.
  function nouveau(ctx, opts) {
    const etat = { id: ctx.id, mesures: ctx.mesures || {}, entrainement: ctx.profil || null, courses: ctx.courses };
    if (opts && opts.prepa) return { mode: 'prepa', pile: ['prepa'], filtre: 'confirmees', objectifId: opts.objectif, fenetre: !!opts.fenetre, etat, sauter: [] };
    // ✎ de la carte du maintien (§ 2.1) : l'écran Ta distance seul.
    if (opts && opts.distance) return { mode: 'forme', seul: true, pile: ['distance'], etat, sauter: [] };
    return { pile: ['plan'], filtre: 'confirmees', etat, sauter: null, reprise: lireSuite(ctx.id) };
  }
  // Les Premiers pas (spécification générale, § 5 bis) ont déjà posé les questions : la course, le but et le début, gardés dans l'onglet, passent ici ;
  // le parcours s'ouvre alors sur le récapitulatif (ou sur la première réponse qui manque). Effacés à « Construire mon plan ».
  const SUITE = 'mrt-parcours';
  function lireSuite(id) { try { const s = JSON.parse(sessionStorage.getItem(SUITE)); return s && s.id === id ? s : null; } catch (err) { return null; } }
  const oublierSuite = () => { try { sessionStorage.removeItem(SUITE); } catch (err) { /* stockage indisponible */ } };
  function reprendre(ctx, st) {
    const r = st.reprise, x = r && ctx.courses.find(c => c.id === r.course && aVenir(c) && !c.date_approx && !(roleDe(c) === 'objectif' && c.statut === 'confirmee'));
    st.reprise = null;
    if (!x) return;
    st.courseId = x.id;
    st.but = r.but || undefined;
    st.debut = departs(ctx, st, x).find(d => d.mode === r.debut) || null;
    st.sauter = [...new Set(st.sauter.concat('engagement'))]; // Équilibré d'office, à changer dans Mon profil
    const s = suite(ctx, st), fait = k => (k === 'plan' || k === 'course' ? true : k === 'but' ? !!(st.but && st.but.mode) : k === 'debut' ? !!st.debut : false);
    st.pile = ['plan', 'course', s.find(k => !fait(k))];
  }
  // L'avis d'une course si elle devenait Préparatoire (§ 3.5) : Conseillée, Possible ou Déconseillée.
  function avisPrepa(ctx, c) {
    const x = Object.assign({}, c, { role: 'preparatoire', statut: 'confirmee' });
    return P.avisCourse(Object.assign({}, ctx, { courses: ctx.courses.map(k => (k.id === c.id ? x : k)) }), x);
  }
  const AVIS = { conseillee: 'Conseillée', possible: 'Possible', deconseillee: 'Déconseillée' };
  const course = (ctx, st) => ctx.courses.find(c => c.id === st.courseId) || null;
  function suite(ctx, st) {
    if (st.mode === 'prepa') return ['prepa', 'avis'];
    if (st.seul) return ['distance'];
    const profil = PROFIL.filter(k => !(st.sauter || []).includes(k));
    if (st.mode === 'forme') return ['plan', 'distance'].concat(profil, ['recap']);
    const x = course(ctx, st);
    return ['plan', 'course'].concat(x && conflits(ctx, x).length ? ['conflit'] : [], profil, x ? ['but'] : [], ['debut', 'recap']);
  }
  // Distance d'entretien (§ 2.1) : la choisie, sinon celle du profil.
  const DISTANCES = [['courte', 'Pour reprendre, ou courir 10 km à l\'aise.'], ['moyenne', 'Pour tenir un semi.'], ['longue', 'Pour garder tes longues distances.']];
  const distanceDe = (ctx, st) => st.distance || (ctx.profil || {}).forme_distance || null;
  // Temps visé (§ 5.0 bis, 6 bis) : le temps estimé d'après le repère d'allure (Riegel), en h:mm:ss ; en trail, sur le km-effort.
  const estimeDe = (st, x) => (x && Number(x.distance) > 0 ? P.tempsEstime(e(st), P.estTrail(x) ? P.kmEffort(x) : Number(x.distance)) : null);
  // Plus gros volume sur 12 mois (n° Q7) : « Comme aujourd'hui » et les tranches au-dessus de la distance moyenne (toutes pour « Aucune idée »).
  const MANQUE_V = [['volume_tranche', 'distance moyenne'], ['sortie_tranche', 'plus longue séance'], ['volume_max_tranche', 'plus gros volume']];
  const ORDRE_V = ['0-20', '20-40', '40-60', '60-80', '80+'];
  const auDessus = (v, moy) => v === 'idem' || ORDRE_V.indexOf(v) > ORDRE_V.indexOf(moy);
  const chrono = m => window.mrtFormat.duree(Math.round(m) * 60);
  const courant = st => st.pile[st.pile.length - 1];
  function aller(st, k) { st.msg = ''; st.detail = false; st.pile.push(k); }
  function suivant(ctx, st) {
    if (st.mode === 'visite') { st.passe = true; return; } // les Premiers pas choisissent l'écran suivant
    if (st.depuisRecap && courant(st) !== 'recap') { st.depuisRecap = false; return aller(st, 'recap'); }
    const s = suite(ctx, st), i = s.indexOf(courant(st));
    aller(st, s[Math.min(i + 1, s.length - 1)]);
  }

  // Les courses de la saison après « Construire mon plan » : celles qui changent de rôle avec la course choisie (§ 2).
  function changements(ctx, st, x) {
    const cs = conflits(ctx, x);
    return st.garder ? [] : cs.map(o => ({ course: o, role: rolePerdant(ctx, o, x) }));
  }

  // Écran « Début » : les départs possibles (§ 5.0, écran 8).
  function departs(ctx, st, x) {
    const ch = changements(ctx, st, x), restent = autresObjectifs(ctx, x).filter(o => !ch.some(k => k.course.id === o.id) && o.date < x.date).sort((a, b) => (a.date < b.date ? 1 : -1));
    const avant = restent[0] || null, lundi = lundiSuivant(auj());
    const mini = avant ? lundiSuivant(addDays(finDe(avant), 1)) : lundi;
    const des = mini > lundi ? mini : lundi, n = x.prepaFormat, conseil = n ? debutDe(x, n) : null;
    const opts = [];
    // « Plan de 16 semaines », dessous la date de départ, rien de plus ; la durée conseillée porte « Recommandée ».
    // Sous le minimum du format (§ 5.0) : dit à la suite de la date.
    const minFormat = P.minimumDe(x);
    const plan = (mode, k, debut, reco) => ({ mode, n: k, debut, reco, titre: 'Plan de ' + k + (k > 1 ? ' semaines' : ' semaine'),
      sous: 'à partir du ' + longue(debut) + (minFormat && k < minFormat ? ' · plan court, ' + minFormat + ' semaines au minimum' : '') });
    if (conseil && conseil >= des) {
      opts.push(plan('conseillee', n, conseil, true));
      if (des < conseil) opts.push(plan('lundi', semaines(des, x.date), des));
    } else opts.push(plan('lundi', semaines(des, x.date), des));
    opts.push({ mode: 'perso', titre: 'Personnaliser', sous: 'Régler les phases semaine par semaine' });
    return opts;
  }

  // ----- Les écrans -----
  const choix = (attr, val, on, html, desactive) => '<button type="button" class="ps-choix' + (on ? ' is-on' : '') + '" ' + attr + '="' + esc(val) + '"' + (desactive ? ' disabled' : '') + '>' + html + '<i aria-hidden="true">✓</i></button>';
  const texte = (t, sous) => (sous ? '<span class="ps-choix-t"><span>' + t + '</span><small>' + sous + '</small></span>' : t);
  const pastille = (attr, val, on, lib) => '<button type="button" class="mrt-pastille" ' + attr + '="' + esc(val) + '" aria-pressed="' + on + '">' + lib + '</button>';
  const continuer = '<div class="pp-pied"><button type="button" class="mrt-btn is-principal" data-pp="continuer">Continuer</button></div>';

  // Récapitulatif (§ 5.0 bis) : la sortie longue limitée par le temps disponible (n° Q9) ; la semaine 1 au-delà de 120 % de
  // la semaine déclarée (n° Q11), en heures à la vitesse d'endurance. Texte discret, rien de bloqué.
  function avertissements(ctx, st, x) {
    const pr = e(st), d = st.debut || {}, out = [], lim = P.limiteDispo(pr, x);
    if (lim) out.push('Sortie longue limitée à ' + chrono(lim.limite) + ' par ton temps disponible (' + chrono(lim.conseille) + ' conseillées).');
    if (d.debut && d.n) {
      try {
        const plan = P.planDe(x, null, d.n), t = plan && P.trajectoire(Object.assign({}, ctx, { profil: pr }), plan, d.debut), w = t && [...t.semaines.values()],
          i1 = w ? w.findIndex(z => z.phase !== 'recuperation') : -1, w1 = i1 < 0 ? null : w[i1]; // une semaine de récupération ne dit rien de la charge
        const ve = P.vitesseEndurance(pr), h10 = km => chrono(Math.round(km / ve * 6) * 10);
        if (w1 && t.v0 > 0 && w1.volume > 1.2 * t.v0) out.push('Semaine ' + (i1 + 1) + ' : ' + h10(w1.volume) + ' de course, environ ' + h10(t.v0) + ' aujourd\'hui.');
      } catch (err) { console.warn(err); }
    }
    return out.map(m => '<p class="pp-note">' + esc(m) + '</p>').join('');
  }

  function ecran(ctx, st) {
    const k = courant(st), pr = e(st), x = course(ctx, st), PRf = PR();
    if (k === 'prepa') {
      // Les courses entre aujourd'hui et l'Objectif, la fenêtre conseillée d'abord ; chacune avec son avis en Préparatoire.
      const o = ctx.courses.find(c => c.id === st.objectifId), sg = o && P.suggestion(ctx, o);
      const dans = c => !!sg && c.date >= sg.debut && c.date <= sg.fin;
      const cs = !o ? [] : ctx.courses.filter(c => aVenir(c) && c.id !== o.id && c.date < o.date && roleDe(c) !== 'objectif' &&
        (st.filtre === 'toutes' ? ['confirmee', 'option', 'a_surveiller'].includes(c.statut) : c.statut === 'confirmee'))
        .sort((a, b) => (st.fenetre && dans(a) !== dans(b) ? (dans(a) ? -1 : 1) : a.date < b.date ? -1 : 1));
      return '<div class="pp-tete"><div class="ps-coches">' + pastille('data-filtre', 'confirmees', st.filtre !== 'toutes', 'Confirmées') + pastille('data-filtre', 'toutes', st.filtre === 'toutes', 'Toutes') + '</div>' +
        (ctx.edition ? '<button type="button" class="ob-ajout mrt-btn is-principal" data-pp="ajouter" title="Ajouter une course" aria-label="Ajouter une course"><svg class="ob-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>Course</button>' : '') + '</div>' +
        (sg ? '<p class="pp-note">Conseillée avant ' + esc(o.course) + ' : ' + sg.fenetre.texte + ', du ' + longue(sg.debut) + ' au ' + longue(sg.fin) + '.</p>' : '') +
        (cs.length ? '<div class="ps-groupe-l">' + cs.map(c => { const av = avisPrepa(ctx, c) || {};
          return choix('data-prepa-c', c.id, false, texte('<b>' + esc(c.course) + '</b>' + (roleDe(c) ? ' <span class="pp-role is-discret">' + ROLE[roleDe(c)] + '</span>' : '') +
            (av.niveau ? ' <span class="pp-avis is-' + av.niveau + '">' + AVIS[av.niveau] + '</span>' : ''), sousTitre(c) + (av.niveau ? '<span class="pp-pourquoi">' + esc(P.commentaireAvis(av)) + '</span>' : ''))); }).join('') + '</div>'
          : '<p class="pp-vide">' + (st.filtre === 'toutes' ? 'Aucune course avant ' + esc(o ? o.course : 'l\'Objectif') + '.' : 'Aucune course confirmée avant ' + esc(o ? o.course : 'l\'Objectif') + '.') + '</p>');
    }
    if (k === 'avis') {
      // Déconseillée en Préparatoire : la raison, la course, « Ajouter en Plaisir » (conseillé) ou « Ajouter quand même en Préparatoire ».
      const av = avisPrepa(ctx, x) || {}, nomS = c => '<b>' + esc(c.course) + '</b>';
      return '<p class="pp-alerte" role="alert">' + window.mrtIcone.attention + '<span>' + (av.alerte ? P.texteAlerte(av.alerte, nomS) : 'Déconseillée en Préparatoire') + '</span></p>' +
        (av.niveau ? '<p class="pp-note">' + esc(P.commentaireAvis(av)) + '</p>' : '') +
        carte(x, 'Déconseillée en Préparatoire', false) +
        '<div class="pp-pied pp-deux"><button type="button" class="mrt-btn" data-avis="preparatoire">Ajouter quand même en Préparatoire</button><button type="button" class="mrt-btn is-principal" data-avis="plaisir">Ajouter en Plaisir</button></div>';
    }
    if (k === 'plan') return '<p class="pp-accroche">Tes semaines jusqu\'à ta course, séance par séance.</p><p class="pp-note pp-invite">Quel est ton objectif ?</p><div class="ps-groupe-l">' + choix('data-plan', 'course', st.mode !== 'forme' && st.pile.length > 1, texte('Une course ou un trail', 'Préparer une course de ta saison.')) +
      choix('data-plan', 'forme', st.mode === 'forme', texte('Me maintenir en forme', 'Garder ton niveau, sans course visée.')) + '</div>';
    if (k === 'distance') {
      const d = distanceDe(ctx, st);
      return '<div class="ps-groupe-l">' + DISTANCES.map(([v, sous]) => { const c = P.MAINTIEN[v];
        return choix('data-dist', v, d === v, texte(c.nom + ' · ' + c.km + (v === 'courte' ? ' <span class="pp-role">Recommandée</span>' : ''), sous)); }).join('') + '</div>';
    }
    if (k === 'but') {
      // Finir, ou Viser un temps : le champ prérempli par le temps estimé ; plus de 5 % plus rapide que l'estimé, une note.
      const est = estimeDe(st, x), b = st.but || (st.but = { mode: Number(x.temps_vise_s) > 0 ? 'temps' : null, val: Number(x.temps_vise_s) > 0 ? PRf.enTemps(x.temps_vise_s) : est ? PRf.enTemps(est) : '' });
      const s0 = PRf.secondes(b.val), ambitieux = est && s0 > 0 && s0 < 0.95 * est;
      return '<div class="ps-groupe-l">' + choix('data-but', 'finir', b.mode === 'finir', texte('Finir', 'Arriver au bout, à ton rythme.')) + choix('data-but', 'temps', b.mode === 'temps', texte('Viser un temps', 'Tes allures suivent le temps que tu vises.')) + '</div>' +
        (b.mode === 'temps' ? '<form class="ps-valeur pp-form" novalidate><label class="cal-champ"><span>Temps visé</span><input class="mrt-champ" name="but" ' + window.mrtFormat.ATTR_DUREE + ' value="' + esc(b.val) + '"></label>' +
          (est ? '<p class="pp-note">Estimé d\'après ' + esc(PRf.resumeAllure(e(st)) || '') + ' : ' + PRf.enTemps(est) + '.</p>' : '') +
          (ambitieux ? '<p class="pp-note">Temps ambitieux : les allures suivront ce temps.</p>' : '') + '</form>' + continuer : '');
    }
    if (k === 'course') {
      const ajout = ctx.edition ? '<button type="button" class="ob-ajout mrt-btn is-principal" data-pp="ajouter" title="Ajouter une course" aria-label="Ajouter une course"><svg class="ob-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>Course</button>' : '';
      // Aucune course à venir : la page vide commune (design, § 1), sans filtres ; aucune confirmée mais d'autres : « Toutes » d'office.
      const venir = ctx.courses.filter(c => aVenir(c) && ['confirmee', 'option', 'a_surveiller'].includes(c.statut));
      if (!venir.length) return window.mrtVide('Aucune course à venir.' + (ctx.edition ? ' Ajoute celle que tu veux préparer.' : ''), ajout);
      if (!st.filtreVu) { st.filtreVu = true; if (!venir.some(c => c.statut === 'confirmee')) st.filtre = 'toutes'; }
      const cs = ctx.courses.filter(c => aVenir(c) && (st.filtre === 'toutes' ? ['confirmee', 'option', 'a_surveiller'].includes(c.statut) : c.statut === 'confirmee')).sort((a, b) => (a.date < b.date ? -1 : 1));
      return '<div class="pp-tete"><div class="ps-coches">' + pastille('data-filtre', 'confirmees', st.filtre !== 'toutes', 'Confirmées') + pastille('data-filtre', 'toutes', st.filtre === 'toutes', 'Toutes') + '</div>' +
        ajout + '</div>' +
        (cs.length ? '<div class="ps-groupe-l">' + cs.map(c => choix('data-course', c.id, c.id === st.courseId,
          texte('<b>' + esc(c.course) + '</b>' + (roleDe(c) === 'objectif' && c.statut === 'confirmee' ? ' <span class="pp-role">Objectif</span>' : ''), sousTitre(c)))).join('') + '</div>'
          : '<p class="pp-vide">' + (st.filtre === 'toutes' ? 'Aucune course à venir.' : 'Aucune course confirmée à venir.') + '</p>');
    }
    if (k === 'conflit') {
      // L'alerte, puis deux colonnes : l'Objectif en cours (ou ceux), la course choisie ; sous chacune, son bouton et ce que devient l'autre.
      const cs = conflits(ctx, x), w = cs.find(o => o.date > x.date) || null, rx = w ? rolePerdant(ctx, x, w) : 'plaisir', plus = cs.length > 1;
      const colonne = (cartes, act, lib, suite) => '<div class="pp-c-col">' + cartes + '<button type="button" class="mrt-btn is-actif" data-conflit="' + act + '">' + lib + '</button><p class="pp-note">' + suite + '</p></div>';
      return '<p class="pp-alerte" role="alert">' + window.mrtIcone.attention + 'Attention : deux Objectifs se chevauchent</p><div class="pp-conflit">' +
        colonne(cs.map(o => carte(o, 'Objectif en cours', true)).join(''), 'garder', plus ? 'Garder les Objectifs en cours' : 'Garder l\'Objectif en cours', devient(x, rx)) +
        colonne(carte(x, 'Nouvel Objectif', false), 'prendre', plus ? 'Remplacer les Objectifs en cours' : 'Remplacer l\'Objectif en cours', cs.map(o => devient(o, rolePerdant(ctx, o, x))).join(' · ')) + '</div>';
    }
    if (k === 'engagement') return '<div class="ps-groupe-l">' + PRf.ECHELLES.engagement.map(([v, lib, sous]) => choix('data-val', v, pr.engagement === v,
      texte(esc(lib) + (v === 'equilibre' ? ' <span class="pp-role">Recommandée</span>' : ''), esc(sous)))).join('') + '</div>';
    if (k === 'niveau') return '<div class="ps-groupe-l">' + PRf.ECHELLES.niveau.map(([v, lib]) => choix('data-val', v, pr.niveau === v, PRf.choixTexte('niveau', v, lib))).join('') + '</div>';
    if (k === 'blessures') {
      // Points fragiles (durables, antécédents compris) ; « Blessé en ce moment ? » Non (d'office) ou Oui, et alors « Quoi et où ? » ; la date : celle du jour.
      const bz = st.bless || (st.bless = { fragiles: pr.fragiles || '', oui: !!pr.blessure, blessure: pr.blessure || '' });
      return '<form class="ps-valeur pp-form" novalidate><label class="cal-champ"><span>Points fragiles et blessures passées</span><textarea class="mrt-champ" name="fragiles" maxlength="300" rows="2" placeholder="ex. tendinite d\'Achille en 2024, genou droit sensible">' + esc(bz.fragiles) + '</textarea></label>' +
          '<div class="cal-champ pp-blesse"><span>Blessé en ce moment ?</span><div class="ps-coches">' + pastille('data-blesse', 'non', !bz.oui, 'Non') + pastille('data-blesse', 'oui', bz.oui, 'Oui') + '</div></div>' +
          (bz.oui ? '<label class="cal-champ"><span>Quoi et où ?</span><textarea class="mrt-champ" name="blessure" maxlength="300" rows="2" placeholder="ex. entorse de la cheville droite">' + esc(bz.blessure) + '</textarea></label>' : '') +
          '</form>' + continuer;
    }
    if (k === 'volume') {
      const grp = (cle, lib) => '<div class="ps-sem-q"><p class="cal-champ"><span>' + lib + '</span></p><div class="ps-coches">' + PRf.ECHELLES[cle].map(([v, l]) => pastille('data-vol', cle + '|' + v, pr[cle] === v, l)).join('') + '</div></div>';
      return '<div class="ps-groupe-l">' + grp('volume_tranche', 'Distance moyenne par semaine') + grp('sortie_tranche', 'Plus longue séance récente') +
        '<div class="ps-sem-q"><p class="cal-champ"><span>Plus gros volume par semaine, sur 12 mois</span></p><div class="ps-coches">' +
        PRf.ECHELLES.volume_max_tranche.filter(([v]) => auDessus(v, pr.volume_tranche)).map(([v, l]) => pastille('data-vol', 'volume_max_tranche|' + v, pr.volume_max_tranche === v, l)).join('') + '</div></div></div>' +
        // Ce qui manque, à côté du bouton grisé (audit n° 2, lot 8) : la phrase disparaît quand les trois réponses y sont.
        '<div class="pp-pied">' + (FAIT.volume(pr) ? '' : '<p class="pp-manque">À choisir : ' + MANQUE_V.filter(([c]) => !pr[c]).map(([, l]) => l).join(', ') + '</p>') +
        '<button type="button" class="mrt-btn is-principal" data-pp="continuer"' + (FAIT.volume(pr) ? '' : ' disabled') + '>Continuer</button></div>';
    }
    if (k === 'allure') {
      const t = st.allure || pr.allure_type || null, champ = PRf.CHAMP_TEMPS[t];
      const val = st.allureVal != null ? st.allureVal : t === 'vma' ? PRf.virgule(pr.vma) : champ ? PRf.enTemps(pr[champ]) : '';
      const LIB = [['vma', 'VMA'], ['5km', '5 km'], ['10km', '10 km'], ['semi', 'Semi'], ['marathon', 'Marathon'], ['inconnu', 'Je ne sais pas']];
      return '<div class="ps-coches pp-types">' + LIB.map(([v, l]) => pastille('data-allure', v, t === v, l)).join('') + '</div>' +
        (t && t !== 'inconnu' ? '<form class="ps-valeur pp-form" novalidate><label class="cal-champ"><span>' + (t === 'vma' ? 'VMA (km/h)' : 'Temps') + '</span><input class="mrt-champ" name="valeur" ' + (t === 'vma' ? 'inputmode="decimal" placeholder="ex. 15,5"' : window.mrtFormat.ATTR_DUREE) +
          ' value="' + esc(val) + '"></label>' +
          (st.palmares && st.palmares.type === t ? '<p class="pp-note">Palmarès · ' + window.mrtFormat.date(st.palmares.course.date, { annee: true }) + '</p>' : '') + '</form>' +
          '<p class="pp-note">Ton niveau d\'aujourd\'hui, pas un ancien record.</p>' + continuer
        : t === 'inconnu' ? '<p class="pp-note">Un test de 6 min te sera proposé la première semaine.</p>' + continuer : '');
    }
    if (k === 'semaine') {
      const b = st.sem || (st.sem = { jc: PRf.joursDe(pr, 'jours_course'), ns: pr.nb_sorties == null ? '' : String(pr.nb_sorties), jl: pr.jour_long || null,
        ds: Number(pr.duree_max_semaine_min) || 0, dl: Number(pr.duree_max_longue_min) || 0 });
      const q = (lib, html) => '<div class="ps-sem-q"><p class="cal-champ"><span>' + lib + '</span></p><div class="ps-coches">' + html + '</div></div>';
      return '<section class="mrt-section"><h2 class="mrt-section-titre">Course</h2><div class="ps-groupe-l">' +
        q('Jours possibles', PRf.JOURS_COURTS.map((j, i) => pastille('data-jc', i + 1, b.jc.includes(i + 1), j)).join('')) +
        '<label class="ps-sem-q ps-chiffre"><span>Séances maximum par semaine</span><input class="mrt-champ" name="nb_sorties" inputmode="numeric" maxlength="1" placeholder="1 à 7" value="' + esc(b.ns) + '"></label>' +
        q('Sortie longue', b.jc.map(n => pastille('data-long', n, b.jl === n, PRf.JOURS_COURTS[n - 1])).join('') + pastille('data-long', 0, !b.jl, 'Peu importe')) +
        q('Durée max d\'une séance en semaine', PRf.DUREES_SEMAINE.map(([v, l]) => pastille('data-ds', v, b.ds === v, l)).join('')) +
        q('Durée max de la sortie longue', PRf.DUREES_LONGUE.map(([v, l]) => pastille('data-dl', v, b.dl === v, l)).join('')) + '</div></section>' + continuer;
    }
    if (k === 'debut') return '<div class="ps-groupe-l">' + departs(ctx, st, x).map((o, i) => choix('data-debut', i, st.debut && st.debut.mode === o.mode,
      texte(o.titre + (o.reco ? ' <span class="pp-role">Recommandée</span>' : ''), o.sous))).join('') + '</div>';
    // Récapitulatif : une ligne par réponse, chacune ramène à son écran.
    const d = st.debut || {};
    const niveauLib = pr.niveau ? PRf.libelleDe('niveau', pr.niveau) + ' · ' + PRf.libelleDe('engagement', pr.engagement || 'equilibre') : null;
    const lignesProfil = [['niveau', 'Niveau', niveauLib], ['blessures', 'Blessures', pr.blessure ? 'En ce moment : ' + pr.blessure : pr.fragiles || 'Rien à signaler'],
      ['volume', 'Volume', pr.volume_tranche && pr.sortie_tranche ? PRf.libelleDe('volume_tranche', pr.volume_tranche) + ' · ' + PRf.libelleDe('sortie_tranche', pr.sortie_tranche) : null],
      ['allure', 'Repère d\'allure', PRf.resumeAllure(pr)], ['semaine', 'Ta semaine', PRf.resumeCourse(pr)]];
    const recapHtml = lignes => '<div class="ps-groupe-l pp-recap">' + lignes.map(([q, lib, r]) => '<button type="button" class="ps-ligne-q" data-recap="' + q + '"><span>' + lib + '</span><span class="ps-rep' + (r ? '' : ' is-a-faire') + '">' + esc(r || 'À renseigner') + '</span><i aria-hidden="true">›</i></button>').join('') + '</div>';
    // Pendant la construction, à gauche du bouton grisé : les traits de l'attente seuls le temps d'enregistrer, puis la phrase quand l'IA propose les séances.
    const pied = '<div class="pp-pied">' + (st.attente ? '<p class="pp-attente">' + window.mrtPatience('MyRunTools prépare tes séances avec l\'IA…' + (ctx.ia && ctx.ia.blocs > 1 ? ' (bloc ' + ctx.ia.bloc + ' sur ' + ctx.ia.blocs + ')' : ''), 'ligne') + '</p>' : st.encours ? window.mrtPatience('Construction en cours…') : '') +
      window.mrtBoutonIA('Construire mon plan', 'data-pp="construire"' + (st.encours ? ' disabled' : ''), { principal: true }) + '</div>';
    if (st.mode === 'forme') {
      const dist = distanceDe(ctx, st), c = P.MAINTIEN[dist];
      return '<h2 class="ps-titre">Me maintenir en forme</h2><p class="ps-sous">' + (c ? esc(c.nom + ' · ' + c.km) + ' · ' : '') + 'à partir du ' + longue(lundiSuivant(auj())) + '</p>' +
        recapHtml([['distance', 'Distance', c ? c.nom + ' · ' + c.km : null]].concat(lignesProfil)) + pied;
    }
    const lignes = [['niveau', 'Niveau', niveauLib], ['blessures', 'Blessures', pr.blessure ? 'En ce moment : ' + pr.blessure : pr.fragiles || 'Rien à signaler'],
      ['volume', 'Volume', pr.volume_tranche && pr.sortie_tranche ? PRf.libelleDe('volume_tranche', pr.volume_tranche) + ' · ' + PRf.libelleDe('sortie_tranche', pr.sortie_tranche) : null],
      ['allure', 'Repère d\'allure', PRf.resumeAllure(pr)], ['semaine', 'Ta semaine', PRf.resumeCourse(pr)],
      ['debut', 'Début', d.mode === 'perso' ? 'Personnalisé' : d.debut ? longue(d.debut) + ' · ' + d.n + (d.n > 1 ? ' semaines' : ' semaine') : null]]
      .concat(st.but && st.but.mode ? [['but', 'But', st.but.mode === 'temps' ? 'Viser un temps · ' + st.but.val : 'Finir']] : []);
    const cs = changements(ctx, st, x);
    return '<h2 class="ps-titre">' + esc(x.course) + '</h2><p class="ps-sous">' + longue(x.date) + (d.n ? ' · ' + d.n + (d.n > 1 ? ' semaines' : ' semaine') : '') + (Number(x.distance) ? ' · ' + nombreFr(Number(x.distance)) + ' km' : '') + '</p>' +
      (cs.length ? '<p class="pp-note">' + cs.map(c => devient(c.course, c.role)).join(' · ') + '</p>' : '') +
      '<div class="ps-groupe-l pp-recap">' + lignes.map(([q, lib, r]) => '<button type="button" class="ps-ligne-q" data-recap="' + q + '"><span>' + lib + '</span><span class="ps-rep' + (r ? '' : ' is-a-faire') + '">' + esc(r || 'À renseigner') + '</span><i aria-hidden="true">›</i></button>').join('') + '</div>' +
      avertissements(ctx, st, x) +
      pied;
  }

  function dessiner(root, ctx) {
    const st = ctx.parcours;
    // Les questions déjà répondues sont sautées : décidé une fois, au premier dessin où le profil est connu.
    if (!st.sauter) {
      if (ctx.profil === undefined) { root.innerHTML = '<div class="pp mrt-cadre"></div>'; return; }
      st.etat.entrainement = ctx.profil;
      st.sauter = PROFIL.filter(k => FAIT[k](ctx.profil || {}));
      if (st.reprise) reprendre(ctx, st);
    }
    st.etat.courses = ctx.courses;
    // Une course dont la date vient d'être précisée : elle est choisie, le parcours continue.
    if (st.attenteDate) {
      const c = ctx.courses.find(x => x.id === st.attenteDate);
      if (c && !c.date_approx) { st.attenteDate = null; st.courseId = c.id; if (st.mode === 'prepa') return void choisirPrepa(ctx, st, c.id); suivant(ctx, st); }
    }
    // Une course ajoutée depuis l'écran « Ta course » : elle est choisie, le parcours continue.
    if (st.avantAjout) {
      const nv = ctx.courses.find(c => !st.avantAjout.includes(c.id) && aVenir(c));
      st.avantAjout = null;
      if (nv) { st.courseId = nv.id; if (st.mode === 'prepa') return void choisirPrepa(ctx, st, nv.id); suivant(ctx, st); }
    }
    const k = courant(st), s = suite(ctx, st), i = Math.max(0, s.indexOf(k)), pct = Math.round(100 * i / (s.length - 1));
    if (k === 'allure') prefillir(st);
    const fermable = st.mode === 'prepa' || P.enMaintien(ctx.profil) || !!P.derniereCourue(P.planSaison(ctx)) || ctx.courses.some(c => c.statut === 'confirmee' && aVenir(c) && roleDe(c) === 'objectif');
    root.innerHTML = '<div class="pp mrt-cadre" data-ecran="' + k + '"><div class="pp-barre">' +
      (st.pile.length > 1 ? '<button type="button" class="mrt-rond" data-pp="retour" aria-label="Écran précédent" title="Retour">' + window.mrtIcone.gauche + '</button>' : '<span class="pp-place"></span>') +
      '<span class="pp-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></span>' +
      (fermable ? '<button type="button" class="mrt-rond is-fermer" data-pp="fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button>' : '<span class="pp-place"></span>') + '</div>' +
      (k === 'conflit' || k === 'avis' ? '' : '<p class="fc-libelle">' + TITRES[k] + '</p>') + '<p class="ps-msg" role="alert">' + esc(st.msg || '') + '</p>' + ecran(ctx, st) + '</div>';
    const champ = root.querySelector('.pp-form [name]');
    if (champ && k === 'allure') champ.focus({ preventScroll: true });
  }

  // Repère d'allure : un résultat du Palmarès de moins de 12 mois, prérempli (la première fois, s'il n'y a pas encore de repère).
  function prefillir(st) {
    if (st.palmares !== undefined) return;
    st.palmares = PR().duPalmares(st.etat) || null;
    if (st.palmares && !PR().allureFaite(e(st))) { st.allure = st.palmares.type; st.allureVal = PR().enTemps(st.palmares.s); }
  }

  // ----- Les Premiers pas (premiers-pas.js) : les mêmes écrans et les mêmes enregistrements, un à la fois, sans la barre ni le cadre -----
  //   visite.ouvrir(ctx)              à l'ouverture ; ctx.profil connu ; ctx.redessiner() après chaque réponse (visite.passee(ctx) : l'écran est fini)
  //   visite.manquent(ctx)            les questions du profil encore sans réponse (l'engagement n'est pas posé : Équilibré, à changer dans Mon profil)
  //   visite.dessiner(el, ctx, k, id) l'écran k ; id : la course, pour « Ton but » et « Début »
  //   visite.garder(ctx)              le but et le début, pour Mon plan (lireSuite) ; visite.faite(ctx) : les deux sont choisis
  const visite = {
    ouvrir(ctx) { ctx.parcours = { mode: 'visite', pile: [''], sauter: [], etat: { id: ctx.id, mesures: ctx.mesures || {}, entrainement: ctx.profil || null, courses: ctx.courses } }; },
    manquent: ctx => PROFIL.filter(k => k !== 'engagement' && !FAIT[k](ctx.profil || {})),
    passee(ctx) { const st = ctx.parcours, p = !!st.passe; st.passe = false; return p; },
    dessiner(el, ctx, k, id) {
      const st = ctx.parcours;
      st.etat.courses = ctx.courses;
      if (id !== st.courseId) { st.courseId = id; st.but = undefined; st.debut = null; }
      if (courant(st) !== k) { st.pile = [k]; st.msg = ''; }
      if (k === 'allure') prefillir(st);
      el.innerHTML = '<div class="pp" data-ecran="' + k + '"><p class="ps-msg" role="alert">' + esc(st.msg || '') + '</p>' + ecran(ctx, st) + '</div>';
      brancher(el, ctx);
      const champ = el.querySelector('.pp-form [name="valeur"], .pp-form [name="but"]');
      if (champ) champ.focus({ preventScroll: true });
    },
    faite: ctx => { const st = ctx.parcours; return !!(st.courseId && st.but && st.but.mode && st.debut); },
    garder(ctx) {
      const st = ctx.parcours;
      if (!st.courseId) return;
      try { sessionStorage.setItem(SUITE, JSON.stringify({ id: ctx.id, course: st.courseId, but: st.but && st.but.mode ? st.but : null, debut: st.debut ? st.debut.mode : null })); } catch (err) { /* Mon plan reposera ces deux questions */ }
    }
  };

  // ----- Les réponses -----
  async function ranger(ctx, st, champs) {
    if (!(await PR().ranger(st.etat, 'entrainement', champs))) { st.msg = 'Enregistrement impossible pour l\'instant.'; return false; }
    ctx.profil = st.etat.entrainement;
    st.msg = '';
    return true;
  }

  function brancher(root, ctx) {
    if (root.__parcours) return;
    root.__parcours = true;
    const redessiner = () => ctx.redessiner();
    // Les champs d'une semaine : relus avant chaque redessin (le chiffre tapé reste).
    const lireSemaine = st => { const n = root.querySelector('.pp [name="nb_sorties"]'); if (n && st.sem) st.sem.ns = n.value.trim(); };
    root.addEventListener('input', ev => { const st = ctx.parcours; if (st && ev.target.name === 'valeur') st.allureVal = ev.target.value; });
    // Entrée dans un champ (repère d'allure, temps visé) : comme « Continuer », sans recharger la page.
    root.addEventListener('submit', ev => { const c = ev.target.closest('.pp') && root.querySelector('[data-pp="continuer"]'); if (!c) return; ev.preventDefault(); c.click(); });
    root.addEventListener('click', async ev => {
      const st = ctx.parcours;
      if (!st || !ev.target.closest('.pp')) return;
      const t = ev.target, b = sel => t.closest(sel), x = course(ctx, st), PRf = PR();
      const act = b('[data-pp]') && b('[data-pp]').dataset.pp;
      if (act === 'retour') { lireSemaine(st); st.pile.pop(); st.msg = ''; st.detail = false; st.depuisRecap = false; return redessiner(); }
      if (act === 'fermer') { ctx.parcours = null; return redessiner(); }
      if (b('[data-plan]')) { const forme = b('[data-plan]').dataset.plan === 'forme'; st.mode = forme ? 'forme' : undefined; aller(st, forme ? 'distance' : 'course'); return redessiner(); }
      if (b('[data-dist]')) {
        st.distance = b('[data-dist]').dataset.dist;
        // Depuis ✎ (maintien déjà en place) : la distance s'enregistre aussitôt, le plan est mis à jour (§ 6) ; retour au plan.
        if (st.seul) { if (await ranger(ctx, st, { forme_distance: st.distance })) { ctx.parcours = null; return ctx.actualiser(); } return redessiner(); }
        suivant(ctx, st); return redessiner();
      }
      if (b('[data-but]')) {
        const v = b('[data-but]').dataset.but, f = root.querySelector('.pp-form [name="but"]');
        if (f) st.but.val = f.value;
        st.but.mode = v; st.msg = '';
        if (v === 'finir') suivant(ctx, st);
        return redessiner();
      }
      if (act === 'continuer' && courant(st) === 'but') {
        const v = root.querySelector('.pp-form [name="but"]').value, sec = PRf.secondes(v);
        st.but.val = v;
        if (sec === null || Number.isNaN(sec) || sec < 600 || sec > 86400) { st.msg = 'Le temps visé s\'écrit 01:40:00.'; return redessiner(); }
        suivant(ctx, st); return redessiner();
      }
      if (b('[data-filtre]')) { st.filtre = b('[data-filtre]').dataset.filtre; return redessiner(); }
      if (act === 'ajouter' && ctx.edition) { st.avantAjout = ctx.courses.map(c => c.id); return ctx.edition.ajouter({ defauts: { statut: 'confirmee' } }); }
      if (b('[data-prepa-c]')) {
        const id = b('[data-prepa-c]').dataset.prepaC;
        if (ctx.edition && (ctx.courses.find(c => c.id === id) || {}).date_approx) { st.attenteDate = id; return ctx.edition.modifier(id); }
        return choisirPrepa(ctx, st, id);
      }
      if (b('[data-avis]')) return mettreRole(ctx, st, x, b('[data-avis]').dataset.avis);
      if (b('[data-course]') && ctx.edition && (ctx.courses.find(c => c.id === b('[data-course]').dataset.course) || {}).date_approx) {
        // Seul le mois est connu : la fiche de la course s'ouvre pour préciser la date ; enregistrée, la course est choisie.
        st.attenteDate = b('[data-course]').dataset.course; return ctx.edition.modifier(st.attenteDate);
      }
      if (b('[data-course]')) { const id = b('[data-course]').dataset.course; if (id !== st.courseId) { st.debut = null; st.garder = false; } st.courseId = id; suivant(ctx, st); return redessiner(); }
      if (b('[data-conflit]')) {
        if (b('[data-conflit]').dataset.conflit === 'prendre') { st.garder = false; suivant(ctx, st); return redessiner(); }
        // Garder l'autre Objectif : la course choisie prend son rôle aussitôt, retour au plan.
        const cs = conflits(ctx, x), w = cs.find(o => o.date > x.date) || null, r = w ? rolePerdant(ctx, x, w) : 'plaisir';
        const { error } = await window.mrtSupabase.from('courses').update({ role: r }).eq('id', x.id);
        if (error) { console.warn(error); st.msg = 'Enregistrement impossible pour l\'instant.'; return redessiner(); }
        ctx.parcours = null;
        return ctx.actualiser();
      }
      if (b('[data-val]') && ['niveau', 'engagement'].includes(courant(st))) { if (await ranger(ctx, st, { [courant(st)]: b('[data-val]').dataset.val })) suivant(ctx, st); return redessiner(); }
      // Les champs tapés restent quand l'écran se redessine.
      const lireBless = () => { const f = root.querySelector('.pp-form'); if (f && st.bless) { st.bless.fragiles = f.fragiles.value; if (f.blessure) st.bless.blessure = f.blessure.value; } };
      if (b('[data-blesse]') && st.bless) { lireBless(); st.bless.oui = b('[data-blesse]').dataset.blesse === 'oui'; st.msg = ''; return redessiner(); }
      if (act === 'continuer' && courant(st) === 'blessures') {
        lireBless();
        const bz = st.bless, bl = bz.oui ? bz.blessure.trim() : '', pr0 = e(st);
        if (bz.oui && !bl) { st.msg = 'Décris la blessure, ou réponds « Non ».'; return redessiner(); }
        // La date de début : gardée si la blessure ne change pas, sinon celle du jour (modifiable dans Mon profil).
        const debut = !bl ? null : bl === (pr0.blessure || '') && pr0.blessure_debut ? pr0.blessure_debut : auj();
        if (await ranger(ctx, st, { fragiles: bz.fragiles.trim() || null, blessure: bl || null, blessure_debut: debut })) { st.bless = null; suivant(ctx, st); }
        return redessiner();
      }
      if (b('[data-vol]')) {
        const [cle, v] = b('[data-vol]').dataset.vol.split('|');
        await ranger(ctx, st, { [cle]: v }); // deux questions sur l'écran : « Continuer » (actif quand les deux sont choisies) passe à la suite
        return redessiner();
      }
      if (act === 'continuer' && courant(st) === 'volume') { if (FAIT.volume(e(st))) suivant(ctx, st); else st.msg = 'Réponds aux trois questions.'; return redessiner(); }
      if (b('[data-allure]')) {
        const v = b('[data-allure]').dataset.allure;
        st.allure = v; st.allureVal = st.palmares && st.palmares.type === v ? PRf.enTemps(st.palmares.s) : null; st.msg = '';
        return redessiner();
      }
      if (act === 'continuer' && courant(st) === 'allure') {
        const tp = st.allure || e(st).allure_type, f = root.querySelector('.pp-form [name="valeur"]'), v = f ? f.value : '';
        if (tp === 'inconnu') { if (await ranger(ctx, st, { allure_type: 'inconnu' })) suivant(ctx, st); }
        else if (tp === 'vma') {
          const n = PRf.nombre(v);
          if (n === null || Number.isNaN(n) || n < 8 || n > 30) { st.msg = 'La VMA doit être comprise entre 8 et 30 km/h.'; return redessiner(); }
          if (await ranger(ctx, st, { allure_type: 'vma', vma: n })) suivant(ctx, st);
        } else {
          const s = PRf.secondes(v), [mi, ma, err] = PRf.BORNES_TEMPS[tp];
          if (s === null || Number.isNaN(s) || s < mi || s > ma) { st.msg = err; return redessiner(); }
          if (await ranger(ctx, st, { allure_type: tp, [PRf.CHAMP_TEMPS[tp]]: s })) suivant(ctx, st);
        }
        st.allureVal = null;
        return redessiner();
      }
      if (b('[data-jc], [data-long], [data-ds], [data-dl]') && st.sem) {
        lireSemaine(st);
        const d = b('[data-jc], [data-long], [data-ds], [data-dl]').dataset;
        if (d.ds != null) st.sem.ds = Number(d.ds);
        if (d.dl != null) st.sem.dl = Number(d.dl);
        if (d.jc) { const n = Number(d.jc); st.sem.jc = st.sem.jc.includes(n) ? st.sem.jc.filter(y => y !== n) : st.sem.jc.concat([n]).sort((p, q) => p - q); if (st.sem.jl && !st.sem.jc.includes(st.sem.jl)) st.sem.jl = null; }
        if (d.long != null) st.sem.jl = Number(d.long) || null;
        return redessiner();
      }
      if (act === 'continuer' && courant(st) === 'semaine') {
        lireSemaine(st);
        const sm = st.sem;
        if (!/^[1-7]$/.test(sm.ns)) { st.msg = 'Un chiffre de 1 à 7.'; return redessiner(); }
        if (sm.jc.length < Number(sm.ns)) { st.msg = 'Choisis au moins ' + sm.ns + ' jours.'; return redessiner(); }
        if (await ranger(ctx, st, { jours_course: sm.jc, nb_sorties: Number(sm.ns), jour_long: sm.jl, duree_max_semaine_min: sm.ds || null, duree_max_longue_min: sm.dl || null })) { st.sem = null; suivant(ctx, st); }
        return redessiner();
      }
      if (b('[data-debut]')) { st.debut = departs(ctx, st, x)[Number(b('[data-debut]').dataset.debut)]; suivant(ctx, st); return redessiner(); }
      if (b('[data-recap]')) { const q = b('[data-recap]').dataset.recap; st.depuisRecap = true; aller(st, q); return redessiner(); }
      if (act === 'construire') return construire(ctx, st, x);
    });
  }

  // Ajout d'une préparatoire : Conseillée ou Possible, elle devient Préparatoire aussitôt ; Déconseillée, l'écran de l'avis.
  async function choisirPrepa(ctx, st, id) {
    const c = ctx.courses.find(k => k.id === id);
    if (!c) return;
    st.courseId = id;
    if ((avisPrepa(ctx, c) || {}).niveau === 'deconseillee') { aller(st, 'avis'); return ctx.redessiner(); }
    return mettreRole(ctx, st, c, 'preparatoire');
  }
  // Le rôle dans le plan (Confirmée si elle ne l'était pas ; une option quitte son groupe) ; la saison a changé (§ 5.1, n° 9).
  async function mettreRole(ctx, st, c, role) {
    const champs = { role, statut: 'confirmee' };
    if (c.statut === 'option') champs.groupe_options = null;
    const { error } = await window.mrtSupabase.from('courses').update(champs).eq('id', c.id);
    if (error) { console.warn(error); st.msg = 'Enregistrement impossible pour l\'instant.'; return ctx.redessiner(); }
    if (ctx.saisonChangee) await ctx.saisonChangee();
    ctx.parcours = null;
    return ctx.actualiser();
  }

  // « Construire mon plan » : le rôle Objectif (Confirmée), le rôle des courses qui chevauchent, la durée ; puis la page et l'IA.
  async function construire(ctx, st, x) {
    const pr = e(st);
    const manque = ['niveau', 'volume', 'allure', 'semaine'].find(k => !FAIT[k](pr));
    if (manque) { st.msg = 'Il manque une réponse : ' + TITRES[manque].toLowerCase() + '.'; return ctx.redessiner(); }
    // Me maintenir en forme (§ 2.1) : le mode, la distance et le premier lundi s'écrivent dans Mon profil ; puis l'IA propose 8 semaines.
    if (st.mode === 'forme') {
      const dist = distanceDe(ctx, st);
      if (!dist) { st.msg = 'Il manque une réponse : ta distance.'; return ctx.redessiner(); }
      st.encours = true; ctx.redessiner();
      const deja = P.enMaintien(pr) && pr.forme_debut;
      if (!(await ranger(ctx, st, { plan_mode: 'forme', forme_distance: dist, forme_debut: deja ? pr.forme_debut : lundiSuivant(auj()) }))) { st.encours = false; return ctx.redessiner(); }
      st.attente = true;
      await ctx.actualiser();
      if (ctx.proposer) await ctx.proposer();
      ctx.parcours = null;
      ctx.redessiner();
      return window.scrollTo(0, 0);
    }
    if (!st.debut) { st.msg = 'Choisis le début du plan.'; return ctx.redessiner(); }
    st.encours = true; ctx.redessiner();
    const sb = window.mrtSupabase, d = st.debut;
    const maj = [sb.from('courses').update({ role: 'objectif', statut: 'confirmee', groupe_options: x.statut === 'option' ? null : x.groupe_options || null,
      prepa_semaines: d.mode === 'lundi' && d.n !== x.prepaFormat ? d.n : null,
      // Ton but (§ 5.0 bis, 6 bis) : le temps visé, route et trail ; vide pour « Finir ».
      ...(st.but && st.but.mode ? { temps_vise_s: st.but.mode === 'temps' ? PR().secondes(st.but.val) : null } : {}) }).eq('id', x.id)]
      .concat(changements(ctx, st, x).map(c => sb.from('courses').update({ role: c.role }).eq('id', c.course.id)));
    const res = await Promise.all(maj), err = res.find(r => r.error);
    if (err) { console.warn(err.error); st.encours = false; st.msg = 'Enregistrement impossible pour l\'instant.'; return ctx.redessiner(); }
    oublierSuite();
    // « Personnaliser » : la fenêtre « Régler les phases » de l'Objectif ; enregistrées, l'IA propose les séances.
    if (d.mode === 'perso') { ctx.parcours = null; await ctx.actualiser(); return P.ouvrirPreparer(ctx, x.id, { construire: true }); }
    // Sinon l'IA propose le premier bloc : on attend sur le récapitulatif (« MyRunTools prépare tes séances avec l'IA… »), puis la page du plan s'ouvre.
    st.attente = true;
    await ctx.actualiser();
    if (ctx.proposer) await ctx.proposer();
    ctx.parcours = null;
    ctx.redessiner();
    window.scrollTo(0, 0);
  }

  window.mrtParcours = { nouveau, dessiner: (root, ctx) => { brancher(root, ctx); dessiner(root, ctx); }, visite, conflits, rolePerdant, departs };
})();
