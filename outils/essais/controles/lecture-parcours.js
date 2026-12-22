// Lecture du parcours d'une course (module-objectif-specification.md, § 3.4, n° 78 à 85 ; § 10) : tableau des ravitaillements,
// tronçon mis en valeur sur la carte et le profil.
const { ouvrirDeplie, jeuObjectif, PARIS, egal } = require('../commun');
const simple = t => String(t).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();

// Tracé fictif de 20 km vers le nord, un point tous les 50 m : plat 2 km, +300 m en 3 km, −100 m en 3 km, plat 4 km, +240 m en 1,5 km (16 %), plat 2,5 km,
// −440 m en 4 km. D+ 540 m, D− 540 m.
const SOMMETS = [[0, 500], [2, 500], [5, 800], [8, 700], [12, 700], [13.5, 940], [16, 940], [20, 500]];
const altitude = k => { for (let i = 1; i < SOMMETS.length; i++) if (k <= SOMMETS[i][0] + 1e-9) { const [a, x] = SOMMETS[i - 1], [b, y] = SOMMETS[i]; return x + (y - x) * (k - a) / (b - a); } return 500; };
const TRACE = '<?xml version="1.0"?><gpx version="1.1"><trk><trkseg>' + Array.from({ length: 401 }, (_, i) => i / 20)
  .map(k => '<trkpt lat="' + (45 + k / 111.1949).toFixed(7) + '" lon="4"><ele>' + altitude(k).toFixed(1) + '</ele></trkpt>').join('') + '</trkseg></trk></gpx>';

const jeu = (db0, champs) => {
  const { db, id } = jeuObjectif(db0), moi = db.profils[0].id, c = db.courses.find(x => x.id === id(3));
  Object.assign(c, { distance: 20, dplus: 540, dmoins: 540, heure: '07:30:00', objectif: '02:32:24', strategie: null, strategie_course: null, ravitaillements_km: [5, 12], gpx: moi + '/' + c.id + '.gpx' }, champs);
  if (c.gpx) db.fichiers = { ['traces/' + c.gpx]: TRACE };
  db.persister = true; db.ecritures = [];
  return { db, page: 'course.html?id=' + c.id, c };
};
// Une ligne du tableau : ses cellules, chaque cellule avec ses étages.
const tableau = async p => (await p.evaluate(() => [...document.querySelectorAll('.lp-ravitos .lp-ligne')].map(l => [...l.children].map(s => [...s.children].map(x => x.textContent).join(' / ')).join(' | ')))).map(simple);
const note = async p => simple(await p.evaluate(() => (document.querySelector('.lp-ravitos .lp-note') || { textContent: '' }).textContent));
const lu = p => p.waitForSelector('.tr-carte .leaflet-overlay-pane path', { timeout: 8000, state: 'attached' }); // un tracé plein nord n'a pas de largeur

