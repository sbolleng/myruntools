// Contrôles du banc d'essai (voir ../essais.js) : la semaine bâtie à partir des séances, l'engagement, le temps disponible,
// le test de 6 min et le saut de départ (spécification Préparation, § 4.3, § 4.4, § 5.0 bis ; jeu d'essai du § 10, n° 41).
const { modifier, ouvrir, PARIS, jeuObjectif, pause, egal } = require('../commun');

module.exports = {
  async preparationSemaine(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const BASE = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [1, 2, 4, 6], nb_sorties: 4, jour_long: 6, allure_type: '10km', temps_10km_s: 2730 };
    const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [Object.assign({}, BASE)];
    let { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
    await p.waitForSelector('.ps-saison');
    // Trail des Gorges couru en marathon (sortie longue en km) : les trois engagements, puis le temps disponible.
    const calc = await p.evaluate(base => {
      const P = window.mrtPreparation, c0 = document.getElementById('saison').__ctx;
      const route = Object.assign({}, c0, { seances: [], courses: c0.courses.map(x => (x.course === 'Trail des Gorges' ? Object.assign({}, x, { format: 'route_marathon' }) : x)) });
      const traj = pr => { const c = Object.assign({}, route, { profil: Object.assign({}, base, pr) }), sx = P.planSaison(c).saisons.find(x => x.course.course === 'Trail des Gorges');
        return [...P.trajectoire(c, sx, '2026-10-20').semaines.values()]; };
      const resume = ws => ws.slice(0, 4).map(w => [w.volume, w.sortieLongue, w.seances.qualites, w.seances.duree_qualite, w.seances.endurances, w.seances.duree_endurance]);
      const dispo = traj({ duree_max_semaine_min: 60, duree_max_longue_min: 120 });
      return { douceur: resume(traj({ engagement: 'douceur' })), equilibre: resume(traj({})), engage: resume(traj({ engagement: 'engage' })), blesse: resume(traj({ engagement: 'engage', blessure: 'tendinite' })),
        debutant: resume(traj({ engagement: 'engage', niveau: 'debutant' })), debutantEq: resume(traj({ niveau: 'debutant' })), bas: resume(traj({ engagement: 'engage', volume_tranche: '0-20', sortie_tranche: '-1h' })),
        dispoMax: Math.max(...dispo.map(w => Math.max(w.seances.duree_qualite || 0, w.seances.duree_endurance || 0))), dispoSL: Math.max(...dispo.map(w => w.sortieLongue)),
        limite: P.limiteDispo({ allure_type: 'vma', vma: 10 / 0.65, duree_max_longue_min: 120 }, { format: 'trail_court', distance: 33, dplus: 1189 }),
        sansLimite: P.limiteDispo({ allure_type: 'vma', vma: 10 / 0.65 }, { format: 'trail_court', distance: 33, dplus: 1189 }) };
    }, BASE);
    // Chaque semaine : [volume, sortie longue, qualités, durée d'une qualité, endurances, durée d'une endurance] ; les 4 premières (S4 allégée).
    pb.push(egal({ douceur: [[21, 0, 0, 0, 4, 33], [35, 23, 1, 40, 1, 35], [37.5, 25, 1, 40, 1, 40], [28.5, 10, 1, 40, 1, 30]],
      equilibre: [[21, 0, 0, 0, 4, 33], [36.5, 23, 1, 40, 1, 45], [39.5, 25, 1, 40, 1, 50], [29.5, 10, 1, 40, 1, 35]],
      engage: [[21, 0, 0, 0, 4, 33], [40.5, 23, 2, 40, 1, 30], [46.5, 25, 2, 40, 1, 55], [30, 10, 1, 40, 1, 38]] },
      { douceur: calc.douceur, equilibre: calc.equilibre, engage: calc.engage },
      'engagement (§ 4.3), Intermédiaire, 4 séances ; S1 en récupération, la même pour les trois : En douceur, une qualité, endurances au minimum (30 min) ; Équilibré, endurances au départ (40 min) ; Engagé, deux qualités, endurances jusqu\'à 60 min'));
    pb.push(egal([true, true, true], [JSON.stringify(calc.blesse) === JSON.stringify(calc.douceur), calc.debutant.every((w, i) => w[2] === calc.debutantEq[i][2]), JSON.stringify(calc.bas.slice(1)) === JSON.stringify(calc.engage.slice(1))],
      'engagement : blessure en cours, En douceur d\'office ; Débutant Engagé, les qualités d\'Équilibré ; volume récent bas, Engagé garde toutes ses séances (hors récupération)'));
    pb.push(egal([60, 19, { conseille: 180, limite: 120 }, null], [calc.dispoMax, calc.dispoSL, calc.limite, calc.sansLimite],
      'temps disponible : séances de semaine sous 1 h ; sortie longue sous 2 h (19 km à la vitesse d\'endurance) ; trail court de 33 km et 1 189 m, 2 h déclarées : limitée (3 h conseillées) ; « Selon le plan » : rien à dire'));
    // Test de 6 min (§ 4.4) : repère « Je ne sais pas ».
    const t6 = await p.evaluate(base => {
      const P = window.mrtPreparation, IA = window.mrtSeancesIA, c0 = document.getElementById('saison').__ctx;
      const c = pr => Object.assign({}, c0, { seances: [], profil: Object.assign({}, base, { allure_type: 'inconnu' }, pr) });
      const l = '2026-10-19', ps = x => P.planSaison(x);
      const sem = pr => IA.semaineDuTest(c(pr), l, ps(c(pr)));
      const fait = Object.assign(c({}), { seances: [{ id: 't', date: '2026-10-13', type: 'run', libelle: IA.TEST, faite: true }] });
      const lt = sem({});
      const ctxIA = IA.contexte(c({}), l), w = (ctxIA.semaines || []).find(x => x.lundi === lt) || {};
      const s = (date, libelle, intensite) => ({ date, type: 'run', libelle, duree_min: 45, distance_km: 8, intensite });
      const g = l2 => IA.gardeFous({ recommandation: '', seances: l2 }, c({}), l).filter(x => /test de 6 min/.test(x));
      const jt = lt ? [1, 2, 3, 4, 5, 6].map(k => { const d = new Date(lt + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }) : [];
      return { lt, blesse: sem({ blessure: 'tendinite' }), connu: sem({ allure_type: '10km' }), fait: IA.semaineDuTest(fait, l, ps(fait)), test: !!(w.test && w.test.seance === IA.TEST),
        sans: g([]), deux: jt.length ? g([s(jt[0], IA.TEST, 'intense'), s(jt[2], IA.TEST, 'intense')]) : null, veille: jt.length ? g([s(jt[0], 'Seuil', 'intense'), s(jt[1], IA.TEST, 'intense')]) : null,
        bon: jt.length ? g([s(jt[1], IA.TEST, 'intense')]) : null };
    }, BASE);
    pb.push(egal({ lt: '2026-10-19', blesse: null, connu: null, fait: null, test: true, sans: ['semaine du lun. 19 oct. 2026 : un « Fractionné : test de 6 min », et un seul (repère d\'allure inconnu)'],
      deux: ['semaine du lun. 19 oct. 2026 : un « Fractionné : test de 6 min », et un seul (repère d\'allure inconnu)'], veille: ['mer. 21 oct. 2026 : veille du test de 6 min, aucune séance modérée ou intense'], bon: [] }, t6,
      'test de 6 min (§ 4.4) : la première semaine, envoyée à l\'IA ; ni blessé, ni repère connu, ni test déjà fait ; garde-fous : un et un seul, rien de dur la veille'));
    pb.push(egal([], erreurs, 'semaine bâtie à partir des séances, erreurs JavaScript'));
    await ctx.close();

    // Fenêtre d'une séance faite, test de 6 min (§ 4.4) : la distance, 1 420 m, donne une VMA de 14,2 km/h, rangée dans Mon profil.
    const d2 = JSON.parse(JSON.stringify(db)); d2.ecritures = []; d2.propositions = []; d2.profil_entrainement = [Object.assign({}, BASE, { allure_type: 'inconnu', temps_10km_s: null })];
    d2.seances = [{ id: 'se-t', utilisateur: moi, date: '2026-10-19', type: 'run', libelle: 'Fractionné : test de 6 min', faite: true, ressenti: 9, duree_s: 2400, distance_km: 6, intensite: 'intense', origine: 'ia', etat: 'acceptee', course: null },
      { id: 'se-e', utilisateur: moi, date: '2026-10-20', type: 'run', libelle: 'Endurance', faite: true, ressenti: 3, duree_s: 2400, distance_km: 6, intensite: 'facile', origine: 'saisie', etat: 'acceptee', course: null }];
    ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 1200, d2, {}, PARIS));
    await p.click('[data-edit="se-e"]'); await p.waitForSelector('.cal-seance'); await modifier(p);
    const sansChamp = await p.locator('.cal-seance [name="test_m"]').count();
    await p.click('.cal-seance [data-act="annuler"]'); await pause();
    if (await p.locator('.mrt-dialogue').count()) { await p.click('.mrt-dialogue-boutons button:last-child'); await pause(); }
    await p.waitForSelector('.cal-seance', { state: 'detached' });
    await p.click('[data-edit="se-t"]'); await p.waitForSelector('.cal-seance'); await modifier(p);
    const lib = await p.textContent('.cal-seance .cal-test > span');
    await p.fill('.cal-seance [name="test_m"]', '450'); await p.click('.cal-seance button[type="submit"]'); await pause();
    const m1 = await p.textContent('.cal-seance .cal-msg, .cal-seance [role="alert"]');
    await p.fill('.cal-seance [name="test_m"]', '1 420'); await p.click('.cal-seance button[type="submit"]');
    await p.waitForSelector('.mrt-dialogue');
    const annonce = await p.textContent('.mrt-dialogue');
    const st = d2.seances.find(x => x.id === 'se-t'), pe = d2.profil_entrainement[0] || {};
    pb.push(egal([0, 'Distance en 6 min (m)', 'La distance en 6 min doit être comprise entre 600 et 3 000 m.', 'VMA de 14,2 km/h enregistrée dans Mon profil.Fermer', 1420, 'vma', 14.2],
      [sansChamp, lib, m1, annonce, st.test_m, pe.allure_type, pe.vma], 'test de 6 min faite : le champ (pas sur une autre séance), 450 m refusés, 1 420 m : VMA de 14,2 km/h rangée dans Mon profil, le message'));
    pb.push(egal([], erreurs, 'test de 6 min, erreurs JavaScript'));
    await ctx.close();

    // Récapitulatif (§ 5.0 bis, n° Q11) : 0 à 20 km par semaine, moins d'1 h en sortie longue, Engagé : la semaine 1 dépasse de plus de 20 % la semaine déclarée.
    const d3 = JSON.parse(JSON.stringify(db)); d3.ecritures = []; d3.seances = []; d3.propositions = []; d3.appels = [];
    d3.courses.forEach(c => { if (c.role === 'objectif' || c.role === 'objectif_intermediaire') c.role = 'preparatoire'; });
    d3.profil_entrainement = [Object.assign({}, BASE, { engagement: 'engage', volume_tranche: '0-20', sortie_tranche: '-1h', volume_max_tranche: 'idem' })];
    ({ p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d3, {}, PARIS));
    const vers = async k => { await p.waitForFunction(k => (document.querySelector('.pp') || {}).dataset && document.querySelector('.pp').dataset.ecran === k, k); };
    await vers('plan'); await p.click('[data-plan="course"]'); await vers('course');
    await p.click('[data-course="' + id(3) + '"]'); await vers('but');
    await p.click('[data-but="finir"]'); await pause();
    if ((await p.evaluate(() => document.querySelector('.pp').dataset.ecran)) === 'but') await p.click('.pp [data-pp="continuer"]');
    await vers('debut'); await p.click('.pp [data-debut="0"]'); await vers('recap');
    const notes = await p.evaluate(() => [...document.querySelectorAll('.pp-recap ~ .pp-note')].map(e => e.textContent));
    pb.push(egal(['Semaine 2 : 02:30:00 de course, environ 01:00:00 aujourd\'hui.'], notes, 'récapitulatif (n° Q11) : la première semaine hors récupération bien au-delà de la semaine déclarée, dit sans rien bloquer'));
    pb.push(egal([], erreurs, 'saut de départ, erreurs JavaScript'));
    await ctx.close();
    return pb;
  },

  // Jours passés et semaine entamée (Préparation 3.59, § 6) : mercredi 18 novembre 2026 ; le graphique en briques (§ 5.1 bis, n° 3).
  async preparationJours(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id, PARIS18 = { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-18T10:00:00+01:00') };
    const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.propositions = [];
    d.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [1, 2, 4, 6], nb_sorties: 4, jour_long: 6, allure_type: '10km', temps_10km_s: 2730 }];
    const se = (id, date, libelle, km, dplus, o) => Object.assign({ id: '00000000-0000-0000-0009-0000000000' + id, utilisateur: moi, date, type: 'run', libelle, distance_km: km, denivele_m: dplus, duree_s: km * 420, origine: 'ia' }, o || {});
    // Côtes faites hier (5 km, 130 m D+), sortie longue prévue dimanche (15 km), une Endurance pas faite lundi.
    d.seances = [se('31', '2026-11-17', 'Côtes : 8 x 1 min', 5, 130, { faite: true, intensite: 'intense' }), se('32', '2026-11-22', 'Sortie longue', 15, 0, { intensite: 'facile' }), se('33', '2026-11-16', 'Endurance', 8, 0, { intensite: 'facile' })];
    const { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 390, d, {}, PARIS18);
    await p.waitForSelector('.ps-graphe');
    const r = await p.evaluate(() => {
      const x = [...document.querySelectorAll('*')].find(e => e.__ctx).__ctx, IA = window.mrtSeancesIA;
      const s = (date, libelle, km, intensite) => ({ date, type: 'run', libelle, duree_min: 50, distance_km: km, denivele_m: 0, intensite, description: 'a\nb\nc', km_travail: 0 });
      const cx = IA.contexte(x, '2026-11-16'), s1 = cx.semaines[0], s2 = cx.semaines[1];
      const err = IA.gardeFous({ recommandation: '', seances: [s('2026-11-16', 'Endurance', 6, 'facile'), s('2026-11-19', 'Endurance', 6, 'facile')] }, x, '2026-11-16');
      const col = document.querySelector('.ps-g-col.is-courante');
      const briques = e => (e ? [...e.querySelectorAll('.ps-g-b')].map(b => [...b.classList].filter(c => c !== 'ps-g-b').join(' ')) : null);
      return { jours: [0, 1, 3].map(k => s1.jours[k]).map(j => [j.date, j.possible.length, j.passe || '']), entamee: [!!(s1.trajectoire || {}).semaine_entamee, 'volume_km' in (s1.trajectoire || {}), 'volume_km' in (s2.trajectoire || {})],
        err: err.filter(e => /jour passé|km, il faut|au moins une séance/.test(e)), briques: briques(col), detail: (document.querySelector('.ps-detail-v') || {}).textContent };
    });
    pb.push(egal([['2026-11-16', 0, 'jour passé : aucune séance'], ['2026-11-17', 0, 'jour passé : aucune séance'], ['2026-11-19', 1, '']], r.jours, 'contexte de l\'IA : lundi et mardi passés, sans jour possible ; jeudi possible'));
    pb.push(egal([true, false, true], r.entamee, 'contexte de l\'IA : la semaine entamée sans cible de volume, la suivante avec'));
    pb.push(egal(['lun. 16 nov. 2026 : jour passé, aucune séance'], r.err, 'garde-fous : une séance un jour passé refusée ; semaine entamée : ni volume ni qualité exigés'));
    pb.push(egal([['l-sl', 'l-neutre', 'l-cotes is-faite'], 'Volume : 29 km-effort, dont 6 faits'], [r.briques, r.detail], 'graphique : une brique par séance, sortie longue en bas, Endurance pas faite en contour, Côtes faites en plein (couleur du Calendrier) ; détail du volume'));
    pb.push(egal([], erreurs, 'jours passés, erreurs JavaScript'));
    await ctx.close();
    // Course de 9 km reçue de Strava lundi, jour de l'Endurance prévue, question sans réponse (Mes stats, § 6.1) : une seule brique ce jour-là, faite.
    d.seances.push(se('34', '2026-11-16', 'Course en extérieur', 9, 0, { faite: true, origine: 'import', realise_provenance: 'connexion' }));
    const o = await ouvrir(nav, 'preparation.html', 390, d, {}, PARIS18); await o.p.waitForSelector('.ps-graphe');
    pb.push(egal([['l-sl', 'l-neutre is-faite', 'l-cotes is-faite'], 'Volume : 30 km-effort, dont 15 faits', false, []], await o.p.evaluate(() => [[...document.querySelectorAll('.ps-g-col.is-courante .ps-g-b')].map(b => [...b.classList].filter(c => c !== 'ps-g-b').join(' ')), document.querySelector('.ps-detail-v').textContent]).then(l => l.concat(d.seances.find(s => /33$/.test(s.id)).faite || false, [o.erreurs])),
      'graphique, course reçue en attente de réponse : une seule brique ce jour-là, l\'Endurance prévue ne compte pas en plus'));
    await o.ctx.close();
    return pb;
  },
};
