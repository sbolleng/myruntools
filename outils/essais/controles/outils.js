// Contrôles du banc d'essai (voir ../essais.js) : Mes outils (module-outils-specification.md, § 8).
const { path, CAPTURES, DOSSIER, PARIS, ouvrir, pause, egal } = require('../commun');
const TEL = Object.assign({ mobile: true, hauteur: 844 }, PARIS), net = t => String(t || '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const PAGE = 'mes-outils.html', VILLE = 'Mont-Clair, Rhône, France', COURT = 'Mont-Clair', RETENUE = { nom: VILLE, lat: 45.7, lon: 4.8 };

// L'utilisateur de Mes stats (§ 8), activités déjà importées ; meilleur effort : 10 km en 00:50:00 le 15 octobre.
const jeu = (db0, maj) => {
  const db = JSON.parse(JSON.stringify(db0)), U = db.profils[0].id;
  db.profils[0].fc_repos = 52;
  db.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Calendrier', 'Palmarès', 'Profil', 'Stats', 'Outils'];
  db.profil_entrainement = [{ utilisateur: U, vma: 15, fc_max: 186 }];
  db.courses = []; db.seances = []; db.activites = [];
  const faite = (n, date, pratique, type, km, s, dplus, fc, meilleurs) => {
    db.seances.push({ id: 's-' + n, utilisateur: U, date, type, libelle: 'Séance ' + n, faite: true, distance_km: km, duree_s: s, distance_reelle_km: km, duree_reelle_s: s, denivele_reel_m: dplus, fc_moyenne: fc, origine: 'import' });
    db.activites.push({ id: 'a-' + n, utilisateur: U, seance: 's-' + n, pratique, cadence: null, meilleurs: meilleurs || {}, date, provenance: 'export', importe_le: '2026-10-19T08:00:00Z' });
  };
  faite(1, '2026-08-15', 'course', 'run', 10, 3300, 100, 150, { 1000: 330, 5000: 1650, 10000: 3300 });
  faite(2, '2026-09-12', 'trail', 'run', 20, 7800, 600, 145);
  faite(3, '2026-09-20', 'tapis', 'run', 8, 2400, 0, 148);
  faite(4, '2026-10-03', 'autre', 'velo', 40, 4800, 200, 130);
  faite(5, '2026-10-10', 'randonnee', 'randonnee', 12, 9000, 800, 120);
  faite(6, '2026-10-15', 'course', 'run', 12, 3600, 60, 152, { 1000: 300, 5000: 1500, 10000: 3000 });
  db.meteo = { appels: [], recherches: [], air: { 7: [10, 6], 12: [26, 16], 18: [28, 17], 21: [23, 16] },
    villes: { 'Mont-Clair': [{ id: 1, name: 'Mont-Clair', admin1: 'Auvergne-Rhône-Alpes', admin2: 'Rhône', country: 'France', feature_code: 'PPL', latitude: 45.7, longitude: 4.8 },
      { id: 2, name: 'Mont-Clair', admin1: 'Île-de-France', admin2: 'Département de Mont-Clair', country: 'France', feature_code: 'PPL', latitude: 48.8, longitude: 2.3 },
      { id: 3, name: 'Aérodrome de Mont-Clair', admin1: 'Auvergne-Rhône-Alpes', country: 'France', feature_code: 'AIRP', latitude: 45.8, longitude: 4.9 }] } };
  db.persister = true; db.ecritures = [];
  if (maj) maj(db, U);
  return db;
};
const garde = (db, plus) => ({ 'mrt-outils': JSON.stringify(Object.assign({ compte: db.profils[0].id, ville: RETENUE }, plus)) });
const aller = async (nav, db, stockage, opts, hash, w) => {
  const o = await ouvrir(nav, PAGE + (hash || ''), w || 1200, db, stockage || {}, opts || PARIS);
  await o.p.waitForFunction(() => document.querySelector('#outils .card') && !document.querySelector('.ou-moments-z .mrt-patience'));
  return o;
};
const texte = (p, s) => p.$$eval(s, l => l.map(e => e.textContent)).then(l => l.map(net));
const reponse = (p, o) => texte(p, '#' + o + ' .ou-rep > *');
const resume = (p, o) => p.textContent('#' + o + ' .st-resume').then(net);
const moments = p => p.$$eval('.ou-moments tbody tr', l => l.map(r => (r.classList.contains('is-ref') ? '› ' : '') + [...r.children].map(c => c.textContent).join(' | '))).then(l => l.map(net));
const zones = p => p.$$eval('#zones tbody tr td:last-child', l => l.map(c => c.textContent)).then(l => l.map(net));
const revenir = (p, o) => p.isVisible('#' + o + ' [data-revenir]');
const deplier = async (p, ...l) => { for (const o of l) if (!(await p.$eval('#' + o, d => d.open))) { await p.click('#' + o + ' > summary'); await p.waitForFunction(x => document.getElementById(x).open, o); } };
const image = async (p, nom) => { if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'outils-' + nom + '.png'), fullPage: true }); };
const erreurs = (o, ou) => (o.erreurs.length ? ou + ' : erreur JavaScript ' + o.erreurs.join(' ; ') : '');