module.exports = {
  async ravitaillements(nav, db0) {
    const pb = [];
    // 1. Sans stratégie : l'objectif (2 h 32 min 24 s pour 25,4 km-effort, 6 min chacun) réparti selon le km-effort.
    for (const w of [1200, 390]) {
      const { db, page } = jeu(db0);
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, w, db, {}, PARIS);
      await lu(p);
      pb.push(egal(['N° 1 | 5 / +5 km | +300 m / 0 m | ≈ 8 h 18 / 00:48:00', 'N° 2 | 12 / +7 km | 0 m / −100 m | ≈ 9 h / 01:30:00', 'Arrivée | 20 / +8 km | +240 m / −440 m | 10 h 02 / 02:32:24'], await tableau(p),
        'ravitaillements (' + w + ' px) : distance, D+ et D− depuis le précédent, passage estimé ; l\'arrivée à l\'objectif, sans « ≈ »'));
      pb.push(egal('≈ : estimé d\'après ton objectif, réparti selon le km-effort.', await note(p), 'note : d\'où viennent les heures'));
      // Toucher une ligne : le tronçon en valeur ; la retoucher montre tout.
      const etat = () => p.evaluate(() => ({ choisies: [...document.querySelectorAll('.lp-ravitos .lp-ligne')].map(l => l.getAttribute('aria-pressed')),
        voiles: [...document.querySelectorAll('.tr-voile')].map(v => (v.hidden ? null : v.style.width)), traits: document.querySelectorAll('.tr-carte .leaflet-overlay-pane path').length }));
      pb.push(egal({ choisies: ['false', 'false', 'false'], voiles: [null, null], traits: 5 }, await etat(), 'au départ : aucun tronçon choisi ; carte : tracé, départ, arrivée, deux ravitaillements'));
      // À la souris : survoler suffit, quitter la ligne montre tout ; un clic garde le tronçon, et le profil est à l'écran.
      const ailleurs = () => p.mouse.move(1, 1), RIEN = { choisies: ['false', 'false', 'false'], voiles: [null, null], traits: 5 };
      await p.locator('.lp-ravitos .lp-ligne').nth(1).hover();
      pb.push(egal({ choisies: ['false', 'false', 'false'], voiles: ['25%', '40%'], traits: 6 }, await etat(), 'ligne survolée : son tronçon, sans la choisir'));
      await ailleurs();
      pb.push(egal(RIEN, await etat(), 'souris partie : tout le parcours'));
      await p.locator('.lp-ravitos .lp-ligne').nth(1).click(); await ailleurs();
      await p.waitForFunction(() => { const r = document.querySelector('.tr-profil').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
      pb.push(egal({ choisies: ['false', 'true', 'false'], voiles: ['25%', '40%'], traits: 6 }, await etat(), 'ligne touchée : km 5 à 12 sur le profil et la carte, le reste voilé'));
      await p.locator('.lp-ravitos .lp-ligne').nth(2).hover();
      const dessus = await etat(); await ailleurs();
      pb.push(egal([['60%', '0%'], ['25%', '40%']], [dessus.voiles, (await etat()).voiles], 'ligne gardée : une autre survolée la remplace le temps du survol'));
      await p.locator('.lp-ravitos .lp-ligne').nth(0).focus(); await p.keyboard.press('Enter');
      pb.push(egal({ choisies: ['true', 'false', 'false'], voiles: ['0%', '75%'], traits: 6 }, await etat(), 'clavier : une autre ligne la remplace'));
      await p.locator('.lp-ravitos .lp-ligne').nth(0).click(); await ailleurs();
      pb.push(egal(RIEN, await etat(), 'ligne retouchée : tout le parcours'));
      pb.push(egal([false, true], await p.evaluate(() => [document.documentElement.scrollWidth > innerWidth, [...document.querySelectorAll('.lp-ligne > span')].every(s => s.scrollWidth <= s.clientWidth + 1)]), 'rien ne dépasse (' + w + ' px)'));
      pb.push(egal([], erreurs, 'ravitaillements (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    }
    // 2. Les heures : la stratégie fait foi ; un ravitaillement hors de ses tronçons est estimé entre deux ; Finisher, sans stratégie : pas de colonne Passage ;
    //    sans heure de départ : le temps de course seul ; départ à 23 h : le jour quand il change ; course courue : pas de passage.
    const STRAT = 'Stratégie\n## Départ · km 0 à 5\n- Passage visé : 0:50:00\n\n## Suite · km 5 à 20\n- Passage visé : 2:40:00';
    const cas = [
      ['stratégie', { strategie: STRAT }, ['8 h 20 / 00:50:00', '≈ 9 h 04 / 01:34:00', '10 h 10 / 02:40:00'], 'Passages de ta stratégie ; ≈ : estimés entre deux selon le km-effort.'],
      ['Finisher', { objectif: 'Finisher' }, null, ''],
      ['Sub, sans heure de départ', { objectif: 'Sub 02:32:24', heure: null }, ['≈ 00:48:00', '≈ 01:30:00', '02:32:24'], '≈ : estimé d\'après ton objectif, réparti selon le km-effort.'],
      ['départ à 23 h', { heure: '23:00:00' }, ['≈ 23 h 48 / 00:48:00', '≈ lun. 0 h 30 / 01:30:00', 'lun. 1 h 32 / 02:32:24'], '≈ : estimé d\'après ton objectif, réparti selon le km-effort.'],
      ['sans tracé', { gpx: null }, null, '']
    ];
    for (const [quoi, champs, attendu, texte] of cas) {
      const { db, page } = jeu(db0, champs);
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, 390, db, {}, PARIS);
      if (champs.gpx !== null) await lu(p); else await p.waitForSelector('.lp-ravitos');
      const l = await tableau(p);
      pb.push(egal(attendu, attendu ? l.map(x => x.split(' | ')[3]) : l.some(x => x.split(' | ').length > (champs.gpx === null ? 2 : 3)) || null, quoi + ' : colonne Passage'), egal(texte, await note(p), quoi + ' : note'), egal([], erreurs, quoi + ', erreurs JavaScript'));
      if (champs.gpx === null) pb.push(egal([['N° 1 | 5 / +5 km', 'N° 2 | 12 / +7 km', 'Arrivée | 20 / +8 km'], 0], [l, await p.locator('.lp-ligne[role="button"]').count()], 'sans tracé : les distances seules, lignes qui ne se touchent pas'));
      await ctx.close();
    }
    // 3. Tracé sans ravitaillement : l'action pour les saisir ouvre la fiche sur le champ.
    {
      const { db, page } = jeu(db0, { ravitaillements_km: null });
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, 1200, db, {}, PARIS);
      await lu(p);
      pb.push(egal('Pas de ravitaillement saisi. Ajouter les ravitaillements', simple(await p.textContent('.lp-vide')), 'sans ravitaillement : une phrase et l\'action'));
      pb.push(egal([[null, null], [true, true]], await p.evaluate(() => ['courue', 'a_venir'].map(etat => window.mrtLectureParcours.lignes({ etat, type: 'route', distance: 10, objectif: '01:00:00', ravitaillements_km: [5] }, null).map(x => x.passage && x.passage.s > 0))), 'course courue : pas de passage ; route sans tracé : réparti selon la distance'));
      await p.click('[data-lp="saisir"]'); await p.waitForSelector('.fc-fiche');
      pb.push(egal(true, await p.evaluate(() => { const c = document.getElementById('fc-ravitaillements_km'); return !!c && c.getBoundingClientRect().height > 0; }), '« Ajouter les ravitaillements » : la fiche s\'ouvre, le champ visible'));
      pb.push(egal([], erreurs, 'sans ravitaillement, erreurs JavaScript'));
      await ctx.close();
    }
    return pb;
  },
  // Lieu et services (n° 85, F58) : affichage, saisie dans la fiche, base sans la colonne (évolution 070).
  async lieuxRavitaillements(nav, db0) {
    const pb = [];
    const DETAILS = [{ km: 5, nom: 'Bois <b>Clair</b>', eau: true, solide: true }, { km: 12, nom: null, eau: true, solide: false }];
    const lieux = async p => (await tableau(p)).map(x => x.split(' | ')[0]);
    const fiche = async p => { await p.click('[data-ob="modifier"]'); await p.waitForSelector('.fc-fiche'); };
    const rang = p => p.evaluate(() => (document.querySelector('.fc-ravitos').hidden ? null : [...document.querySelectorAll('.fc-ravito')].map(l => [l.querySelector('.fc-ravito-km').textContent, l.querySelector('[data-rv="nom"]').value, l.querySelector('[data-rv="eau"]').checked, l.querySelector('[data-rv="solide"]').checked])));
    const large = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.fc-ravito > *')].some(x => x.getBoundingClientRect().right > document.querySelector('.fc-ravitos').getBoundingClientRect().right + 1));
    // 1. Page puis fiche, sur ordinateur et téléphone.
    for (const w of [1200, 390]) {
      const { db, page, c } = jeu(db0, { ravitaillements_details: DETAILS });
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, w, db, {}, PARIS);
      await lu(p);
      pb.push(egal(['Bois <b>Clair</b> / Eau · Solide', 'N° 2 / Eau', 'Arrivée'], await lieux(p), 'page (' + w + ' px) : le lieu saisi, sinon le numéro ; les services dessous'));
      if (w === 1200) {
        await p.locator('.tr-carte .leaflet-overlay-pane path').nth(3).hover({ force: true });
        pb.push(egal('Bois <b>Clair</b> · km 5', simple(await p.textContent('.leaflet-tooltip')), 'carte : le lieu au survol du repère'));
      }
      pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'page (' + w + ' px) : rien ne dépasse'));
      await fiche(p);
      await p.evaluate(() => { const g = document.getElementById('fc-ravitaillements_km').closest('.fc-grille'); if (g.hidden) g.previousElementSibling.click(); });
      pb.push(egal([['km 5', 'Bois <b>Clair</b>', true, true], ['km 12', '', true, false]], await rang(p), 'fiche (' + w + ' px) : une ligne par km, remplie'), egal(false, await large(p), 'fiche (' + w + ' px) : rien ne dépasse'));
      // Un km corrigé garde son lieu et ses services ; un km ajouté : une ligne vide ; une saisie illisible laisse les lignes.
      await p.fill('#fc-ravitaillements_km', '5, 13');
      pb.push(egal([['km 5', 'Bois <b>Clair</b>', true, true], ['km 13', '', true, false]], await rang(p), 'km corrigé : ses services suivent'));
      await p.click('#fc-ravitaillements_km'); await p.keyboard.press('End');
      for (const t of ['Backspace', 'Backspace', '1', '4']) await p.keyboard.press(t);
      pb.push(egal([['km 5', 'Bois <b>Clair</b>', true, true], ['km 14', '', true, false]], await rang(p), 'km effacé puis retapé au clavier : ses services suivent'));
      await p.fill('#fc-ravitaillements_km', '5, 13'); await p.fill('#fc-ravitaillements_km', '5, 13, 17,5'); await p.fill('#fc-ravitaillements_km', '5, 13, 17,5, x');
      pb.push(egal(3, (await rang(p)).length, 'km ajouté : une ligne de plus ; saisie illisible : les lignes restent'));
      await p.fill('#fc-ravitaillements_km', '5, 13, 17,5');
      await p.fill('[data-rv-km="17.5"] [data-rv="nom"]', '  Col du Vent '); await p.locator('[data-rv-km="13"] .mrt-pastille').nth(0).click(); await p.locator('[data-rv-km="5"] .mrt-pastille').nth(1).click();
      await p.click('.fc-plein'); await p.waitForSelector('.fc-fiche', { state: 'detached' });
      const range = db.courses.find(x => x.id === c.id);
      pb.push(egal([[5, 13, 17.5], [{ km: 5, nom: 'Bois <b>Clair</b>', eau: true, solide: false }, { km: 17.5, nom: 'Col du Vent', eau: false, solide: false }]], [range.ravitaillements_km, range.ravitaillements_details], 'rangé : seulement les ravitaillements renseignés, espaces ôtées'));
      await p.waitForFunction(() => document.querySelectorAll('.lp-ravitos .lp-ligne').length === 4);
      pb.push(egal(['Bois <b>Clair</b> / Eau', 'N° 2', 'Col du Vent', 'Arrivée'], await lieux(p), 'page relue après « Enregistrer »'), egal([], erreurs, 'lieux (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    }
    // 2. Km vidés : les lignes disparaissent, les lieux aussi.
    {
      const { db, page, c } = jeu(db0, { ravitaillements_details: DETAILS });
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, 1200, db, {}, PARIS);
      await lu(p); await fiche(p); await p.fill('#fc-ravitaillements_km', '');
      pb.push(egal(null, await rang(p), 'km vidés : plus de lignes'));
      await p.click('.fc-plein'); await p.waitForSelector('.fc-fiche', { state: 'detached' });
      const range = db.courses.find(x => x.id === c.id);
      pb.push(egal([null, null], [range.ravitaillements_km, range.ravitaillements_details], 'km vidés : rangé vide'), egal([], erreurs, 'km vidés, erreurs JavaScript'));
      await ctx.close();
    }
    // 3. Évolution 070 pas passée : course existante, les km seuls, comme avant ; nouvelle course, rangée sans les lieux, avec un message.
    {
      const { db, page, c } = jeu(db0); db.colonnesAbsentes = ['ravitaillements_details'];
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, 1200, db, {}, PARIS);
      await lu(p); await fiche(p);
      pb.push(egal(null, await rang(p), 'sans la colonne : pas de lignes Lieu'));
      await p.fill('#fc-ravitaillements_km', '6, 12'); await p.click('.fc-plein'); await p.waitForSelector('.fc-fiche', { state: 'detached' });
      pb.push(egal([6, 12], db.courses.find(x => x.id === c.id).ravitaillements_km, 'sans la colonne : la course se range'));
      await p.goto(p.url().replace(/course\.html.*/, 'objectif.html')); await p.click('[data-cs="ajouter"]'); await p.waitForSelector('.fc-fiche');
      await p.fill('#fc-course', 'Trail des Lacs'); await p.fill('#fc-date', '2027-06-12'); await p.dispatchEvent('#fc-date', 'change');
      await p.selectOption('#fc-type', 'trail'); await p.selectOption('#fc-format', { index: 1 }); await p.fill('#fc-distance', '30');
      await p.evaluate(() => { const g = document.getElementById('fc-ravitaillements_km').closest('.fc-grille'); if (g.hidden) g.previousElementSibling.click(); });
      await p.fill('#fc-ravitaillements_km', '10'); await p.fill('[data-rv-km="10"] [data-rv="nom"]', 'Le Lac'); await p.click('.fc-plein');
      await p.waitForFunction(() => /pas les lieux des ravitaillements/.test(document.body.innerText));
      const neuve = db.courses.find(x => x.course === 'Trail des Lacs');
      pb.push(egal([[10], false], [neuve && neuve.ravitaillements_km, !!neuve && 'ravitaillements_details' in neuve], 'nouvelle course sans la colonne : rangée, sans les lieux, et c\'est dit'));
      pb.push(egal([], erreurs.filter(e => !/400/.test(e)), 'sans la colonne, erreurs JavaScript'));
      await ctx.close();
    }
    return pb;
  },
  // Carte et profil dans la fiche (n° 86) : tracé rangé, ravitaillements au fil de la saisie, tracé choisi puis supprimé.
  async carteFiche(nav, db0) {
    const pb = [];
    for (const w of [1200, 390]) {
      const { db, page, c } = jeu(db0);
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, w, db, {}, PARIS);
      await lu(p); await p.click('[data-ob="modifier"]'); await p.waitForSelector('.fc-fiche');
      await p.locator('.fc-trace').scrollIntoViewIfNeeded();
      await p.waitForSelector('.fc-trace .leaflet-overlay-pane path', { timeout: 8000, state: 'attached' });
      const etat = () => p.evaluate(() => [document.querySelectorAll('.fc-trace .leaflet-overlay-pane path').length, [...document.querySelectorAll('.fc-trace .tr-ravito i')].map(x => x.textContent), document.querySelectorAll('.fc-trace .tr-telecharger').length]);
      pb.push(egal([5, ['5', '12'], 0], await etat(), 'fiche (' + w + ' px) : carte, profil et ravitaillements du tracé rangé, sans « GPX »'));
      await p.fill('#fc-ravitaillements_km', '5, 12, 16,5');
      pb.push(egal([6, ['5', '12', '16,5'], 0], await etat(), 'km ajouté : placé aussitôt sur la carte et le profil'));
      await p.fill('#fc-ravitaillements_km', '5, 12, x');
      pb.push(egal([6, ['5', '12', '16,5'], 0], await etat(), 'saisie illisible : les repères restent'));
      pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'fiche (' + w + ' px) : rien ne dépasse'));
      await p.fill('#fc-ravitaillements_km', '');
      await p.click('[data-fc="gpx-supprimer"]');
      pb.push(egal([true, 0], await p.evaluate(() => [document.querySelector('.fc-trace').hidden, document.querySelectorAll('.fc-trace *').length]), '« Supprimer le tracé » : la carte part'));
      await p.setInputFiles('.fc-gpx-fichier', { name: 'essai.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(TRACE) });
      await p.waitForSelector('.fc-trace .leaflet-overlay-pane path', { timeout: 8000, state: 'attached' });
      pb.push(egal([[3, [], 0], 0], [await etat(), db.ecritures.length], 'tracé choisi : montré avant « Enregistrer », rien de rangé'));
      pb.push(egal([], erreurs, 'carte de la fiche (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    }
    // Sans tracé : pas de carte.
    const { db, page } = jeu(db0, { gpx: null });
    const { p, ctx } = await ouvrirDeplie(nav, page, 1200, db, {}, PARIS);
    await p.click('[data-ob="modifier"]'); await p.waitForSelector('.fc-fiche');
    pb.push(egal(true, await p.evaluate(() => document.querySelector('.fc-trace').hidden), 'sans tracé : pas de carte'));
    await ctx.close();
    return pb;
  },
  // Profil coloré selon la pente (n° 84).
  async profilPente(nav, db0) {
    const pb = [];
    for (const w of [1200, 390]) {
      const { db, page } = jeu(db0);
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, w, db, {}, PARIS);
      await lu(p);
      pb.push(egal([['is-1', 'is-2', 'is-1'], 'Pente moins de 8 % 8 à 15 % plus de 15 %', false], await p.evaluate(() => [[...document.querySelectorAll('.tr-profil .tr-raide')].map(x => x.getAttribute('class').replace('tr-raide ', '')),
        [...document.querySelectorAll('.tr-legende > span')].map(x => x.textContent.replace(/\s+/g, ' ').trim()).join(' '), document.documentElement.scrollWidth > innerWidth]), 'pente (' + w + ' px) : 10 % puis 16 % en montée, 11 % en descente ; légende ; rien ne dépasse'));
      if (w === 1200) pb.push(egal([[[2, 5, 1], [12.2, 13.5, 2], [16, 20, 1]], [], [], [5, 15, true]], await p.evaluate(() => {
        const lire = s => { const pts = []; for (let i = 0; i <= 400; i++) { const k = i / 20; let a = s[0][1]; for (let j = 1; j < s.length; j++) if (k >= s[j - 1][0] && k <= s[j][0]) a = s[j - 1][1] + (s[j][1] - s[j - 1][1]) * (k - s[j - 1][0]) / (s[j][0] - s[j - 1][0]); pts.push([45, 4, a, k, false]); } return { points: pts, segments: [], km: 20 }; };
        const zones = s => window.mrtTrace.pentes(lire(s)).map(z => [Math.round(z.de * 5) / 5, Math.round(z.a * 2) / 2, z.cran]);
        return [zones([[0, 500], [2, 500], [5, 800], [8, 700], [12, 700], [13.5, 940], [16, 940], [20, 500]]), zones([[0, 100], [10, 400], [20, 100]]), zones([[0, 100], [5, 100], [5.1, 112], [20, 112]]),
          (z => [z[0][0], z[z.length - 1][1], z.length <= 3])(zones([[0, 100], [5, 100]].concat(Array.from({ length: 40 }, (_, i) => [5 + (i + 1) / 4, 100 + (i % 2 ? 0 : 45)]), [[20, 100]])))];
      }), 'zones : leurs km ; 3 % partout : aucune ; une bosse de 100 m : aucune ; 10 km en dents de scie (18 %, 250 m) : trois zones au plus, de bout en bout'));
      pb.push(egal([], erreurs, 'pente (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    }
    return pb;
  },
  // Points clés (n° 83).
  async pointsCles(nav, db0) {
    const pb = [];
    const points = async p => (await p.evaluate(() => [...document.querySelectorAll('.lp-points .lp-ligne')].map(l => [...l.children].map(s => [...s.children].map(x => x.textContent).join(' / ')).join(' | ')))).map(simple);
    const MAJ = 'Montée majeure / km 2,1 à 4,9 | +300 m / 10 % sur 2,8 km', RAIDE = 'Passage le plus raide / km 12 à 12,5 | 16 % / sur 500 m', DER = 'Dernière montée / km 12 à 13,5 | +240 m / 16 % sur 1,5 km';
    const cas = [
      ['tout', 1200, {}, [MAJ, RAIDE, 'Plus longue portion sans ravitaillement / km 12 à 20 | 8 km / ≈ 01:02:24', DER]],
      ['téléphone, Finisher', 390, { objectif: 'Finisher' }, [MAJ, RAIDE, 'Plus longue portion sans ravitaillement / km 12 à 20 | 8 km', DER]],
      ['sans ravitaillement', 390, { ravitaillements_km: null }, [MAJ, RAIDE, DER]]
    ];
    for (const [quoi, w, champs, attendu] of cas) {
      const { db, page } = jeu(db0, champs);
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, w, db, {}, PARIS);
      await lu(p);
      pb.push(egal(attendu, await points(p), 'points clés, ' + quoi), egal(0, await p.locator('text=Touche une ligne').count(), quoi + ' : pas de mode d\'emploi'));
      await p.locator('.lp-points .lp-ligne').nth(1).click();
      pb.push(egal([['60%', '37.5%'], 1], await p.evaluate(() => [[...document.querySelectorAll('.tr-voile')].map(v => v.style.width), document.querySelectorAll('.lp-ligne[aria-pressed="true"]').length]), quoi + ' : toucher un point clé montre son tronçon'));
      pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.lp-ligne > span')].some(s => s.scrollWidth > s.clientWidth + 1)), quoi + ' : rien ne dépasse'), egal([], erreurs, quoi + ', erreurs JavaScript'));
      if (w === 1200) {
        // Une seule montée : elle est majeure, sans « la dernière » ; la majeure en dernier : une seule ligne ; parcours plat : pas de points clés.
        pb.push(egal([['Montée majeure', 'Passage le plus raide'], ['Montée majeure, la dernière', 'Passage le plus raide'], []], await p.evaluate(() => {
          const trace = s => { const pts = []; for (let i = 0; i <= 400; i++) { const k = i / 40; let a = s[0][1]; for (let j = 1; j < s.length; j++) if (k >= s[j - 1][0] && k <= s[j][0]) a = s[j - 1][1] + (s[j][1] - s[j - 1][1]) * (k - s[j - 1][0]) / (s[j][0] - s[j - 1][0]); pts.push([45, 4, a, k, false]); } return { points: pts, segments: [], km: 10 }; };
          const noms = s => window.mrtLectureParcours.pointsCles({ etat: 'a_venir', distance: 10 }, trace(s)).map(x => x.nom);
          return [noms([[0, 100], [2, 400], [10, 100]]), noms([[0, 100], [1, 220], [2, 100], [4, 500], [10, 100]]), noms([[0, 100], [5, 130], [10, 100]])];
        }), 'points clés : une seule montée, la majeure en dernier, parcours plat'));
      }
      await ctx.close();
    }
    return pb;
  }
};
