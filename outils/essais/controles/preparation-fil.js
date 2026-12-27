// Contrôles du banc d'essai (voir ../essais.js) : audit du plan, lot 6 (docs/audit/plan-preparation.md).
// Une IA simulée qui bâtit le bloc à partir du contexte envoyé, comme la vraie, puis y glisse les fautes vues en vrai
// (course recopiée, jour passé, deux séances le même jour, mauvaise année, volume faux, réponse coupée) ; après chaque visite,
// les invariants du bilan de santé (supabase/bilan-plan.sql) sont vérifiés sur la base simulée.
const { ouvrir, jeuObjectif, PARIS, pause, egal } = require('../commun');

const jour = (j, n) => { const d = new Date(j + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lundiDe = j => { const d = new Date(j + 'T12:00:00Z'); return jour(j, -((d.getUTCDay() + 6) % 7)); };
const NUM = { lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6, dimanche: 0 };
const numJour = j => new Date(j + 'T12:00:00Z').getUTCDay();
const km = v => Math.round(v * 10) / 10;

// Le bloc tel qu'une IA sage le bâtirait : jours possibles, sortie longue le jour préféré, trajectoire suivie, qualité, test, renforcement.
function construire(cx) {
  const pr = cx.profil, nbRun = pr.sorties_course_par_semaine || 3, nbRenfo = pr.renforcements_par_semaine || 0;
  const jLong = NUM[String(pr.jour_sortie_longue || '').split(' ')[0]];
  const courses = new Set(cx.semaines.flatMap(w => w.jours.filter(j => j.course).map(j => j.date)));
  const seances = [];
  cx.semaines.forEach(w => {
    const t = w.trajectoire || {}, recup = j => (j.reperes || []).some(r => /récupération/.test(r));
    const libres = w.jours.filter(j => j.possible.includes('course') && !j.course && !courses.has(jour(j.date, -1)) && !(j.reperes || []).some(r => /repos/.test(r)) && !(j.seances_gardees || []).some(x => x.type === 'run'));
    const runs = libres.slice(-nbRun);
    // La course de la semaine tient lieu de sortie longue, sauf l'Objectif de la saison (sa semaine est celle de l'affûtage final).
    const avecCourse = w.jours.some(j => j.course && j.date !== (cx.objectif_de_saison || {}).date);
    const slJ = avecCourse || t.sortie_longue === 'aucune' ? null : (runs.filter(j => !recup(j)).find(j => numJour(j.date) === jLong) || runs.filter(j => !recup(j)).slice(-1)[0] || null);
    const autres = runs.filter(j => j !== slJ);
    const slKm = slJ ? (Number(t.sortie_longue_km) || 15) : 0;
    const vol = Number(t.volume_km) || 0;
    const kmAutre = !vol || t.semaine_entamee || avecCourse ? 8 : km(Math.max(5, (vol - slKm) / Math.max(1, autres.length)));
    const qualJ = (w.test || t.seances_de_qualite) ? autres.find(j => !recup(j)) : null;
    autres.forEach(j => {
      const q = j === qualJ;
      seances.push({ date: j.date, type: 'run', libelle: q ? (w.test ? w.test.seance : 'Côtes : 8 x 1 min') : 'Endurance', duree_min: Math.max(q ? 40 : 30, Math.round(kmAutre * 6.5)),
        distance_km: kmAutre, denivele_m: 0, intensite: q ? (w.test ? 'intense' : 'moderee') : 'facile' });
    });
    if (slJ) seances.push({ date: slJ.date, type: 'run', libelle: 'Sortie longue', duree_min: Number(t.sortie_longue_min) || Math.max(30, Math.round(slKm * 6.5)),
      distance_km: slKm, denivele_m: Number(t.sortie_longue_dplus_m) || 0, intensite: 'facile' });
    w.jours.filter(j => j.possible.includes('renforcement') && !j.course).slice(0, nbRenfo)
      .forEach(j => seances.push({ date: j.date, type: 'renfo', libelle: 'Renforcement : Gainage', duree_min: 30, distance_km: 0, intensite: 'facile' }));
  });
  return { recommandation: 'Bloc simulé.', seances: seances.sort((a, b) => (a.date < b.date ? -1 : 1)) };
}

// Fautes de l'essai 1, vues sur les comptes pilotes (bilan du 24 décembre 2026) ; l'essai 2 rend le bloc sage.
function fauter(r, cx, faute) {
  const s = r.seances, endu = s.find(x => x.libelle === 'Endurance') || s[0];
  const jc = cx.semaines.flatMap(w => w.jours).find(j => j.course);
  if (faute === 'course' && jc) s.push({ date: jc.date, type: 'run', libelle: 'Endurance : course préparatoire (course recopiée)', duree_min: 150, distance_km: jc.course[0].distance_km || 20, denivele_m: 0, intensite: 'facile' });
  else if (faute === 'passe' && jour(cx.aujourd_hui, -1) >= cx.bloc.debut) s.push(Object.assign({}, endu, { date: jour(cx.aujourd_hui, -1) }));
  else if (faute === 'pris') { const jp = cx.semaines.flatMap(w => w.jours).find(j => (j.seances_gardees || []).some(x => x.type === 'run')); if (jp) s.push(Object.assign({}, endu, { date: jp.date })); }
  else if (faute === 'allege') { const ja = cx.semaines.flatMap(w => w.jours).filter(j => (j.reperes || []).some(r => /allégé/.test(r))).map(j => j.date); const x = s.find(y => y.type === 'run' && ja.includes(y.date)); if (x) Object.assign(x, { libelle: 'Seuil : 3 x 10 min', duree_min: 55, intensite: 'moderee' }); }
  else if (faute === 'jourlong') { const w = cx.semaines.find(z => z.trajectoire && z.trajectoire.volume_km && !z.jours.some(j => j.course || j.reperes)); const sl = w && s.find(y => y.libelle === 'Sortie longue' && y.date >= w.jours[0].date && y.date <= w.jours[6].date);
    const autre = sl && s.filter(y => y.type === 'run' && y !== sl && y.date >= w.jours[0].date && y.date <= w.jours[6].date).sort((a, b) => (a.date < b.date ? -1 : 1))[0]; if (autre) { const d = sl.date; sl.date = autre.date; autre.date = d; } }
  else if (faute === 'annee') s.forEach(x => { if (x.libelle === 'Sortie longue') x.date = '2012' + x.date.slice(4); });
  else if (faute === 'volume' || faute === 'volume-bas') s.filter(x => x.libelle === 'Endurance').forEach(x => { x.distance_km = km(x.distance_km * (faute === 'volume' ? 1.5 : 0.6)); x.duree_min = Math.round(x.distance_km * 6.5); });
  else if (faute === 'longue' || faute === 'longue-bas') s.filter(x => x.libelle === 'Sortie longue').forEach(x => { x.distance_km = km(x.distance_km * (faute === 'longue' ? 1.4 : 0.6)); x.duree_min = Math.round(x.distance_km * 6.5); x.denivele_m = 0; });
  else s.push(Object.assign({}, endu)); // 'doublon', et le repli des autres : deux séances le même jour
  return r;
}

// Base simulée : le relais range chaque appel dans « propositions » (statut « brute »), comme la vraie fonction, à l'heure de la visite.
function relais(d, moi) {
  d.appels = []; d.horloge = '2026-10-20T08:00:00.000Z';
  return corps => {
    if (corps.mode === 'analyse') return { status: 200, body: { analyse: 'Séance bien menée.', adapter: false } };
    d.appels.push(corps);
    const n = d.appels.length, faute = (d.fautes || [])[(n - 1) % ((d.fautes || []).length || 1)] || null;
    if (corps.essai === 1 && faute === 'coupee') return { status: 502, body: { message: 'Réponse coupée' } };
    let r = construire(corps.contexte);
    if (faute && (corps.essai === 1 || faute === 'deux')) r = fauter(r, corps.contexte, faute === 'deux' ? 'course' : faute);
    const id = 'prop-' + n, cree = new Date(Date.parse(d.horloge) + n * 1000).toISOString();
    d.propositions.push({ id, utilisateur: moi, cree, bloc: corps.bloc, essai: corps.essai, statut: 'brute', motif: corps.motif || 'proposer', reponse: JSON.parse(JSON.stringify(r)) });
    return Object.assign({ status: 200, body: { id, reponse: r } }, d.attente && n === d.attente.appel ? { attente: d.attente.ms } : d.lent ? { attente: d.lent } : {});
  };
}

// Invariants du bilan de santé (§ 5 de l'audit), après une visite le jour `auj` ; `avant` : identifiants des séances d'avant la visite.
function invariants(d, auj, avant, moi) {
  const err = [], cs = d.courses.filter(c => c.utilisateur === moi && c.statut === 'confirmee' && c.etat === 'a_venir');
  const jc = new Set(cs.map(c => c.date)), lend = new Set(cs.map(c => jour(c.date, 1)));
  const ia = d.seances.filter(s => s.origine === 'ia' && !s.faite);
  ia.filter(s => jc.has(s.date)).forEach(s => err.push('A ' + s.date + ' : séance un jour de course'));
  ia.filter(s => lend.has(s.date) && !/^Décrassage/.test(s.libelle)).forEach(s => err.push('B ' + s.date + ' : lendemain de course'));
  const parJour = {};
  d.seances.filter(s => s.type === 'run' && s.origine !== 'import').forEach(s => { parJour[s.date] = (parJour[s.date] || 0) + 1; });
  Object.entries(parJour).filter(([, n]) => n > 1).forEach(([j, n]) => err.push('C ' + j + ' : ' + n + ' séances de course'));
  const dures = [...new Set(ia.filter(s => s.date >= auj && ['moderee', 'intense'].includes(s.intensite)).map(s => s.date))].sort();
  dures.forEach((j, i) => { if (i && jour(dures[i - 1], 1) === j) err.push('D ' + j + ' : deux séances dures de suite'); });
  d.seances.filter(s => !avant.has(s.id) && s.origine === 'ia' && s.date < auj).forEach(s => err.push('E ' + s.date + ' : séance écrite un jour passé'));
  d.seances.filter(s => /recopiée/.test(s.libelle)).forEach(s => err.push('F ' + s.date + ' : course recopiée'));
  d.seances.filter(s => s.origine === 'ia' && !/^\d{4}-\d\d-\d\d$/.test(s.date || '') || /^20(0|1)/.test(s.date || '')).forEach(s => err.push('G ' + s.date + ' : date fausse'));
  return err;
}

module.exports = {
  // Fautes une à une : chaque faute de l'essai 1 est corrigée (essai 2) ou écartée ; rien de fautif n'est écrit.
  async preparationFautes(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const PROFIL = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730 };
    const base = (fautes, f) => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [Object.assign({}, PROFIL)];
      d.fautes = fautes; d.relais = relais(d, moi); if (f) f(d); return d;
    };
    const visite = async (d, opts) => {
      const avant = new Set(d.seances.map(s => s.id));
      const { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, Object.assign({}, PARIS, opts || {}));
      await p.waitForFunction(() => document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b'), null, { timeout: 60000 });
      await pause();
      return { p, ctx, erreurs, avant };
    };

    // IA sage : le plan entier s'écrit (5 blocs, un appel chacun), sans aucune anomalie.
    let d = base([]);
    let v = await visite(d);
    pb.push(egal([5, 0, []], [d.appels.length, d.propositions.filter(x => x.statut !== 'acceptee').length, invariants(d, '2026-10-20', v.avant, moi)],
      'IA sage : 5 blocs proposés, tous acceptés, aucune anomalie (le simulateur bâtit un bloc que les garde-fous acceptent)'));
    pb.push(egal([], v.erreurs, 'IA sage : erreurs JavaScript'));
    await v.ctx.close();

    // Sommes écrites dans les semaines comparées d'un bloc (cible de volume, ni course ni jours repères) : volume à 10 % près, sortie longue
    // de - 15 % à + 5 % (en durée en trail).
    const sommes = (d, k) => d.appels[k].contexte.semaines.filter(w => w.trajectoire && w.trajectoire.volume_km && !w.jours.some(j => j.course || j.reperes)).map(w => {
      const runs = d.seances.filter(x => x.type === 'run' && x.date >= w.jours[0].date && x.date <= w.jours[6].date), t = w.trajectoire;
      const mesure = x => (t.sortie_longue_min ? (Number(x.duree_s) || 0) / 60 : Number(x.distance_km) || 0), cible = t.sortie_longue_min || t.sortie_longue_km;
      const vol = runs.reduce((a, x) => a + (Number(x.distance_km) || 0), 0), sl = Math.max(0, ...runs.map(mesure));
      return Math.abs(vol - t.volume_km) <= 0.1 * t.volume_km && (!cible || (sl >= 0.85 * cible - 0.05 && sl <= 1.05 * cible + 0.05));
    }).every(Boolean);
    // Chaque faute, à l'essai 1 d'un bloc seulement : corrigée par l'essai 2, ou rattrapée par le site (année, sommes : lot 7).
    for (const [faute, appels, attendu, k] of [
      ['course', 6, 'jour de course', 0], ['passe', 6, 'jour passé', 0], ['doublon', 6, 'sorties', 0], ['annee', 5, null, 0],
      ['volume', 5, null, 1], ['volume-bas', 5, null, 1], ['longue', 5, null, 1], ['longue-bas', 5, null, 1],
      ['allege', 6, 'jour allégé', 0], ['jourlong', 6, 'loin de son jour', 1]]) {
      d = base(k ? [null, faute, null, null, null, null, null] : [faute, null, null, null, null, null, null]);
      v = await visite(d);
      const p1 = d.propositions[k];
      pb.push(egal([appels, attendu ? 'invalide' : 'acceptee', true, []],
        [d.appels.length, p1.statut, attendu ? (p1.corrections || []).some(x => x.includes(attendu)) : faute === 'annee' ? !d.seances.some(s => s.date.startsWith('2012')) : sommes(d, k), invariants(d, '2026-10-20', v.avant, moi)],
        'faute « ' + faute + ' » à l\'essai 1 (bloc ' + (k + 1) + ') : ' + (attendu ? 'refusée (« ' + attendu + ' »), essai 2 écrit' : faute === 'annee' ? 'l\'année ramenée dans le bloc, écrite du premier coup' : 'sommes ajustées par le site (volume à 10 % près, sortie longue de - 15 % à + 5 %), écrite du premier coup') + ' ; aucune anomalie'));
      await v.ctx.close();
    }

    // Même ajustement sur route (Trail des Gorges couru en marathon : sortie longue en km, plafond de durée).
    for (const faute of ['longue', 'longue-bas']) {
      d = base([null, faute, null, null, null, null, null], x => { x.courses.forEach(c => { if (c.course === 'Trail des Gorges') Object.assign(c, { format: 'route_marathon', dplus: 0 }); }); });
      v = await visite(d);
      pb.push(egal([5, 'acceptee', true, []], [d.appels.length, d.propositions[1].statut, sommes(d, 1), invariants(d, '2026-10-20', v.avant, moi)],
        'route, faute « ' + faute + ' » à l\'essai 1 (bloc 2) : sommes ajustées par le site (sortie longue en km), écrite du premier coup ; aucune anomalie'));
      await v.ctx.close();
    }

    // Deux essais fautifs : le bloc n'est pas écrit (les suivants si), message ; rien de fautif dans la base.
    d = base(['deux', 'deux', null, null, null, null]);
    v = await visite(d);
    const msg = await v.p.evaluate(() => (document.querySelector('.ps-ia-msg') || {}).textContent || '');
    pb.push(egal([6, ['echec', 'echec'], true, true, []], [d.appels.length, d.propositions.slice(0, 2).map(x => x.statut), /pas encore à jour/.test(msg), !d.seances.some(s => s.date < '2026-11-16'), invariants(d, '2026-10-20', v.avant, moi)],
      'deux essais fautifs : le premier bloc reste sans séance, message « pas encore à jour », les 4 autres écrits ; aucune anomalie'));
    await v.ctx.close();

    // Réponse coupée (erreur de la fonction) : le plan s'arrête, message ; rien d'écrit, rien en attente d'écrit à la visite suivante.
    d = base(['coupee', null, null, null, null, null]);
    v = await visite(d);
    pb.push(egal([1, 0, []], [d.appels.length, d.seances.length, invariants(d, '2026-10-20', v.avant, moi)], 'réponse coupée : un appel, rien d\'écrit, aucune anomalie'));
    await v.ctx.close();

    // Page quittée en route : l'essai 1 (fautif) est rangé « brute », la page se ferme avant l'essai 2 ; à la visite suivante, il repasse
    // les garde-fous, est refusé et le bloc reproposé (P01) : rien de fautif n'est écrit.
    d = base(['course', null, null, null, null, null, null, null], x => { x.attente = { appel: 1, ms: 4000 }; });
    const { p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
    for (let k = 0; k < 20 && !d.propositions.length; k++) await pause();
    await ctx.close();
    await new Promise(r => setTimeout(r, 4500));
    const brute = d.propositions.filter(x => x.statut === 'brute').length;
    d.attente = null;
    // Trois minutes plus tard : la proposition laissée en route n'est plus prise pour un calcul en cours ailleurs (verrou, lot 4).
    v = await visite(d, { maintenant: new Date('2026-10-20T10:03:00+02:00') });
    pb.push(egal([1, 'echec', true, []], [brute, d.propositions[0].statut, d.seances.some(s => s.date < '2026-11-16'), invariants(d, '2026-10-20', new Set(), moi)],
      'page quittée en route : l\'essai 1 fautif reste « brute » ; à la visite suivante, refusé (« échec »), bloc reproposé et écrit ; aucune anomalie'));
    await v.ctx.close();
    return pb;
  },

  // Rattachement Strava d'office (audit du plan, lot 8) : une activité de course à pied importée, le jour d'une seule séance de course
  // prévue pas faite, y est associée sans question (Mon plan, Calendrier) ; « Dissocier » l'annule et elle n'est plus reprise.
  async preparationRattachement(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const PROFIL = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, maj: '2026-10-01T08:00:00.000Z' };
    const fin = async (p, d) => { await p.waitForFunction(() => document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b'), null, { timeout: 60000 }); for (let k = 0; k < 10; k++) { const n = d.appels.length; await pause(); if (n === d.appels.length) break; } };
    const LE22 = Object.assign({}, PARIS, { maintenant: new Date('2026-10-22T10:00:00+02:00') });
    // Plan écrit le 20 octobre ; une activité Strava de 8 km le mardi 20 (jour d'une séance prévue), importée.
    const jeu = async (imports) => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [Object.assign({}, PROFIL)]; d.fautes = []; d.relais = relais(d, moi); d.activites = [];
      const o = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS); await fin(o.p, d); await o.ctx.close();
      imports.forEach((km, i) => {
        d.seances.push({ id: 'imp' + i, utilisateur: moi, date: '2026-10-20', type: 'run', libelle: 'Course en extérieur', faite: true, origine: 'import', etat: 'acceptee', realise_provenance: 'connexion', duree_s: km * 360, distance_km: km, duree_reelle_s: km * 360, distance_reelle_km: km });
        d.activites.push({ id: 'act' + i, utilisateur: moi, seance: 'imp' + i, date: '2026-10-20', sport: 'Run', pratique: 'course', nom: 'Course en extérieur', distance_m: km * 1000, duree_s: km * 360, provenance: 'connexion' });
      });
      return d;
    };
    const etat = (d, id) => { const x = d.seances.find(s => s.id === id) || {}, h = d.seances.find(s => s.id === 'imp0'); return [!!x.faite, x.distance_reelle_km == null ? null : Number(x.distance_reelle_km), h ? !!h.hors_plan_garde : 'associée']; };
    const question = p => p.evaluate(() => { const z = document.querySelector('.cal-feuille-retour .cal-strava'); return z && [z.querySelector('.fc-libelle').textContent, [...z.querySelectorAll('.ps-choix-t')].map(b => b.firstChild.textContent), z.querySelector('.is-on') ? z.querySelector('.is-on').dataset.id : null]; });
    const QUESTION = ['Est-ce cette séance Strava ?', ['mar. 20 oct. · Course en extérieur', 'Non, la garder hors plan'], 'imp0'];
    const LUE = 'mrt-strava-demandees';
    // 1. Mon plan : rien n'est associé d'office, la question s'ouvre. Sans réponse, la course compte une fois (ici ce qui part à l'IA ; le graphique : « preparationJours »).
    let d = await jeu([8]);
    const prevue = d.seances.find(s => s.date === '2026-10-20' && s.origine === 'ia' && s.type === 'run') || {};
    let o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE22); await fin(o.p, d); await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden])');
    pb.push(egal([QUESTION, [false, null, false]], [await question(o.p), etat(d, prevue.id)], 'Mon plan : « Est-ce cette séance Strava ? », la séance reçue choisie, rien d\'associé'));
    pb.push(egal([['Course en extérieur', true]], await o.p.evaluate(() => window.mrtSeancesIA.contexte(document.getElementById('saison').__ctx, '2026-10-26').historique.filter(s => s.date === '2026-10-20' && s.type === 'run').map(s => [s.libelle, s.faite])),
      'question sans réponse : l\'IA reçoit la course, pas la séance prévue comme manquée'));
    // Fermée sans répondre : rien ne change, la question ne revient pas d'elle-même ; la séance prévue garde son encart.
    await o.p.click('.cal-feuille-retour [data-fermer]'); await o.p.waitForSelector('.cal-feuille-retour', { state: 'detached' }); await pause();
    const lue = await o.p.evaluate(k => localStorage.getItem(k), LUE);
    pb.push(egal([[false, null, false], '["imp0"]', []], [etat(d, prevue.id), lue, o.erreurs], 'fermée sans répondre : rien d\'écrit, retenue sur l\'appareil'));
    await o.ctx.close();
    o = await ouvrir(nav, 'calendrier.html#mois', 1200, d, { [LUE]: lue }, LE22); await o.p.waitForSelector('[data-edit="' + prevue.id + '"]'); await pause(); await pause();
    const revenue = await o.p.locator('.cal-feuille-retour').count();
    await o.p.evaluate(k => document.querySelector('[data-edit="' + k + '"]').click(), prevue.id); await o.p.waitForSelector('.as-encart');
    pb.push(egal([0, 'Ta séance sur Strava', 'Associer et noter'], [revenue, await o.p.textContent('.as-encart .fc-libelle'), (await o.p.textContent('.cal-pied .is-principal')).trim()], 'visite suivante : pas de question, la séance prévue propose « Associer et noter »'));
    await o.ctx.close();
    // 2. Le plan refait (jours changés dans Mon profil), question sans réponse : la séance prévue reste.
    Object.assign(d.profil_entrainement[0], { jours_course: [2, 4, 5, 6], maj: '2026-10-22T06:00:00.000Z', maj_semaine: '2026-10-22T06:00:00.000Z' }); d.horloge = '2026-10-22T08:00:00.000Z';
    const n0 = d.appels.length;
    o = await ouvrir(nav, 'preparation.html', 1200, d, { [LUE]: lue }, LE22); await fin(o.p, d);
    pb.push(egal([true, [false, null, false], 1], [d.appels.length > n0, etat(d, prevue.id), d.seances.filter(s => s.id === prevue.id).length], 'plan refait sans réponse : la séance prévue n\'est pas remplacée'));
    await o.ctx.close();
    // 3. Calendrier : la même question ; « Enregistrer » associe et note l'effort en une fois, puis propose l'analyse.
    d = await jeu([8]); const pr3 = d.seances.find(s => s.date === '2026-10-20' && s.origine === 'ia' && s.type === 'run').id;
    o = await ouvrir(nav, 'calendrier.html', 1200, d, {}, LE22); await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden])');
    pb.push(egal(QUESTION, await question(o.p), 'Calendrier : la question à l\'ouverture'));
    await o.p.click('.cal-feuille-retour [type="submit"]');
    pb.push(egal(['Note ton effort perçu pour enregistrer la séance faite.', [false, null, false]], [await o.p.textContent('.cal-feuille-retour .cal-msg'), etat(d, pr3)], '« Enregistrer » sans effort : refusé, rien d\'associé'));
    await o.p.fill('.cal-feuille-retour .cal-curseur', '4'); await o.p.click('.cal-feuille-retour [type="submit"]'); await o.p.waitForSelector('[data-analyser]');
    pb.push(egal([[true, 8, 'associée'], 4, pr3], [etat(d, pr3), d.seances.find(s => s.id === pr3).ressenti, d.activites[0].seance], '« Enregistrer » : séance associée (8 km), effort noté, activité suivie, analyse proposée'));
    await o.p.click('.cal-analyse [data-fermer]'); await o.p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
    // « Dissocier » : la séance hors plan revient, gardée hors plan ; à la visite suivante, plus de question.
    d.seances.find(s => s.id === pr3).ressenti = null;
    await o.p.evaluate(async id => { const { data } = await window.mrtSupabase.from('seances').select('*').eq('id', id); await window.mrtAssociation.dissocier(data[0]); }, pr3);
    pb.push(egal([], o.erreurs, 'question : erreurs JavaScript')); await o.ctx.close();
    const horsPlan = d.seances.find(s => s.origine === 'import' && s.date === '2026-10-20');
    o = await ouvrir(nav, 'calendrier.html', 1200, d, {}, LE22); await o.p.waitForSelector('[data-carte="' + pr3 + '"]'); await pause(); await pause();
    pb.push(egal([true, false, 0], [!!(horsPlan && horsPlan.hors_plan_garde), !!d.seances.find(s => s.id === pr3).faite, await o.p.locator('.cal-feuille-retour').count()], 'Dissocier : la séance revient gardée hors plan ; la question ne se repose pas'));
    await o.ctx.close();
    // 4. « Non, la garder hors plan » : plus rien à noter, « Enregistrer » la garde hors plan ; plus de question, même sur un autre appareil.
    d = await jeu([5]); const pr4 = d.seances.find(s => s.date === '2026-10-20' && s.origine === 'ia' && s.type === 'run').id;
    o = await ouvrir(nav, 'calendrier.html', 1200, d, {}, LE22); await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden])');
    await o.p.click('.cal-strava .ps-choix:last-child');
    pb.push(egal([false, false, true], [await o.p.isVisible('.cal-curseur'), await o.p.isVisible('.cal-feuille-retour [name="distance_reelle"]'), await o.p.isVisible('.cal-feuille-retour [type="submit"]')], '« Non » : l\'effort et le réalisé disparaissent, « Enregistrer » reste'));
    await o.p.click('.cal-feuille-retour [type="submit"]'); await o.p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
    pb.push(egal([[false, null, true], []], [etat(d, pr4), o.erreurs], '« Non » : la course gardée hors plan, la séance prévue toujours à faire')); await o.ctx.close();
    o = await ouvrir(nav, 'calendrier.html', 1200, d, {}, LE22); await o.p.waitForSelector('[data-carte="' + pr4 + '"]'); await pause(); await pause();
    pb.push(egal(0, await o.p.locator('.cal-feuille-retour').count(), 'après « Non » : la question ne revient pas')); await o.ctx.close();
    // 5. Deux courses le même jour, ou une course de plus de 7 jours : pas de question.
    d = await jeu([5, 8]);
    o = await ouvrir(nav, 'calendrier.html', 1200, d, {}, LE22); await o.p.waitForSelector('.is-hors-plan'); await pause(); await pause();
    pb.push(egal([0, 2], [await o.p.locator('.cal-feuille-retour').count(), d.seances.filter(s => s.origine === 'import').length], 'deux courses le même jour : pas de question')); await o.ctx.close();
    d = await jeu([8]);
    o = await ouvrir(nav, 'calendrier.html', 1200, d, {}, Object.assign({}, PARIS, { maintenant: new Date('2026-10-28T10:00:00+02:00') })); await o.p.waitForSelector('.cal-carte'); await pause(); await pause();
    pb.push(egal(0, await o.p.locator('.cal-feuille-retour').count(), 'course de plus de 7 jours : pas de question')); await o.ctx.close();
    return pb;
  },

  // Les choix du coureur restent (audit du plan, lot 2 ; Préparation, § 6) : une séance de l'IA déplacée n'est plus remplacée, l'IA la
  // reçoit comme gardée et bâtit autour ; une séance seulement commentée est refaite, son commentaire sert de consigne.
  async preparationGardees(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const PROFIL = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 5, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, maj: '2026-10-01T08:00:00.000Z' };
    const fin = async (p, d) => { await p.waitForFunction(() => document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b'), null, { timeout: 60000 }); for (let k = 0; k < 10; k++) { const n = d.appels.length; await pause(); if (n === d.appels.length) break; } };
    const LE21 = Object.assign({}, PARIS, { maintenant: new Date('2026-10-21T10:00:00+02:00') });
    // Plan écrit le 20 octobre ; le 21, une endurance du jeudi déplacée au vendredi, une autre commentée, puis Mon profil change (mise à jour).
    const plan = async fautes => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [Object.assign({}, PROFIL)]; d.fautes = []; d.relais = relais(d, moi);
      const o = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS); await fin(o.p, d); await o.ctx.close();
      const jeudis = d.seances.filter(s => s.origine === 'ia' && s.type === 'run' && s.libelle === 'Endurance' && new Date(s.date + 'T12:00:00').getDay() === 4 && s.date > '2026-11-01');
      const dep = jeudis[0], com = jeudis[1];
      Object.assign(dep, { date_prevue: dep.date, date: jour(dep.date, 1) });
      com.commentaire = 'genou sensible, plutôt du plat';
      Object.assign(d.profil_entrainement[0], { temps_10km_s: 2600, maj: '2026-10-21T06:00:00.000Z' });
      d.horloge = '2026-10-21T07:00:00.000Z'; d.fautes = fautes || [];
      return { d, dep: Object.assign({}, dep), com: Object.assign({}, com) };
    };
    let { d, dep, com } = await plan();
    let n0 = d.appels.length;
    let o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21); await fin(o.p, d);
    const garde = d.seances.find(s => s.id === dep.id), vu = d.appels.slice(n0).some(c => c.contexte.semaines.some(w => w.jours.some(j => j.date === dep.date && (j.seances_gardees || []).some(x => /déplacée ici/.test(x.garde)))));
    const consigne = d.appels.slice(n0).some(c => (c.contexte.commentaires_a_venir || []).some(x => x.date === com.date && /genou/.test(x.commentaire)));
    pb.push(egal([5, true, dep.date, true, false, true, []], [d.appels.length - n0, !!garde, garde && garde.date, vu, d.seances.some(s => s.id === com.id), consigne, invariants(d, '2026-10-21', new Set(d.seances.map(s => s.id)), moi)],
      'mise à jour : la séance déplacée gardée (même jour), vue par l\'IA comme gardée ; la séance commentée refaite, son commentaire dans le contexte ; aucune anomalie'));
    pb.push(egal([], o.erreurs, 'séance déplacée : erreurs JavaScript'));
    await o.ctx.close();
    // Faute : l'IA place une endurance le jour de la séance gardée : refusée (« jour déjà pris »), essai 2 écrit.
    ({ d, dep } = await plan(['pris'])); // l'essai 1 de chaque bloc ; sans effet dans les blocs sans séance gardée
    n0 = d.appels.length;
    o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21); await fin(o.p, d);
    const blocDep = d.appels.slice(n0).findIndex(c => c.contexte.semaines.some(w => w.jours.some(j => j.date === dep.date)));
    pb.push(egal([6, true, true, []], [d.appels.length - n0, d.propositions.some(x => (x.corrections || []).some(y => /jour déjà pris par une séance gardée/.test(y))), d.seances.some(s => s.id === dep.id), invariants(d, '2026-10-21', new Set(d.seances.map(s => s.id)), moi)],
      'faute « jour déjà pris » (bloc ' + (blocDep + 1) + ') : refusée par les garde-fous, essai 2 écrit (6 appels) ; la séance gardée reste, aucune autre ce jour-là'));
    await o.ctx.close();
    return pb;
  },

  // Toute course qui change refait le plan (audit du plan, lot 3 ; Préparation, § 6) : le déclencheur de la base pose plan_maj ; à
  // l'ouverture, Mon plan retire les séances tombées sur un jour de course, puis refait le plan.
  async preparationCourses(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const PROFIL = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, maj: '2026-10-01T08:00:00.000Z' };
    const fin = async (p, d) => { await p.waitForFunction(() => document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b'), null, { timeout: 60000 }); for (let k = 0; k < 10; k++) { const n = d.appels.length; await pause(); if (n === d.appels.length) break; } };
    const msg = p => p.evaluate(() => ((document.querySelector('.ps-ia-msg') || {}).textContent || '').replace(/[\u00a0\u202f]/g, ' '));
    const LE21 = Object.assign({}, PARIS, { maintenant: new Date('2026-10-21T10:00:00+02:00') });
    // Plan écrit le 20 octobre ; le 21, une course s'ajoute (page d'une course, calendrier…) : le déclencheur pose plan_maj.
    const plan = async (statut, date, fautes) => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [Object.assign({}, PROFIL)]; d.fautes = []; d.relais = relais(d, moi);
      const o = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS); await fin(o.p, d); await o.ctx.close();
      const modele = d.courses.find(c => c.utilisateur === moi && c.format === 'route_10km') || d.courses.find(c => c.utilisateur === moi);
      d.courses.push(Object.assign({}, modele, { id: 'ajoutee', course: 'Cross du Parc', parcours: null, date, format: 'route_10km', distance: 10, dplus: 0, statut, etat: 'a_venir', role: 'preparatoire', groupe_options: null }));
      const x = d.preferences.find(y => y.utilisateur === moi); if (x) x.plan_maj = '2026-10-21T06:00:00.000Z'; else d.preferences.push({ utilisateur: moi, plan_maj: '2026-10-21T06:00:00.000Z' });
      d.horloge = '2026-10-21T07:00:00.000Z'; d.fautes = fautes || [];
      return d;
    };
    // Une course confirmée le samedi 5 décembre, jour d'une sortie longue écrite ; l'IA échoue (deux essais fautifs) : la séance du jour
    // de course est retirée quand même, le reste du plan ne bouge pas (tout ou rien).
    let d = await plan('confirmee', '2026-12-05', ['deux']);
    const avant = d.seances.filter(s => s.date !== '2026-12-05').map(s => s.id).sort().join(), avait = d.seances.some(s => s.date === '2026-12-05');
    let o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21); await fin(o.p, d);
    pb.push(egal([true, false, true, true], [avait, d.seances.some(s => s.date === '2026-12-05'), d.seances.map(s => s.id).sort().join() === avant, /^Mise à jour pas encore possible/.test(await msg(o.p))],
      'course confirmée après coup, IA en échec : la séance du jour de course retirée, les autres gardées, « Mise à jour pas encore possible »'));
    pb.push(egal([], o.erreurs, 'course ajoutée : erreurs JavaScript'));
    await o.ctx.close();
    // Même chose, IA sage : la mise à jour refait le plan (5 blocs) ; la course est dans le contexte ; aucune anomalie.
    d = await plan('confirmee', '2026-12-05');
    let n0 = d.appels.length;
    o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21); await fin(o.p, d);
    const vue = j => d.appels.slice(n0).some(c => c.contexte.semaines.some(w => w.jours.some(x => x.date === j && x.course)));
    pb.push(egal([5, true, []], [d.appels.length - n0, vue('2026-12-05'), invariants(d, '2026-10-21', new Set(d.seances.map(s => s.id)), moi)],
      'course confirmée après coup : mise à jour (5 blocs), course dans le contexte de l\'IA ; aucune anomalie'));
    await o.ctx.close();
    // Course en option passée « confirmée » (le déclencheur pose plan_maj) : comme une course ajoutée.
    d = await plan('option', '2026-12-05');
    d.courses.find(c => c.id === 'ajoutee').statut = 'confirmee';
    n0 = d.appels.length;
    o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21); await fin(o.p, d);
    pb.push(egal([5, true, []], [d.appels.length - n0, vue('2026-12-05'), invariants(d, '2026-10-21', new Set(d.seances.map(s => s.id)), moi)],
      'option confirmée : mise à jour (5 blocs), course dans le contexte de l\'IA ; aucune anomalie'));
    await o.ctx.close();
    return pb;
  },

  // Écriture sûre (audit du plan, lot 4 ; Préparation, § 6) : une mise à jour n'écrit que si tous ses blocs passent ; les nouvelles séances
  // s'écrivent avant que les anciennes partent ; une seule page appelle l'IA à la fois.
  async preparationEcriture(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const PROFIL = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, maj: '2026-10-01T08:00:00.000Z' };
    const base = fautes => { const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [Object.assign({}, PROFIL)]; d.fautes = fautes; d.relais = relais(d, moi); return d; };
    const fin = async (p, d) => { await p.waitForFunction(() => document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b'), null, { timeout: 60000 }); for (let k = 0; k < 10; k++) { const n = d.appels.length; await pause(); if (n === d.appels.length) break; } };
    const msg = p => p.evaluate(() => ((document.querySelector('.ps-ia-msg') || {}).textContent || '').replace(/[\u00a0\u202f]/g, ' '));
    // Plan écrit le 20 octobre, profil changé le 21 (repère d'allure : semaine en cours gardée).
    const plan = async fautes => {
      const d = base(fautes);
      let o = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS); await fin(o.p, d); await o.ctx.close();
      Object.assign(d.profil_entrainement[0], { temps_10km_s: 2600, maj: '2026-10-21T06:00:00.000Z' });
      d.horloge = '2026-10-21T07:00:00.000Z';
      return d;
    };
    const LE21 = Object.assign({}, PARIS, { maintenant: new Date('2026-10-21T10:00:00+02:00') });
    const ids = d => d.seances.map(s => s.id).sort().join();

    // Un bloc refusé deux fois (le 3e) : rien n'est écrit, les blocs 1 et 2 retenus sont abandonnés, l'ancien plan reste entier, le message le dit.
    let d = await plan([null, null, null, null, null, null, null, 'deux', 'deux']);
    let avant = ids(d), n0 = d.appels.length;
    let o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21); await fin(o.p, d);
    pb.push(egal([4, true, ['abandonnee', 'abandonnee', 'echec', 'echec'], true],
      [d.appels.length - n0, ids(d) === avant, d.propositions.slice(n0).map(x => x.statut), /^Mise à jour pas encore possible \(semaines .+ refusées par les vérifications\) : ton plan reste tel quel, nouvel essai à ta prochaine visite\.$/.test(await msg(o.p))],
      'mise à jour, 3e bloc refusé deux fois : arrêt (4 appels), aucune séance changée, blocs 1 et 2 abandonnés, « Mise à jour pas encore possible (semaines …) : ton plan reste tel quel »'));
    pb.push(egal([], o.erreurs, 'bloc refusé : erreurs JavaScript'));
    await o.ctx.close();
    // Visite suivante : la mise à jour est refaite (la proposition abandonnée ne compte pas), et réussit.
    d.fautes = []; n0 = d.appels.length;
    o = await ouvrir(nav, 'preparation.html', 1200, d, {}, Object.assign({}, PARIS, { maintenant: new Date('2026-10-22T10:00:00+02:00') })); await fin(o.p, d);
    pb.push(egal([5, true, ''], [d.appels.length - n0, ids(d) !== avant, await msg(o.p)], 'visite suivante : la mise à jour est refaite (5 blocs) et écrite'));
    await o.ctx.close();

    // Écriture impossible (panne de la base) : les nouvelles séances ne s'écrivent pas, les anciennes restent (jamais de semaines vides).
    d = await plan([]);
    avant = ids(d); d.panne = true;
    o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21); await fin(o.p, d);
    pb.push(egal([true, 'Enregistrement impossible pour l\'instant.'], [ids(d) === avant, await msg(o.p)], 'panne à l\'écriture : l\'ancien plan reste entier, message'));
    await o.ctx.close();

    // Un calcul en cours ailleurs (une proposition rangée il y a 30 s par une autre page) : rien ici, le message ; une minute plus tard, la page reprend.
    d = await plan([]);
    d.propositions.push({ id: 'ailleurs', utilisateur: moi, cree: '2026-10-21T07:59:30.000Z', bloc: '2026-10-19', essai: 1, statut: 'echec', motif: 'readaptation', reponse: { recommandation: 'x', seances: [] } });
    n0 = d.appels.length;
    o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21);
    await o.p.waitForSelector('.ps-ia-msg');
    const m1 = await msg(o.p), n1 = d.appels.length - n0;
    await o.p.clock.runFor(61000);
    await o.p.waitForFunction(() => !/déjà en cours/.test((document.querySelector('.ps-ia-msg') || {}).textContent || '') && !document.querySelector('.ps-ia-attente, .mrt-attente-trait'), null, { timeout: 60000 }).catch(() => null);
    for (let k = 0; k < 30; k++) { const n = d.appels.length; await pause(); await pause(); if (n === d.appels.length && d.appels.length - n0 >= 5) break; }
    pb.push(egal([0, 'Ton plan est déjà en cours de mise à jour (autre onglet ou autre appareil) : nouvel essai dans une minute.', 5], [n1, m1, d.appels.length - n0],
      'calcul en cours ailleurs : aucun appel, le message ; une minute plus tard, la mise à jour se fait (5 blocs)'));
    await o.ctx.close();

    // Mise à jour interrompue (page quittée après le 1er bloc) : sa proposition en attente n'est jamais écrite seule ; la mise à jour est refaite.
    d = await plan([]);
    d.propositions.push({ id: 'interrompue', utilisateur: moi, cree: '2026-10-21T07:00:00.000Z', bloc: '2026-10-19', essai: 1, statut: 'brute', motif: 'readaptation', reponse: { recommandation: 'x', seances: [{ date: '2026-10-27', type: 'run', libelle: 'Endurance', duree_min: 45, distance_km: 7, intensite: 'facile' }] } });
    n0 = d.appels.length;
    o = await ouvrir(nav, 'preparation.html', 1200, d, {}, LE21); await fin(o.p, d);
    pb.push(egal([5, 'abandonnee', []], [d.appels.length - n0, d.propositions.find(x => x.id === 'interrompue').statut, invariants(d, '2026-10-21', new Set(d.seances.map(s => s.id)), moi)],
      'mise à jour interrompue : la proposition en attente abandonnée, la mise à jour refaite (5 blocs) ; aucune anomalie'));
    await o.ctx.close();
    return pb;
  },

  // Mise à jour seulement quand elle change quelque chose (audit du plan, lot 1 ; Préparation, § 6).
  async preparationMaj(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const PROFIL = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, fragiles: 'mollet', maj: '2026-10-01T08:00:00.000Z' };
    const base = () => { const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [Object.assign({}, PROFIL)]; d.relais = relais(d, moi); return d; };

    // Mon profil : une réponse inchangée ou la licence ne posent pas `maj` ; une réponse qui touche les séances, oui ; la blessure pose aussi `maj_semaine`.
    // (niveau absent : le profil incomplet s'ouvre depuis Mon plan.)
    let d = base(); delete d.profil_entrainement[0].niveau;
    let { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
    await p.click('.ps-ia-aide [data-profil]'); await p.waitForSelector('.ps-profil .ps-ligne-q');
    const valeur = async (q, v) => { await p.click('.ps-profil [data-q="' + q + '"]'); await p.fill('.ps-profil [name="valeur"]', v); await p.click('.ps-profil .ps-valeur [type="submit"]'); await p.waitForSelector('.ps-profil .ps-ligne-q'); await pause(); };
    const lu = () => { const x = d.profil_entrainement[0]; return [x.maj, x.maj_semaine || null]; };
    await valeur('fragiles', 'mollet');
    const r1 = lu();
    await valeur('fragiles', 'tendon d\'Achille');
    const r2 = lu();
    await p.click('.ps-profil [data-q="blessure"]'); await p.fill('.ps-profil [name="blessure"]', 'entorse'); await p.fill('.ps-profil [name="debut"]', '2026-10-12'); await p.click('.ps-profil .ps-valeur [type="submit"]'); await p.waitForSelector('.ps-profil .ps-ligne-q'); await pause();
    const r3 = lu();
    pb.push(egal([['2026-10-01T08:00:00.000Z', null], true, false, true],
      [r1, r2[0] > PROFIL.maj, !!r2[1], !!r3[1] && r3[0] === r3[1]],
      'Mon profil : réponse inchangée, rien ; points fragiles changés, `maj` seul (semaine en cours gardée) ; blessure, `maj` et `maj_semaine`'));
    pb.push(egal([], erreurs, 'Mon profil : erreurs JavaScript'));
    await ctx.close();

    // Plan couvert, puis profil changé (repère d'allure) : la semaine en cours garde ses séances, les suivantes sont refaites ;
    // l'IA reçoit la semaine gardée sans jour possible. Avec `maj_semaine` (jours changés), la semaine en cours est refaite aussi.
    const visite = async (d, maintenant) => {
      const o = await ouvrir(nav, 'preparation.html', 1200, d, {}, Object.assign({}, PARIS, { maintenant: new Date(maintenant) }));
      await o.p.waitForFunction(() => document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b'), null, { timeout: 60000 });
      for (let k = 0; k < 10; k++) { const n = d.appels.length; await pause(); if (n === d.appels.length) break; }
      await o.ctx.close(); return o.erreurs;
    };
    for (const semaine of [false, true]) {
      d = base();
      await visite(d, '2026-10-20T10:00:00+02:00');
      const sem1 = () => d.seances.filter(s => s.date >= '2026-10-21' && s.date <= '2026-10-25').map(s => s.id).sort();
      const avant1 = sem1(), apres = d.seances.filter(s => s.date >= '2026-10-26').map(s => s.id);
      const n0 = d.appels.length, avantIds = new Set(d.seances.map(s => s.id));
      Object.assign(d.profil_entrainement[0], { temps_10km_s: 2600, maj: '2026-10-21T06:00:00.000Z' }, semaine ? { maj_semaine: '2026-10-21T06:00:00.000Z' } : {});
      d.horloge = '2026-10-21T07:00:00.000Z';
      const err = await visite(d, '2026-10-21T10:00:00+02:00');
      const cx = d.appels[n0].contexte, j = cx.semaines[0].jours.find(x => x.date === '2026-10-22');
      pb.push(egal([5, !semaine, semaine ? [] : ['course', 'renforcement'], true, semaine ? 'refaite' : 'gardée', []],
        [d.appels.length - n0, JSON.stringify(sem1()) === JSON.stringify(avant1), semaine ? (cx.semaines[0].jours.find(x => x.date === '2026-10-20') || {}).possible : j.possible.length ? j.possible : ['course', 'renforcement'],
          d.seances.filter(s => s.date >= '2026-10-26').every(s => !apres.includes(s.id)), JSON.stringify(sem1()) === JSON.stringify(avant1) ? 'gardée' : 'refaite', invariants(d, '2026-10-21', avantIds, moi)],
        semaine ? 'jours changés (maj_semaine) : tout le plan refait, semaine en cours comprise' : 'repère d\'allure changé (maj seul) : semaine en cours gardée (mêmes séances), les suivantes refaites (5 blocs) ; aucune anomalie'));
      if (!semaine) pb.push(egal([[], 'semaine en cours gardée : aucune séance'], [j.possible, j.garde], 'contexte : la semaine gardée sans jour possible, et dit pourquoi'));
      pb.push(egal([], err, 'mise à jour : erreurs JavaScript'));
    }
    return pb;
  },

  // Six semaines, visite après visite : séances faites, déplacée, oubliée, profil modifié, course confirmée, deux visites qui se chevauchent,
  // revue des 4 semaines ; l'IA fait une faute un appel sur trois. Après chaque visite, les invariants du bilan de santé.
  async preparationFil(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = [];
    d.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730 }];
    d.fautes = [null, 'course', null, 'doublon', null, 'passe', null, 'volume', null, 'annee', null, 'coupee'];
    d.relais = relais(d, moi);
    const journal = [];
    let dernier = '2026-10-19', saut = 0;
    // Séances de l'IA passées depuis la dernière visite : faites (une sur sept oubliée), comme si le coureur les avait cochées.
    const passer = auj => {
      d.seances.filter(s => s.origine === 'ia' && !s.faite && s.date >= dernier && s.date < auj).forEach(s => { if (++saut % 7) s.faite = true; });
      dernier = auj;
    };
    const visite = async (auj, quoi, deux) => {
      passer(auj);
      d.horloge = auj + 'T07:00:00.000Z';
      const avant = new Set(d.seances.map(s => s.id));
      const o = Object.assign({}, PARIS, { maintenant: new Date(auj + 'T09:00:00+01:00') });
      // Deux visites qui se chevauchent : deux pages ouvertes en même temps (onglets rouverts, deux appareils ; chaque appel prend 0,4 s).
      d.lent = deux ? 400 : 0;
      const pages = await Promise.all((deux ? [0, 0] : [0]).map(async t => { await new Promise(r => setTimeout(r, t)); return ouvrir(nav, 'preparation.html', 1200, d, {}, o); }));
      for (const { p } of pages) await p.waitForFunction(() => document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b'), null, { timeout: 90000 });
      for (let k = 0; k < 10; k++) { const n = d.appels.length; await pause(); if (n === d.appels.length) break; }
      // Anomalies regroupées par lettre du bilan : le nombre et la première.
      const tout = invariants(d, auj, avant, moi), err = [...new Set(tout.map(x => x[0]))].map(k => { const l = tout.filter(x => x[0] === k); return l[0] + (l.length > 1 ? ' (et ' + (l.length - 1) + ' autres)' : ''); });
      journal.push(auj + ' ' + quoi + (err.length ? ' : ' + err.join(' ; ') : ''));
      pb.push(egal([], err, 'fil, ' + auj + ' (' + quoi + ') : invariants du bilan de santé'));
      pb.push(egal([], pages.flatMap(x => x.erreurs), 'fil, ' + auj + ' : erreurs JavaScript'));
      for (const { ctx } of pages) await ctx.close();
    };

    await visite('2026-10-20', 'première visite : tout le plan');
    await visite('2026-10-23', 'séances faites');
    // Une séance de l'IA déplacée au lendemain par le coureur (date_prevue garde le jour d'origine).
    const dep = d.seances.filter(s => s.origine === 'ia' && !s.faite && s.type === 'run' && s.libelle === 'Endurance' && s.date > '2026-10-27').sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    if (dep) Object.assign(dep, { date_prevue: dep.date, date: jour(dep.date, -1) });
    await visite('2026-10-27', 'séance déplacée');
    d.profil_entrainement[0].maj = '2026-10-29T08:00:00.000Z';
    await visite('2026-10-30', 'profil modifié : tout le plan refait');
    // La Corrida de Noël (Plaisir) passe en option puis redevient confirmée : la saison a changé, deux pages ouvertes en même temps.
    d.preferences[0].plan_maj = '2026-11-02T08:00:00.000Z';
    await visite('2026-11-03', 'course confirmée, deux visites en même temps', true);
    await visite('2026-11-07', 'séances faites');
    await visite('2026-11-12', 'semaine de course');
    await visite('2026-11-17', 'lendemain de week-end de course');
    await visite('2026-11-21', 'récupération');
    await visite('2026-11-24', 'revue des 4 semaines');
    await visite('2026-11-28', 'séances faites');
    await visite('2026-12-01', 'fin du fil');
    pb.push(egal(true, d.appels.length > 10, 'fil : l\'IA a bien été appelée tout au long (' + d.appels.length + ' appels)'));
    if (pb.some(x => x)) console.log(journal.join('\n'));
    return pb;
  }
};
