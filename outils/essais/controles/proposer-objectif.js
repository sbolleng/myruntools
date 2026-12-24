// Contrôles du banc d'essai (voir ../essais.js) : Proposer un objectif (module-objectif-specification.md, § 3.12 et § 10).
const { ouvrirParcours, path, CAPTURES, GPX, GPX_DEUX, PARIS, jeuObjectif, repondre, sansInsecable, egal, DOSSIER, toutModifier } = require('../commun');

module.exports = {
  async 'proposer-objectif'(nav, db0) {
    const pb = [];
    const base = jeuObjectif(db0), id = base.id, U = base.db.profils[0].id;
    // Un 10 km en 50:00 dans une séance importée, sans course au Palmarès : exposant 1,06.
    const jeu = (o = {}) => {
      const db = JSON.parse(JSON.stringify(base.db));
      db.persister = true; db.ecritures = []; db.fichiers = {};
      db.courses = db.courses.filter(c => c.etat !== 'courue').concat(o.courues || []);
      const jour = o.jour || '2026-10-15';
      db.seances = o.vide ? [] : [{ id: 's-1', utilisateur: U, date: jour, type: 'run', faite: true, origine: 'import', libelle: 'Endurance du soir', distance_reelle_km: 12, duree_reelle_s: 3660 }];
      db.activites = o.vide ? [] : [{ id: 'a-1', utilisateur: U, date: jour, pratique: 'course', seance: 's-1', meilleurs: { 10000: 3000 } }];
      db.profil_entrainement = o.profil ? [Object.assign({ utilisateur: U }, o.profil)] : [];
      return db;
    };
    const net = x => JSON.parse(sansInsecable(x)); // espaces insécables ramenées à des espaces
    const B = '[data-fc="objectif-proposer"]', F = '.lg-feuille';
    const editer = async (n, db, largeur = 1200, opts = PARIS) => {
      const o = await ouvrirParcours(nav, 'course.html?id=' + id(n), largeur, db, {}, opts);
      await toutModifier(o.p); await o.p.waitForSelector('.fc-fiche');
      await o.p.evaluate(() => { const b = document.querySelector('[data-fc="objectif-proposer"]').closest('.fc-plus'); if (b) b.hidden = false; document.querySelectorAll('.fc-bloc-titre[aria-expanded="false"]').forEach(x => x.click()); });
      return o;
    };
    const proposer = async p => { await p.click(B); await p.waitForSelector(F + ' .po-temps'); };
    const lu = async p => net(await p.evaluate(() => ['.po-temps', '.po-allure', '.po-corps > .po-texte'].map(s => document.querySelector('.lg-feuille ' + s).textContent)));
    const niveaux = async p => { const r = []; for (const n of ['assure', 'realiste', 'ambitieux']) { await p.click('[data-niveau="' + n + '"]'); r.push((await lu(p)).slice(0, 2).join(' | ')); } return r; };
    const objectif = p => p.evaluate(() => [document.getElementById('fc-objectif_type').value, document.getElementById('fc-objectif').value, document.getElementById('fc-objectif').hidden]);

    // Trail des Gorges, sans tracé : trois niveaux, explication, tracé manquant ; « Ajouter » remplit la fiche sans rien ranger.
    let db = jeu(), { p, ctx, erreurs } = await editer(3, db);
    pb.push(egal(['Proposer un objectif', false], [await p.textContent(B), await p.isDisabled(B)], 'bouton à droite de l\'Objectif, actif dès que la distance est connue'));
    await proposer(p);
    pb.push(egal(['Proposer un objectif', ['Assuré', 'Réaliste', 'Ambitieux'], ['false', 'true', 'false'], 'Ajouter à l\'objectif'],
      await p.evaluate(() => [document.querySelector('.lg-feuille-t').textContent, [...document.querySelectorAll('[data-niveau]')].map(b => b.textContent),
        [...document.querySelectorAll('[data-niveau]')].map(b => b.getAttribute('aria-pressed')), document.querySelector('.lg-feuille .mc-pied').textContent]), 'fenêtre : titre, trois niveaux, Réaliste choisi d\'office, un seul bouton'),
      egal(['06:10:00', '8:13 /km · 5:36 /km-effort', 'D\'après ton 10 km du 15 oct. 2026 (00:50:00), prolongé sur 45 km et 2 100 m D+, soit 66 km-effort. Réaliste reprend ce temps tel quel.'], await lu(p), 'trail : temps, allures, explication'),
      egal(['Sans tracé, ce temps s\'appuie sur la distance et le D+ saisis : un tracé donnerait ceux du parcours.', 'Importer un tracé', 'mrt-btn'],
        net(await p.evaluate(() => [document.querySelector('.po-trace p').textContent, document.querySelector('.po-trace button').textContent, document.querySelector('.po-trace button').className])), 'trail sans tracé : dit ce qu\'un tracé apporterait, avec un bouton secondaire'),
      egal(['06:45:00 | 9:00 /km · 6:08 /km-effort', '06:10:00 | 8:13 /km · 5:36 /km-effort', '05:50:00 | 7:47 /km · 5:18 /km-effort'], await niveaux(p), 'trail : les trois niveaux'),
      egal('Ambitieux retire 5 % à ce temps.', (await lu(p))[2].split('. ').pop(), 'Ambitieux : ce que fait le niveau'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'proposer-objectif.png') });
    // Croix, Échap, retour : la fenêtre seule se ferme, la fiche et son objectif restent.
    const avant = await objectif(p);
    await p.click(F + ' [data-feuille-fermer]'); await p.waitForSelector(F, { state: 'detached' });
    await p.waitForTimeout(150);
    await proposer(p); await p.keyboard.press('Escape'); await p.waitForSelector(F, { state: 'detached' });
    await p.waitForTimeout(150);
    await proposer(p); await p.goBack(); await p.waitForSelector(F, { state: 'detached' });
    await p.waitForTimeout(150);
    pb.push(egal([avant, 1, 1], [await objectif(p), await p.locator('.fc-fiche').count(), await p.locator('.mc-panneau').count()], 'croix, Échap et retour : la fiche reste, rien d\'ajouté'));
    await proposer(p); await p.click('[data-niveau="assure"]'); await p.click('[data-po="ajouter"]'); await p.waitForSelector(F, { state: 'detached' });
    pb.push(egal([['sub', '06:45:00', false], 'Sous 6 h 45 dans tous les cas.', 0], [await objectif(p), await p.inputValue('#fc-objectif_precisions'), db.ecritures.length], '« Ajouter » : « Moins de… » et le temps dans la fiche, précisions gardées, rien de rangé'));
    await p.waitForTimeout(150);
    await p.click('.fc-plein'); await p.waitForSelector('.fc-fiche', { state: 'detached' });
    pb.push(egal('Sub 06:45:00', db.courses.find(c => c.id === id(3)).objectif, '« Enregistrer » de la fiche range l\'objectif'), egal([], erreurs, 'trail, erreurs JavaScript'));
    await ctx.close();

    // Tracé choisi dans la fenêtre : distance et D+ remplis, calcul refait sur place ; puis fichier à deux tracés, et fichier illisible.
    db = jeu(); ({ p, ctx, erreurs } = await editer(3, db));
    await proposer(p);
    let [choix] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-po="importer"]')]);
    await choix.setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('rien') });
    await p.waitForFunction(() => document.querySelector('.po-erreur').textContent);
    [choix] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-po="importer"]')]);
    await choix.setFiles({ name: 'gorges.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX) });
    await p.waitForSelector('.po-trace', { state: 'detached' });
    const attendu = await p.evaluate(() => { const T = window.mrtTempsEstimes, s = T.tempsSur(3000, 5.4 + 1.2, 1.06); return window.mrtFormat.duree(Math.round(s / 300) * 300); });
    pb.push(egal([attendu, 'prolongé sur 5,4 km et 120 m D+, soit 7 km-effort'], [(await lu(p))[0], (await lu(p))[2].match(/prolongé[^.]*effort/)[0]], 'tracé importé dans la fenêtre : calcul refait sur ses chiffres'),
      egal(['5,4', '120', '120'], await p.evaluate(() => ['distance', 'dplus', 'dmoins'].map(k => document.querySelector('[data-k="' + k + '"]').value)), 'tracé importé : la fiche est remplie'));
    await ctx.close();
    db = jeu(); ({ p, ctx, erreurs } = await editer(3, db));
    await proposer(p);
    [choix] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-po="importer"]')]);
    await choix.setFiles({ name: 'deux.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX_DEUX) });
    await p.waitForSelector('.tr-choix [data-piste="0"]');
    pb.push(egal(0, await p.locator(F).count(), 'deux tracés : la fenêtre laisse choisir dans Parcours'));
    await p.click('.tr-choix [data-piste="0"]'); await p.waitForSelector(F + ' .po-temps');
    pb.push(egal([0, 1], [await p.locator('.po-trace').count(), await p.locator('.fc-fiche').count()], 'deux tracés : la fenêtre revient une fois le tracé choisi'), egal([], erreurs, 'tracé, erreurs JavaScript'));
    await ctx.close();

    // Route : à la minute, sans D+ ni mention du tracé. Sans distance : grisé. Course courue : pas de bouton.
    db = jeu(); Object.assign(db.courses.find(c => c.id === id(2)), { format: 'route_semi', distance: 21.1 });
    ({ p, ctx, erreurs } = await editer(2, db));
    await proposer(p);
    pb.push(egal(['01:56:00 | 5:30 /km', '01:50:00 | 5:13 /km', '01:47:00 | 5:04 /km'], await niveaux(p), 'route : les trois niveaux, allure au km'),
      egal(0, await p.locator('.po-trace').count(), 'route : rien sur le tracé'));
    await p.keyboard.press('Escape'); await p.waitForSelector(F, { state: 'detached' });
    await p.fill('#fc-distance', '');
    pb.push(egal(true, await p.isDisabled(B), 'sans distance : bouton grisé'));
    await p.fill('#fc-distance', '10');
    pb.push(egal(false, await p.isDisabled(B), 'distance saisie : bouton actif'));
    await proposer(p);
    pb.push(egal('D\'après ton 10 km du 15 oct. 2026 (00:50:00). Réaliste reprend ce temps tel quel.', (await lu(p))[2], 'même distance que l\'effort de référence : rien à prolonger'), egal([], erreurs, 'route, erreurs JavaScript'));
    await ctx.close();

    // Calcul seul : trail comparable (+10 %), bornes, D+ non renseigné, VMA, rien.
    ({ p, ctx } = await ouvrirParcours(nav, 'objectif.html', 1200, jeu(), {}, PARIS));
    const calc = e => p.evaluate(x => { const r = window.mrtProposerObjectif.calculer(Object.assign(x, { aujourdhui: new Date(2026, 9, 20, 10) }));
      return r && [...['assure', 'realiste', 'ambitieux'].map(k => window.mrtFormat.duree(r.temps[k])), r.comparables, Math.round(r.coef * 100) / 100, window.mrtProposerObjectif.explication(r, 'realiste')]; }, e).then(r => r && net(r));
    const gorges = { id: 'g', type: 'trail', format: 'trail_long', distance: 45, dplus: 2100 };
    const s = [{ id: 's-1', date: '2026-06-10', type: 'run', faite: true, distance_reelle_km: 12, duree_reelle_s: 3660 }], a = [{ id: 'a-1', pratique: 'course', seance: 's-1', meilleurs: { 10000: 3000 } }];
    const theorique = 3000 * Math.pow(6, 1.06);  // 40 km et 2 000 m : 60 km-effort
    const comparable = (k, x) => Object.assign({ id: 'c', etat: 'courue', type: 'trail', format: 'trail_court', date: '2026-06-14', distance: 40, dplus: 2000, temps: Math.round(theorique * k) }, x);
    pb.push(egal(['07:25:00', '06:45:00', '06:25:00', 1, 1.1, 'D\'après ton 10 km du 10 juin 2026 (00:50:00), prolongé sur 45 km et 2 100 m D+, soit 66 km-effort, et corrigé d\'après ton trail comparable. Réaliste reprend ce temps tel quel.'],
      await calc({ course: gorges, courses: [comparable(1.1)], seances: s, activites: a, entrainement: {} }), 'trail comparable couru 10 % plus lentement : temps corrigé d\'autant'),
      egal([1.5, 0.9], [(await calc({ course: gorges, courses: [comparable(3)], seances: s, activites: a, entrainement: {} }))[4], (await calc({ course: gorges, courses: [comparable(0.5)], seances: s, activites: a, entrainement: {} }))[4]], 'correction bornée entre 0,9 et 1,5'),
      egal([0, 0, 0], [(await calc({ course: gorges, courses: [comparable(1.1, { dplus: null })], seances: s, activites: a, entrainement: {} }))[3], (await calc({ course: gorges, courses: [comparable(1.1, { dnf: true })], seances: s, activites: a, entrainement: {} }))[3],
        (await calc({ course: gorges, courses: [comparable(1.1, { date: '2025-06-14' })], seances: s, activites: a, entrainement: {} }))[3]], 'comparable sans D+, abandonné ou sans effort à sa date : ignoré'),
      egal(['04:30:00', '04:05:00', '03:55:00', 0, 1, 'D\'après ton 10 km du 10 juin 2026 (00:50:00), prolongé sur 45 km (D+ non renseigné). Réaliste reprend ce temps tel quel.'],
        await calc({ course: Object.assign({}, gorges, { dplus: null }), courses: [], seances: s, activites: a, entrainement: {} }), 'trail sans D+ : compté 0 et signalé'),
      egal(['01:44:00', '01:39:00', '01:36:00', 0, 1, 'D\'après ta VMA de Mon profil (15,0 km/h), prolongée sur 21,1 km. Réaliste reprend ce temps tel quel.'],
        await calc({ course: { id: 'g', type: 'route', format: 'route_semi', distance: 21.1, dplus: 60 }, courses: [], seances: [], activites: [], entrainement: { vma: 15 } }), 'VMA seule'),
      egal(null, await calc({ course: gorges, courses: [], seances: [], activites: [], entrainement: {} }), 'ni effort ni repère : pas de temps'));
    await ctx.close();

    // Ni effort ni repère : l'invitation à compléter Mon profil ; panne ; téléphone.
    ({ p, ctx, erreurs } = await editer(3, jeu({ vide: true })));
    await p.click(B); await p.waitForSelector(F + ' a');
    pb.push(egal(['Renseigne ta VMA dans Mon profil.', 'profil.html#niveau', false], [await p.textContent('.po-texte'), await p.getAttribute(F + ' .po-aide a', 'href'), await p.isVisible('[data-po="ajouter"]')], 'ni effort ni repère : Mon profil, sans bouton'));
    await p.keyboard.press('Escape'); await p.waitForSelector(F, { state: 'detached' });
    await p.fill('#fc-dplus', '2200');
    await p.waitForTimeout(150);
    await p.click(B); await p.waitForSelector(F + ' a'); await p.click(F + ' .po-aide a');
    await repondre(p, false);
    pb.push(egal([1, '2200'], [await p.locator('.fc-fiche').count(), await p.inputValue('#fc-dplus')], 'Mon profil après une saisie : on demande d\'abord'), egal([], erreurs, 'sans repère, erreurs JavaScript'));
    await ctx.close();
    ({ p, ctx } = await editer(3, jeu()));
    await ctx.route('**/rest/v1/profil_entrainement*', async r => { await new Promise(f => setTimeout(f, 400)); return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"panne"}' }); });
    await p.click(B);
    pb.push(egal(['Calcul en cours…', 3, false], await p.evaluate(() => [document.querySelector('.po-corps').textContent, document.querySelectorAll('.po-corps .mrt-patience .mrt-trait').length, !document.querySelector('.lg-feuille .mc-pied').hidden]), 'attente : les trois traits, sans bouton'));
    await p.waitForFunction(() => /impossible/.test((document.querySelector('.lg-feuille .po-texte') || {}).textContent));
    pb.push(egal(['Calcul impossible pour l\'instant. Réessaie dans un moment.', false], [await p.textContent('.po-texte'), await p.isVisible('[data-po="ajouter"]')], 'panne : message, sans bouton'));
    await ctx.close();
    ({ p, ctx } = await editer(3, jeu(), 390, { ...PARIS, mobile: true }));
    const place = await p.evaluate(sel => { const r = e => e.getBoundingClientRect(), b = r(document.querySelector(sel)), d = r(document.getElementById('fc-objectif')), t = r(document.getElementById('fc-objectif_type'));
      return [d.top >= t.bottom, b.top >= d.bottom, document.documentElement.scrollWidth <= innerWidth]; }, B);
    await p.locator(B).scrollIntoViewIfNeeded(); await proposer(p);
    await p.evaluate(() => Promise.all(document.getAnimations().map(x => x.finished.catch(() => 0)))); // la feuille a fini de glisser
    pb.push(egal([true, true, true], place, 'téléphone : liste, durée, puis bouton, rien ne dépasse'),
      egal(true, await p.evaluate(() => { const r = document.querySelector('.lg-feuille').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1; }), 'téléphone : fenêtre entière à l\'écran'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'proposer-objectif-tel.png') });
    await ctx.close();

    // Course courue (Palmarès) : pas de proposition.
    ({ p, ctx } = await ouvrirParcours(nav, 'palmares.html', 1200, JSON.parse(JSON.stringify(db0)), {}, PARIS));
    await p.click('[data-act="add"]'); await p.waitForSelector('.fc-fiche');
    pb.push(egal(0, await p.locator(B).count(), 'course courue : pas de bouton'));
    await ctx.close();
    return pb;
  }
};