module.exports = {
  // Menu, arrivée sans ville, ville choisie, moments, corrections, raccourcis, saisie à la main, mémoire, partage.
  async outilsChaleur(nav, db0) {
    const pb = [];
    // Facultatif : absent du menu tant qu'il n'est pas coché, dernier ensuite.
    let db = jeu(db0, d => { d.preferences[0].modules = null; }), o = await ouvrir(nav, 'index.html', 1200, db, {}, PARIS);
    pb.push(egal(0, await o.p.locator('.mrt-tab[href*="mes-outils"]').count(), 'menu : absent par défaut')); await o.ctx.close();
    db = jeu(db0); o = await aller(nav, db); let p = o.p;
    pb.push(egal('Mes outils', net((await texte(p, '.mrt-tab')).pop()), 'menu : dernier, après Mes stats'));
    pb.push(egal([['Mes outils'], 'noindex', 'chaleur'], [await texte(p, 'h1'), await p.getAttribute('meta[name=robots]', 'content'), (await p.$$eval('#outils details[open]', l => l.map(d => d.id))).join()], 'un seul h1, noindex, première ligne seule ouverte'));
    pb.push(egal([['Choisis ta ville pour avoir la météo du jour.'], '6:09', 'true', 0, 0], [await reponse(p, 'chaleur'), await p.inputValue('#ou-chaleur-allure'), await p.getAttribute('[data-raccourci="Endurance"]', 'aria-pressed'), await p.locator('.ou-moments').count(), db.meteo.appels.length + db.meteo.recherches.length], 'sans ville : message, allure d\'endurance, aucun appel à la météo'));
    await image(p, 'sans-ville');
    // Ville : propositions, deux villes du même nom distinguées, l'aérodrome laissé de côté ; un texte sans choix est refusé.
    await p.fill('#ou-ville', 'M'); await p.clock.runFor(400); await pause();
    pb.push(egal(0, db.meteo.recherches.length, 'ville : rien ne part pour une seule lettre'));
    await p.fill('#ou-ville', 'Mont-Clair'); await p.clock.runFor(400); await p.waitForSelector('.lg-auto-l');
    pb.push(egal([VILLE, 'Mont-Clair, Île-de-France, France'], await texte(p, '.lg-auto-l'), 'ville : propositions (département, sinon région)'));
    await image(p, 'villes');
    await p.click('.lg-auto-l'); await p.waitForSelector('.ou-moments');
    pb.push(egal([COURT, 1], [await p.inputValue('#ou-ville'), db.meteo.appels.length], 'ville choisie : un seul appel à la météo'));
    pb.push(egal(['› 12 h | 26 °C | 16 °C | 6:21 à 6:33', '18 h | 28 °C | 17 °C | 6:23 à 6:36', '21 h | 23 °C | 16 °C | 6:19 à 6:29', 'demain 7 h | 10 °C | 6 °C | 6:09'], await moments(p), 'moments : ordre, le premier choisi, plages'));
    const cas = [[0, '6:21 à 6:33 /km', '+12 à +24 s par km · aujourd\'hui à 12 h'], [1, '6:23 à 6:36 /km', '+14 à +27 s par km · aujourd\'hui à 18 h'], [2, '6:19 à 6:29 /km', '+10 à +20 s par km · aujourd\'hui à 21 h'], [3, '6:09 /km', 'Assez frais : garde ton allure.']];
    for (const [i, a, e] of cas) { await p.locator('.ou-moments tbody tr').nth(i).locator('td').nth(i % 2 ? 3 : 0).click(); pb.push(egal([a, e], await reponse(p, 'chaleur'), 'chaleur : moment ' + i)); }
    pb.push(egal('Assez frais : garde ton allure.', await resume(p, 'chaleur'), 'résumé, sans correction'));
    await p.focus('.ou-moments input:checked'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp');
    pb.push(egal(['6:23 à 6:36 /km', '6:23 à 6:36 /km · aujourd\'hui à 18 h'], [(await reponse(p, 'chaleur'))[0], await resume(p, 'chaleur')], 'moments au clavier, résumé'));
    await image(p, 'chaleur');
    // Raccourcis et allure tapée.
    for (const [r, a, c] of [['Seuil', '4:42', '4:53 à 5:03 /km'], ['VMA', '4:00', '4:09 à 4:18 /km']]) { await p.click('[data-raccourci="' + r + '"]');
      pb.push(egal([a, c, r], [await p.inputValue('#ou-chaleur-allure'), (await reponse(p, 'chaleur'))[0], (await texte(p, '[data-raccourci][aria-pressed=true]')).join()], 'raccourci ' + r)); }
    await p.fill('#ou-chaleur-allure', '530');
    pb.push(egal(['5:42 à 5:55 /km', 0], [(await reponse(p, 'chaleur'))[0], await p.locator('[data-raccourci][aria-pressed=true]').count()], 'allure tapée (530) : calcul à la frappe, aucune pastille choisie'));
    await p.press('#ou-chaleur-allure', 'Enter');
    pb.push(egal('5:30', await p.inputValue('#ou-chaleur-allure'), 'allure tapée : remise en forme'));
    await p.fill('#ou-chaleur-allure', '1:10'); await p.press('#ou-chaleur-allure', 'Tab');
    pb.push(egal(['true', 'Entre 2:30 et 15:00.', '5:42 à 5:55 /km'], [await p.getAttribute('#ou-chaleur-allure', 'aria-invalid'), net(await p.textContent('#ou-chaleur-allure-e')), (await reponse(p, 'chaleur'))[0]], 'allure hors bornes : signalée, le dernier résultat reste'));
    await p.click('[data-raccourci="Endurance"]');
    pb.push(egal(['false', ''], [await p.getAttribute('#ou-chaleur-allure', 'aria-invalid'), net(await p.textContent('#ou-chaleur-allure-e'))], 'raccourci : l\'erreur s\'efface'));
    // À la main : on part de la météo affichée, puis on essaie.
    await p.click('[data-manuel]');
    pb.push(egal(['28', '51', false, 0, '6:23 à 6:36 /km', 'Revenir à la météo'], [await p.inputValue('#ou-chaleur-temp'), await p.inputValue('#ou-chaleur-humidite'), await p.isVisible('#ou-ville'), await p.locator('.ou-moments').count(), (await reponse(p, 'chaleur'))[0], await p.textContent('[data-manuel]')], 'à la main : préremplie par la météo, 28 °C et 51 %'));
    pb.push(egal(2, (await reponse(p, 'chaleur')).length, '28 °C et 51 % : pas de message de chaleur extrême'));
    await p.fill('#ou-chaleur-temp', '34'); await p.fill('#ou-chaleur-humidite', '50');
    pb.push(egal(['6:30 à 6:50 /km', '+21 à +41 s par km · 34 °C', 'Chaleur extrême : mieux vaut courir à un autre moment.'], await reponse(p, 'chaleur'), 'à la main : 34 °C et 50 %'));
    await image(p, 'a-la-main');
    await p.click('[data-manuel]');
    pb.push(egal([COURT, 4, true], [await p.inputValue('#ou-ville'), await p.locator('.ou-moments tbody tr').count(), await p.isVisible('#ou-ville')], '« Revenir à la météo » : le tableau et la ville'));
    // Ville effacée, puis un texte sans choix.
    await p.fill('#ou-ville', 'xqz'); await p.clock.runFor(400); await p.waitForFunction(() => document.getElementById('ou-ville-e').textContent);
    pb.push(egal('Aucune ville trouvée.', net(await p.textContent('#ou-ville-e')), 'ville introuvable'));
    await p.focus('#ou-chaleur-allure'); await p.clock.runFor(400);
    pb.push(egal([COURT, '', 4], [await p.inputValue('#ou-ville'), net(await p.textContent('#ou-ville-e')), await p.locator('.ou-moments tbody tr').count()], 'texte sans choix : la ville d\'avant revient'));
    // Mémoire : la ville, l'outil ouvert ; pas l'allure essayée.
    await p.fill('#ou-chaleur-allure', '5:30'); await deplier(p, 'zones'); await p.click('[data-methode="max"]');
    const memoire = JSON.parse(await p.evaluate(() => localStorage.getItem('mrt-outils')));
    pb.push(egal({ compte: db.profils[0].id, methode: 'max', outil: 'zones', ville: RETENUE }, Object.fromEntries(Object.entries(memoire).sort()), 'mémoire : ville, outil, méthode, rien d\'autre'));
    await p.reload(); await p.waitForSelector('#zones[open] .ou-table');
    pb.push(egal([COURT, '6:09', 'zones', 'max'], [await p.inputValue('#ou-ville'), await p.inputValue('#ou-chaleur-allure'), (await p.$$eval('#outils details[open]', l => l.map(d => d.id))).join(), await p.getAttribute('[data-methode][aria-pressed=true]', 'data-methode')], 'rechargée : ville, outil et méthode retrouvés, pas l\'allure'));
    await p.click('#chaleur > summary'); await p.fill('#ou-ville', ''); await p.focus('#ou-chaleur-allure'); await p.clock.runFor(400);
    pb.push(egal([['Choisis ta ville pour avoir la météo du jour.'], null], [await reponse(p, 'chaleur'), await p.evaluate(() => JSON.parse(localStorage.getItem('mrt-outils')).ville)], 'champ vidé : la ville est oubliée'));
    pb.push(egal([], db.ecritures.map(e => e.table), 'aucune écriture en base'));
    pb.push(erreurs(o, 'chaleur')); await o.ctx.close();
    // 22 h : les moments de demain ; l'heure est celle de la ville ; la mémoire d'un autre compte ne sert pas.
    db = jeu(db0); o = await aller(nav, db, garde(db), Object.assign({}, PARIS, { maintenant: new Date('2026-10-20T22:00:00+02:00') }));
    pb.push(egal(['› demain 7 h', 'demain 12 h', 'demain 18 h', 'demain 21 h'], (await moments(o.p)).map(l => l.split(' | ')[0]), 'à 22 h : demain')); await o.ctx.close();
    db = jeu(db0, d => { d.meteo.decalage = -4 * 3600; }); o = await aller(nav, db, garde(db));
    pb.push(egal(['› 7 h', '12 h', '18 h', '21 h'], (await moments(o.p)).map(l => l.split(' | ')[0]), 'ville où il est 4 h : ses heures à elle')); await o.ctx.close();
    db = jeu(db0); o = await aller(nav, db, garde(db, { compte: 'un-autre' }));
    pb.push(egal(['', 0], [await o.p.inputValue('#ou-ville'), db.meteo.appels.length], 'mémoire d\'un autre compte : ignorée')); await o.ctx.close();
    return pb;
  },

  // Zones cardiaques et VO2 max : préremplis, essais, retour au profil.
  async outilsCoeur(nav, db0) {
    const pb = [];
    let db = jeu(db0), o = await aller(nav, db, {}, PARIS, '#zones'), p = o.p;
    const KARVONEN = ['119 – 132 bpm', '132 – 146 bpm', '146 – 159 bpm', '159 – 173 bpm', '173 – 186 bpm'];
    pb.push(egal(['zones', KARVONEN, 'Z2 132 à 146 bpm', false], [(await p.$$eval('#outils details[open]', l => l.map(d => d.id))).join(), await zones(p), await resume(p, 'zones'), await revenir(p, 'zones')], 'zones : lien direct, Karvonen'));
    await p.click('[data-methode="max"]');
    pb.push(egal([['93 – 112 bpm', '112 – 130 bpm', '130 – 149 bpm', '149 – 167 bpm', '167 – 186 bpm'], 0], [await zones(p), await p.locator('#ou-zones-fc_repos').count()], 'zones : % de FC max, sans FC de repos'));
    await p.click('[data-methode="karvonen"]'); await p.fill('#ou-zones-fc_max', '190');
    pb.push(egal(['135 – 149 bpm', true], [(await zones(p))[1], await revenir(p, 'zones')], 'FC max essayée : 190'));
    await image(p, 'zones');
    await p.fill('#ou-zones-fc_repos', '200'); await p.press('#ou-zones-fc_repos', 'Tab');
    pb.push(egal(['Entre 30 et 120.', '135 – 149 bpm'], [net(await p.textContent('#ou-zones-fc_repos-e')), (await zones(p))[1]], 'FC de repos hors bornes : signalée'));
    await p.click('#zones [data-revenir]');
    pb.push(egal([KARVONEN, '186', false], [await zones(p), await p.inputValue('#ou-zones-fc_max'), await revenir(p, 'zones')], '« Revenir à mon profil »'));
    // Les mêmes zones que Mes stats.
    const s = await ouvrir(nav, 'stats.html', 1200, jeu(db0), {}, PARIS); await s.p.waitForSelector('.st-zones table', { state: 'attached' });
    const stats = (await s.p.$$eval('.st-zones tbody tr', l => l.map(r => r.children[1].textContent))).map(t => net(t).replace('à', '–')); await s.ctx.close();
    pb.push(egal(KARVONEN, stats.slice(0, 5).map(t => t.includes('bpm') ? t : t + ' bpm'), 'identiques à Mes stats'));
    // VO2 max.
    await deplier(p, 'vo2max');
    pb.push(egal(['40 ml/kg/min', 'D\'après ton 10 km du 15 oct. 2026 (00:50:00).'], await reponse(p, 'vo2max'), 'VO2 max : meilleur effort'));
    pb.push(egal('40, d\'après ton 10 km du 15 oct. 2026', await resume(p, 'vo2max'), 'VO2 max : résumé'));
    await image(p, 'effort');
    await p.click('[data-source="seance"]');
    const ici = async () => [(await reponse(p, 'vo2max'))[0], await p.inputValue('#ou-vo2max-allure'), await p.inputValue('#ou-vo2max-fc')];
    pb.push(egal([['47 ml/kg/min', '5:00', '152'], '47, d\'après ta séance du 15 oct. 2026', false], [await ici(), await resume(p, 'vo2max'), await revenir(p, 'vo2max')], 'une séance : la plus récente, préremplie'));
    await p.click('[data-seances]');
    pb.push(egal(['15 oct. · 12 km · 5:00 /km', '15 août · 10 km · 5:30 /km'], await texte(p, '#ou-seances .mrt-menu-l'), 'séances proposées : route seulement, récente d\'abord'));
    await image(p, 'seances');
    await p.click('#ou-seances .mrt-menu-l >> nth=1');
    pb.push(egal(['42 ml/kg/min', '5:30', '150'], await ici(), 'séance du 15 août'));
    await p.click('[data-seances]'); await p.click('#ou-seances .mrt-menu-l >> nth=0');
    for (const [fc, n] of [['157', 45], ['147', 49]]) { await p.fill('#ou-vo2max-fc', fc); pb.push(egal([n + ' ml/kg/min', true, n + ' ml/kg/min'], [(await reponse(p, 'vo2max'))[0], await revenir(p, 'vo2max'), await resume(p, 'vo2max')], 'FC moyenne essayée : ' + fc)); }
    await p.fill('#ou-vo2max-allure', '6:00'); await p.fill('#ou-vo2max-fc', '120');
    pb.push(egal(['Séance trop facile pour une estimation juste : choisis-en une plus soutenue.'], await reponse(p, 'vo2max'), 'séance trop facile : pas de résultat'));
    await p.click('#vo2max [data-revenir]');
    pb.push(egal(['47 ml/kg/min', '5:00', '152'], await ici(), 'VO2 max : revenir au profil et à la séance'));
    // D'après une course du Palmarès : son temps se lit dans la réponse, pas dans le résumé.
    const c = await aller(nav, jeu(db0, (d, U) => { d.seances = []; d.activites = []; d.courses = [{ id: 'c-semi', utilisateur: U, course: 'Semi de San Sebastián', format: 'route_semi', date: '2026-10-04', distance: 21.1, dplus: 30, statut: 'confirmee', role: 'preparatoire', etat: 'courue', temps: 6965, dnf: false }]; }), {}, PARIS, '#vo2max');
    pb.push(egal([['38 ml/kg/min', 'D\'après Semi de San Sebastián, 01:56:05, le 4 oct. 2026.'], '38, d\'après Semi de San Sebastián, le 4 oct. 2026'], [await reponse(c.p, 'vo2max'), await resume(c.p, 'vo2max')], 'VO2 max : d\'après une course')); await c.ctx.close();
    // Rien n'est écrit ; pas d'IA ; les appels au dehors ne portent ni allure ni fréquence cardiaque (aucun ici : pas de ville).
    pb.push(egal([[], 0], [db.ecritures.map(e => e.table), db.meteo.appels.length + db.meteo.recherches.length], 'aucune écriture, aucun appel'));
    pb.push(erreurs(o, 'coeur')); await o.ctx.close();
    // Sans effort : d'après la VMA (10 km estimé en 00:44:49).
    db = jeu(db0, d => { d.activites.forEach(a => { a.meilleurs = {}; }); d.seances = []; });
    o = await aller(nav, db, {}, PARIS, '#vo2max');
    pb.push(egal('45 ml/kg/min', (await reponse(o.p, 'vo2max'))[0], 'VO2 max : sans effort, d\'après la VMA')); await o.ctx.close();
    return pb;
  },

  // Ce qui manque (§ 4), la feuille de Mon profil, le site partagé, les petits écrans.
  async outilsManques(nav, db0) {
    const pb = [];
    let db = jeu(db0, d => { d.profils[0].fc_repos = null; d.profil_entrainement = []; d.seances = []; d.activites = []; d.meteo.erreur = true; });
    let o = await aller(nav, db, garde(db)), p = o.p; await p.waitForFunction(() => /indisponible/.test(document.querySelector('#chaleur .ou-rep').textContent));
    pb.push(egal([['Météo indisponible pour l\'instant.'], '', 0], [await reponse(p, 'chaleur'), await p.inputValue('#ou-chaleur-allure'), await p.locator('[data-raccourci]').count()], 'météo en panne, sans VMA : champ vide, pas de raccourci'));
    await p.click('[data-manuel]');
    pb.push(egal(['Écris la température et l\'humidité.'], await reponse(p, 'chaleur'), 'panne : la saisie à la main'));
    await p.fill('#ou-chaleur-temp', '34'); await p.fill('#ou-chaleur-humidite', '50');
    pb.push(egal(['Écris ton allure pour voir la correction.'], await reponse(p, 'chaleur'), 'sans allure'));
    await p.fill('#ou-chaleur-allure', '6:09');
    pb.push(egal('6:30 à 6:50 /km', (await reponse(p, 'chaleur'))[0], 'panne : calcul à la main'));
    await deplier(p, 'zones', 'vo2max');
    pb.push(egal(['Renseigne ta FC max et ta FC de repos dans Mon profil.', 'Renseigne ta FC max et ta FC de repos dans Mon profil.', 'Renseigne ta VMA dans Mon profil.', 'Renseigne ta VMA dans Mon profil.'],
      [(await reponse(p, 'zones'))[0], await resume(p, 'zones'), (await reponse(p, 'vo2max'))[0], await resume(p, 'vo2max')], 'zones et VO2 max : ce qui manque'));
    await p.click('[data-source="seance"]');
    for (const [k, v] of [['fc_max', '186'], ['fc_repos', '52']]) await p.fill('#ou-vo2max-' + k, v);
    pb.push(egal([['Aucune séance de course avec fréquence cardiaque ces 3 derniers mois.'], 0], [await reponse(p, 'vo2max'), await p.locator('[data-seances]').count()], 'aucune séance : le message, pas de menu'));
    await p.fill('#ou-vo2max-allure', '5:00'); await p.fill('#ou-vo2max-fc', '152');
    pb.push(egal('47 ml/kg/min', (await reponse(p, 'vo2max'))[0], 'aucune séance : un essai à la main'));
    // « Mon profil » : la feuille ; ce qui y est noté sert aussitôt.
    await p.click('#zones [data-profil]'); await p.waitForSelector('.mc-panneau');
    pb.push(egal(true, await p.isVisible('.mc-panneau'), '« Mon profil » : la feuille s\'ouvre'));
    db.profils[0].fc_repos = 52; db.profil_entrainement = [{ utilisateur: db.profils[0].id, vma: 15, fc_max: 186 }];
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.mc-panneau')); await pause(); await p.clock.runFor(500); await pause();
    pb.push(egal('186', await p.inputValue('#ou-zones-fc_max'), 'feuille fermée : la FC max sert aussitôt'));
    pb.push(egal(['6:09', 1], [await p.inputValue('#ou-chaleur-allure'), await p.locator('[data-raccourci="Endurance"]').count()], 'feuille fermée : l\'allure tapée reste, les raccourcis arrivent'));
    pb.push(erreurs(o, 'manques')); await o.ctx.close();
    // Météo lente : les trois traits du site à la place du tableau, dans le résumé si l'outil est replié ; puis le tableau.
    db = jeu(db0); o = await aller(nav, db); p = o.p;
    await o.ctx.route(/api\.open-meteo\.com/, async q => { await new Promise(f => setTimeout(f, 1200)); return q.fallback().catch(() => {}); });
    await p.fill('#ou-ville', 'Mont-Clair'); await p.clock.runFor(400); await p.click('.lg-auto-l');
    pb.push(egal([['Chargement de la météo…'], 'Chargement de la météo…', 3], [await texte(p, '.ou-moments-z .mrt-patience-bloc'), await resume(p, 'chaleur'), await p.locator('.ou-moments-z .mrt-trait').count()], 'météo lente : l\'attente du site'));
    await p.waitForSelector('.ou-moments'); pb.push(egal('6:21 à 6:33 /km', (await reponse(p, 'chaleur'))[0], 'météo lente : puis la réponse')); await o.ctx.close();
    // Site partagé : rien des données de santé.
    const autre = '00000000-0000-0000-0000-00000000000b'; db = jeu(db0);
    db.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    db.preferences.push(Object.assign({}, db.preferences[0], { utilisateur: autre }));
    o = await ouvrir(nav, PAGE, 1200, db, { 'mrt-vue': autre }, PARIS); await o.p.waitForSelector('#outils .card');
    pb.push(egal(['Les outils ne sont pas partagés.'], await texte(o.p, '#outils'), 'site partagé')); await o.ctx.close();
    // Petits écrans, tout déplié : rien ne déborde, pas de « WBGT », rien sous 44 px (zonesTactiles).
    for (const w of [320, 360, 390]) {
      db = jeu(db0); o = await aller(nav, db, garde(db), TEL, '', w); await deplier(o.p, 'zones', 'vo2max'); await o.p.click('[data-source="seance"]');
      pb.push(egal([0, 0, false], await o.p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('#outils .table-scroll')].reduce((m, e) => Math.max(m, e.scrollWidth - e.clientWidth, Math.abs(Math.round(e.querySelector('table').getBoundingClientRect().right - document.querySelector('#chaleur .ou-champs').getBoundingClientRect().right))), 0), /WBGT/i.test(document.body.textContent)]), w + ' px : débordement'));
      if (w !== 360) await image(o.p, 'tel-' + w);
      await o.ctx.close();
    }
    return pb;
  }
};
