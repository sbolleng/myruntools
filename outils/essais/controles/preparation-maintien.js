// Contrôles du banc d'essai (voir ../essais.js) : Me maintenir en forme et construction des séances
// (spécification Préparation, § 2.1, § 4.2, § 5.0 ; jeu d'essai du § 10, « construction des séances et maintien »).
const { path, CAPTURES, ouvrir, PARIS, jeuObjectif, pause, egal, DOSSIER } = require('../commun');

module.exports = {
  async preparationMaintien(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const COMPLET = { utilisateur: moi, niveau: 'intermediaire', engagement: 'equilibre', volume_tranche: '20-40', volume_max_tranche: 'idem', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], nb_sorties: 3, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, maj: '2026-10-01T10:00:00Z' };
    // Ni rôle (aucune course n'agit sur le plan), ni course courue (elles compteraient dans SL₀) ; séances faites au besoin.
    const copie = (profil, seances, f) => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.propositions = []; d.appels = [];
      d.courses = d.courses.filter(c => c.etat !== 'courue'); d.courses.forEach(c => { c.role = null; });
      d.seances = seances || []; d.profil_entrainement = profil ? [Object.assign({}, COMPLET, profil)] : [];
      d.relais = corps => { d.appels.push(corps); return { status: 200, body: { id: 'prop-' + d.appels.length, reponse: { recommandation: 'Entretien.', seances: [] } } }; };
      if (f) f(d);
      return d;
    };
    // n séances faites de km kilomètres, une tous les deux jours avant le 19 octobre 2026.
    const faites = (n, km) => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(2026, 9, 18 - i)); return { id: 'f' + i, utilisateur: moi, date: d.toISOString().slice(0, 10), type: 'run', libelle: 'Endurance', duree_s: 2700, distance_km: km, intensite: 'facile', faite: true, origine: 'saisie' }; });
    const ecran = p => p.evaluate(() => { const e = document.querySelector('.pp'); return e ? e.dataset.ecran : null; });
    const vers = async (p, k) => { await p.waitForFunction(k => (document.querySelector('.pp') || {}).dataset && document.querySelector('.pp').dataset.ecran === k, k); };
    const choix = p => p.evaluate(() => [...document.querySelectorAll('.pp .ps-choix')].map(b => b.textContent.replace('✓', '').replace(/\s+/g, ' ').trim()));

    // 1. Parcours : Me maintenir en forme, profil complet (écrans du profil sautés), puis la carte du maintien.
    let d = copie(COMPLET);
    d.profil_entrainement[0].plan_mode = 'course';
    let { p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
    await vers(p, 'plan');
    const plan = await choix(p);
    await p.click('[data-plan="forme"]'); await vers(p, 'distance');
    const dist = await choix(p);
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'maintien-distance.png') });
    await p.click('[data-dist="courte"]'); await vers(p, 'recap');
    const recap = await p.evaluate(() => [document.querySelector('.pp .ps-titre').textContent, document.querySelector('.pp .ps-sous').textContent, [...document.querySelectorAll('.pp .ps-ligne-q > span:first-child')].map(e => e.textContent)]);
    pb.push(egal([['Une course ou un trailPréparer une course de ta saison.', 'Me maintenir en formeGarder ton niveau, sans course visée.'],
      ['Courte · 5 à 10 km RecommandéePour reprendre, ou courir 10 km à l\'aise.', 'Moyenne · 11 à 21 kmPour tenir un semi.', 'Longue · 22 à 42 kmPour garder tes longues distances.'],
      ['Me maintenir en forme', 'Courte · 5 à 10 km · à partir du lun. 26 oct. 2026', ['Distance', 'Niveau', 'Blessures', 'Volume', 'Repère d\'allure', 'Ta semaine']]],
      [plan, dist, recap], 'parcours : deux plans à l\'écran 1 ; Ta distance (Courte recommandée) ; récapitulatif du maintien, sans Ta course, Ton but ni Début (Préparation, § 5.0)'));
    await p.click('.pp [data-pp="construire"]');
    await p.waitForSelector('.ps-maintien', { timeout: 15000 });
    const pe = d.profil_entrainement[0];
    const carte = await p.evaluate(() => [document.querySelector('.ps-maintien .ps-titre').textContent, document.querySelector('.ps-maintien .ps-sous').textContent, document.querySelector('.ps-maintien .ps-place').textContent,
      !!document.querySelector('.ps-maintien [data-distance]'), document.querySelectorAll('.ps-g-col').length]);
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'maintien-plan.png') });
    pb.push(egal([['forme', 'courte', '2026-10-26'], true, ['Me maintenir en forme', 'Courte · 5 à 10 km', 'Début le lun. 26 oct. 2026', true, 7]],
      [[pe.plan_mode, pe.forme_distance, pe.forme_debut], d.appels.length > 0, carte],
      'Construire mon plan : mode, distance et premier lundi dans Mon profil ; l\'IA propose ; la carte du maintien (✎), le graphique sur 8 semaines'));
    await ctx.close();

    // 2. Trajectoire du maintien : Courte, 3 sorties, SL₀ 8 km, V₀ 20 km (10 séances de 8 km) ; puis V₀ 40 km (20 séances).
    // Tranches déclarées basses (0 à 20 km, moins d'1 h) : le mesuré l'emporte ; profil déclaré par défaut (20 à 40 km, 1 h 30 à 2 h) : la déclaration.
    const traj = async (seances, declare) => {
      const dd = copie(Object.assign({ plan_mode: 'forme', forme_distance: 'courte', forme_debut: '2026-10-19' }, declare ? {} : { volume_tranche: '0-20', sortie_tranche: '-1h' }), seances);
      const o = await ouvrir(nav, 'preparation.html', 1200, dd, {}, PARIS);
      await o.p.waitForSelector('.ps-maintien');
      const r = await o.p.evaluate(() => { const x = [...document.querySelectorAll('*')].find(e => e.__ctx).__ctx, P = window.mrtPreparation, ps = P.planSaison(x), t = P.trajectoire(x, ps.maintien);
        return [[...t.semaines.values()].slice(0, 6).map(w => [w.phase, w.sortieLongue, w.volume]), t.sl0, t.v0, P.phaseDe(ps, '2026-11-09').phase, P.phaseDe(ps, '2026-11-16').phase]; });
      const ia = await o.p.evaluate(() => { const x = [...document.querySelectorAll('*')].find(e => e.__ctx).__ctx, c = window.mrtSeancesIA.contexte(x, '2026-10-19');
        return [c.semaines[0].trajectoire.construction.seances_de_qualite, c.semaines[0].trajectoire.construction.qualite_max_par_semaine, c.me_maintenir_en_forme.distance, c.semaines[0].semaine_de_maintien]; });
      await o.ctx.close();
      return [r, ia];
    };
    const [t20, ia20] = await traj(faites(10, 8));
    pb.push(egal([[['entretien', 8.5, 21], ['entretien', 9, 22.5], ['entretien', 9.5, 24], ['deload', 6.5, 18.5], ['entretien', 10, 25], ['entretien', 8, 24]], 8, 20, 'deload', 'entretien'],
      t20, 'trajectoire du maintien : sorties longues 8,5 · 9 · 9,5 · 6,5 · 10 · 8 ; volumes 21 · 22,5 · 24 · 18,5 · 25 · 24 (une qualité de 40 min, une endurance de 40 min puis 5 min de plus par semaine, § 4.3) ; une semaine d\'Allègement sur quatre (§ 2.1, § 4.1)'));
    const [tDecl] = await traj(faites(10, 8), true);
    pb.push(egal([16.5, 30], [tDecl[1], tDecl[2]], 'départ déclaré : 20 à 40 km (milieu : 30 km) et 1 h 30 à 2 h (105 min à 9,5 km/h : 16,5 km) l\'emportent sur le mesuré (V₀ 20 km, SL₀ 8 km)'));
    pb.push(egal(['alterner d\'une semaine à l\'autre : Fractionné, Seuil, Côtes', 1, 'Courte (5 à 10 km)', 1], ia20, 'contexte de l\'IA : la séance de qualité attendue, une au plus avec 3 sorties, la distance d\'entretien (§ 4.2)'));
    const [t40] = await traj(faites(20, 8));
    pb.push(egal([28, 28, 28], [t40[0][0][2], t40[0][1][2], t40[0][2][2]], 'trajectoire du maintien, V₀ 40 km : volumes des semaines de charge au moins 28 km (70 % de V₀)'));

    // 3. Garde-fous de la construction des séances (§ 4.2), semaine du 19 octobre (volume visé 22,5 km, 3 séances).
    d = copie({ plan_mode: 'forme', forme_distance: 'courte', forme_debut: '2026-10-19' }, faites(10, 8));
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await p.waitForSelector('.ps-maintien');
    const gf = await p.evaluate(() => {
      const x = [...document.querySelectorAll('*')].find(e => e.__ctx).__ctx, IA = window.mrtSeancesIA;
      const s = (date, libelle, km, intensite, kt) => ({ date, type: 'run', libelle, duree_min: 50, distance_km: km, denivele_m: 0, intensite, description: 'a\nb\nc', km_travail: kt || 0 });
      const base = [s('2026-10-20', 'Seuil : 3 x 5 min', 5, 'moderee', 3), s('2026-10-22', 'Endurance', 4, 'facile'), s('2026-10-24', 'Sortie longue', 8.5, 'facile')];
      const err = r => IA.gardeFous({ recommandation: '', seances: r }, x, '2026-10-19').filter(e => /modérées ou intenses|de travail/.test(e));
      const quatre = Object.assign({}, x, { profil: Object.assign({}, x.profil, { nb_sorties: 4, jours_course: [2, 3, 4, 6] }) });
      const deSuite = IA.gardeFous({ recommandation: '', seances: [s('2026-10-20', 'Seuil : 3 x 5 min', 5, 'moderee', 3), s('2026-10-21', 'Fractionné : 6 x 1 min', 4, 'intense', 1.5), s('2026-10-22', 'Endurance', 3.5, 'facile'), s('2026-10-24', 'Sortie longue', 8.5, 'facile')] }, quatre, '2026-10-19').filter(e => /de suite/.test(e));
      // Deux séances dures faites de suite (dim. 18 et lun. 19) : l'IA n'y peut rien, pas de refus ; une séance dure proposée le 20, collée au 19 : refusée.
      const cotes = (id, date) => ({ id, utilisateur: x.profil.utilisateur, date, type: 'run', libelle: 'Côtes : 7 x 30 s en côte', intensite: 'intense', faite: true, origine: 'ia', distance_km: 6, duree_s: 2700 });
      const faitesDeSuite = Object.assign({}, quatre, { seances: x.seances.concat([cotes('c18', '2026-10-18'), cotes('c19', '2026-10-19')]) });
      const passe = r => IA.gardeFous({ recommandation: '', seances: r }, faitesDeSuite, '2026-10-19').filter(e => /de suite/.test(e));
      deSuite.push(passe([s('2026-10-21', 'Endurance', 4, 'facile'), s('2026-10-22', 'Endurance', 3.5, 'facile'), s('2026-10-24', 'Sortie longue', 8.5, 'facile')]).length,
        passe([s('2026-10-20', 'Seuil : 3 x 5 min', 5, 'moderee', 3), s('2026-10-22', 'Endurance', 3.5, 'facile'), s('2026-10-24', 'Sortie longue', 8.5, 'facile')]).length);
      return [err(base), err([base[0], s('2026-10-22', 'Fractionné : 6 x 1 min', 4, 'intense', 1.5), base[2]]), err([s('2026-10-20', 'Seuil : 3 x 7 min', 5, 'moderee', 3.5), base[1], base[2]]), deSuite,
        [IA.plafondTravail('Seuil', 40), IA.plafondTravail('Seuil', 20), IA.plafondTravail('Fractionné', 30), IA.plafondTravail('Fractionné', 200)]];
    });
    pb.push(egal([[], ['semaine du lun. 19 oct. 2026 : 2 séances modérées ou intenses, 1 au plus'], ['mar. 20 oct. 2026 : Seuil de 3,5 km de travail, 3 km au plus (10 % de 22,5 km)'],
      ['mar. 20 oct. 2026 et mer. 21 oct. 2026 : deux séances modérées ou intenses de suite', 0, 1], [4, 3, 2.4, 10]],
      gf, 'garde-fous : une séance dure au plus avec 3 sorties ; jamais deux jours de suite (sauf deux séances déjà faites : l\'IA n\'y peut rien) ; distance de travail sous 10 % (seuil, 3 km au moins) et 8 % (fractionné, 2 à 10 km) du volume (§ 4.2)'));
    // ✎ : l'écran Ta distance seul ; Moyenne s'enregistre aussitôt, retour au plan.
    await p.click('.ps-maintien [data-distance]'); await vers(p, 'distance');
    const seul = [await ecran(p), await p.locator('.pp [data-pp="retour"]').count(), await p.locator('.pp [data-pp="fermer"]').count()];
    await p.click('[data-dist="moyenne"]');
    await p.waitForFunction(() => (document.querySelector('.ps-maintien .ps-sous') || {}).textContent === 'Moyenne · 11 à 21 km');
    pb.push(egal([['distance', 0, 1], 'moyenne'], [seul, d.profil_entrainement[0].forme_distance], '✎ de la carte : Ta distance seul, croix ; Moyenne enregistrée, la carte suit'));
    await ctx.close();

    // 4. Ton but : une course sur route (Corrida de Noël, 10 km, repère 10 km en 00:45:30).
    d = copie(COMPLET);
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await vers(p, 'plan');
    await p.click('[data-plan="course"]'); await vers(p, 'course');
    await p.click('[data-course="' + id(2) + '"]'); await vers(p, 'but');
    const but0 = await choix(p);
    await p.click('[data-but="temps"]'); await pause();
    const val = await p.inputValue('.pp-form [name="but"]');
    const note0 = await p.evaluate(() => [...document.querySelectorAll('.pp-form .pp-note')].map(e => e.textContent));
    await p.fill('.pp-form [name="but"]', '00:42:00'); await p.click('[data-but="temps"]'); await pause();
    const note1 = await p.evaluate(() => [...document.querySelectorAll('.pp-form .pp-note')].map(e => e.textContent));
    await p.click('.pp [data-pp="continuer"]'); await vers(p, 'debut');
    pb.push(egal([['FinirArriver au bout, à ton rythme.', 'Viser un tempsTes allures suivent le temps que tu vises.'], '00:45:30', ['Estimé d\'après 10 km en 00:45:30 : 00:45:30.'], ['Estimé d\'après 10 km en 00:45:30 : 00:45:30.', 'Temps ambitieux : les allures suivront ce temps.'], 'debut'],
      [but0, val, note0, note1, await ecran(p)], 'Ton but : Finir ou Viser un temps, prérempli par le temps estimé ; plus de 5 % plus rapide : « Temps ambitieux » ; puis Début (§ 5.0, 6 bis)'));
    await ctx.close();
    return pb;
  },
};
