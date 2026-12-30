// Lecture du parcours d'une course (module-objectif-specification.md, § 3.4, n° 78 à 85 ; § 10) : tableau des ravitaillements,
// tronçon mis en valeur sur la carte et le profil.
const { ouvrirParcours, PARIS, egal, pause, TRACE, jeuParcours: jeu, toutModifier } = require('../commun');
const simple = t => String(t).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();

// Une ligne du tableau : ses cellules, chaque cellule avec ses étages.
const tableau = async p => (await p.evaluate(() => [...document.querySelectorAll('.lp-ravitos .lp-ligne')].map(l => [...l.children].map(s => [...s.children].map(x => x.textContent).join(' / ')).join(' | ')))).map(simple);
const note = async p => simple(await p.evaluate(() => (document.querySelector('.lp-ravitos .lp-note') || { textContent: '' }).textContent));
const DETAILS = [{ km: 5, nom: 'Bois <b>Clair</b>', eau: true, solide: true }, { km: 12, nom: null, eau: true, solide: false }];
// Saisie des ravitaillements (saisie-parcours.js), dans la fiche ou sur la page : ses lignes, le km de la i-ième, rien qui dépasse.
const rang = p => p.evaluate(() => [...document.querySelectorAll('.sp-ligne')].map(l => ['km', 'nom', 'eau', 'solide'].map(k => { const x = l.querySelector('[data-rv="' + k + '"]'); return x.type === 'checkbox' ? x.checked : x.value; })));
const km = (p, i) => p.locator('.sp-ligne [data-rv="km"]').nth(i);
const deborde = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.sp-ligne > *')].some(x => x.getBoundingClientRect().right > x.parentNode.getBoundingClientRect().right + 1));
const lu = p => p.waitForSelector('.tr-carte .leaflet-overlay-pane path', { timeout: 8000, state: 'attached' }); // un tracé plein nord n'a pas de largeur

module.exports = {
  async ravitaillements(nav, db0) {
    const pb = [];
    // 1. Sans stratégie : l'objectif (2 h 32 min 24 s pour 25,4 km-effort, 6 min chacun) réparti selon le km-effort.
    for (const w of [1200, 390]) {
      const { db, page } = jeu(db0);
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, w, db, {}, PARIS);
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
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, 390, db, {}, PARIS);
      if (champs.gpx !== null) await lu(p); else await p.waitForSelector('.lp-ravitos');
      const l = await tableau(p);
      pb.push(egal(attendu, attendu ? l.map(x => x.split(' | ')[3]) : l.some(x => x.split(' | ').length > (champs.gpx === null ? 2 : 3)) || null, quoi + ' : colonne Passage'), egal(texte, await note(p), quoi + ' : note'), egal([], erreurs, quoi + ', erreurs JavaScript'));
      if (champs.gpx === null) pb.push(egal([['N° 1 | 5 / +5 km', 'N° 2 | 12 / +7 km', 'Arrivée | 20 / +8 km'], 0], [l, await p.locator('.lp-ligne[role="button"]').count()], 'sans tracé : les distances seules, lignes qui ne se touchent pas'));
      await ctx.close();
    }
    // 3. Tracé sans ravitaillement : l'action pour les saisir.
    {
      const { db, page } = jeu(db0, { ravitaillements_km: null });
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, 1200, db, {}, PARIS);
      await lu(p);
      pb.push(egal('Ravitaillements | Ravitaillement / Ajouter un ravitaillement', (await p.evaluate(() => [...document.querySelector('.lp-vide').children].map(x => x.textContent + (x.title ? ' / ' + x.title : '')).join(' | '))), 'sans ravitaillement : le titre et le bouton'));
      pb.push(egal([[null, null], [true, true]], await p.evaluate(() => ['courue', 'a_venir'].map(etat => window.mrtLectureParcours.lignes({ etat, type: 'route', distance: 10, objectif: '01:00:00', ravitaillements_km: [5] }, null).map(x => x.passage && x.passage.s > 0))), 'course courue : pas de passage ; route sans tracé : réparti selon la distance'));
      pb.push(egal([], erreurs, 'sans ravitaillement, erreurs JavaScript'));
      await ctx.close();
    }
    return pb;
  },
  // Ravitaillements dans la fiche (F57, n° 88 à 90) et leur affichage (n° 85) : une ligne chacun ; base sans la colonne (évolution 070).
  async lieuxRavitaillements(nav, db0) {
    const pb = [];
    const lieux = async p => (await tableau(p)).map(x => x.split(' | ')[0]);
    const fiche = async p => { await toutModifier(p); await p.waitForSelector('.fc-fiche'); await p.evaluate(() => { const g = document.getElementById('fc-ravitaillements_km').closest('.fc-grille'); if (g.hidden) g.previousElementSibling.click(); }); };
    // 1. Page puis fiche, sur ordinateur et téléphone.
    for (const w of [1200, 390]) {
      const { db, page, c } = jeu(db0, { ravitaillements_details: DETAILS });
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, w, db, {}, PARIS);
      await lu(p);
      pb.push(egal(['Bois <b>Clair</b> / Eau · Solide', 'N° 2 / Eau', 'Arrivée'], await lieux(p), 'page (' + w + ' px) : le lieu saisi, sinon le numéro ; les services dessous'));
      if (w === 1200) {
        await p.locator('.tr-carte .leaflet-overlay-pane path').nth(3).hover({ force: true });
        pb.push(egal('Bois <b>Clair</b> · km 5', simple(await p.textContent('.leaflet-tooltip')), 'carte : le lieu au survol du repère'));
      }
      pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'page (' + w + ' px) : rien ne dépasse'));
      await fiche(p);
      pb.push(egal([['5', 'Bois <b>Clair</b>', true, true], ['12', '', true, false]], await rang(p), 'fiche (' + w + ' px) : une ligne par ravitaillement, remplie'), egal(false, await deborde(p), 'fiche (' + w + ' px) : rien ne dépasse'),
        egal(['Ravitaillements', 0], [await p.textContent('#fc-ravitaillements_km-lib'), await p.locator('input#fc-ravitaillements_km').count()], 'fiche : « Ravitaillements », plus de champ des km'));
      // Km corrigé : le lieu et les services restent ; ligne ajoutée : le curseur sur son km ; elle se range par km une fois quittée.
      await km(p, 1).fill('13');
      await p.click('[data-rv-act="ajouter"]');
      pb.push(egal([3, 2, true], await p.evaluate(() => { const l = [...document.querySelectorAll('.sp-ligne')], a = document.activeElement; return [l.length, l.indexOf(a.closest('.sp-ligne')), a.dataset.rv === 'km']; }), '« Ajouter un ravitaillement » : une ligne vide en dernier, prête à écrire'));
      await p.keyboard.type('9,5'); await p.keyboard.press('Tab'); await p.keyboard.type('  Col du Vent ');
      pb.push(egal(['5', '13', '9,5'], (await rang(p)).map(x => x[0]), 'ligne en cours de saisie : elle ne bouge pas'));
      await p.locator('.sp-ligne').nth(0).locator('.mrt-pastille').nth(1).click();
      await p.waitForFunction(() => document.querySelectorAll('.sp-ligne [data-rv="km"]')[1].value === '9,5');
      pb.push(egal([['5', 'Bois <b>Clair</b>', true, false], ['9,5', '  Col du Vent ', false, false], ['13', '', true, false]], await rang(p), 'ligne quittée : rangée par km ; la pastille touchée est la bonne'));
      await p.click('.fc-plein'); await p.waitForSelector('.fc-fiche', { state: 'detached' });
      const range = db.courses.find(x => x.id === c.id);
      pb.push(egal([[5, 9.5, 13], [{ km: 5, nom: 'Bois <b>Clair</b>', eau: true, solide: false }, { km: 9.5, nom: 'Col du Vent', eau: false, solide: false }, { km: 13, nom: null, eau: true, solide: false }]], [range.ravitaillements_km, range.ravitaillements_details], 'rangé : les km dans l\'ordre, leurs lieux et services, espaces ôtées'));
      await p.waitForFunction(() => document.querySelectorAll('.lp-ravitos .lp-ligne').length === 4);
      pb.push(egal(['Bois <b>Clair</b> / Eau', 'Col du Vent', 'N° 3 / Eau', 'Arrivée'], await lieux(p), 'page relue après « Enregistrer »'), egal([], erreurs, 'lieux (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    }
    // 2. Contrôles, puis tout retiré.
    {
      const { db, page, c } = jeu(db0, { ravitaillements_details: DETAILS });
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, 1200, db, {}, PARIS);
      await lu(p); await fiche(p);
      for (const [saisie, msg, fautif] of [['douze', 'Km illisible (ex. 12,5).', '1'], ['20', 'Un ravitaillement se place entre le départ et l\'arrivée.', '1'], ['0', 'Un ravitaillement se place entre le départ et l\'arrivée.', '1'], ['5', 'Deux ravitaillements au même km.', null], ['', 'Indique le km de chaque ravitaillement.', null]]) {
        await p.locator('.sp-ligne', { has: p.locator('[data-rv="nom"]:placeholder-shown') }).locator('[data-rv="km"]').fill(saisie);
        await p.click('.fc-plein');
        await p.waitForFunction(m => document.getElementById('fc-ravitaillements_km-err').textContent.replace(/[\u00a0\u202f]/g, ' ') === m, msg);
        pb.push(egal([1, 0], [await p.locator('.sp-ligne [aria-invalid="true"]').count(), db.ecritures.length], 'fiche : « ' + saisie + ' » refusé, le km signalé, rien de rangé'));
      }
      for (let i = 0; i < 2; i++) await p.locator('[data-rv-act="retirer"]').first().click();
      pb.push(egal([0, 'ajouter'], await p.evaluate(() => [document.querySelectorAll('.sp-ligne').length, document.activeElement.dataset.rvAct]), 'croix : les lignes partent, le curseur sur « Ajouter »'));
      await p.click('[data-rv-act="ajouter"]'); // une ligne restée vide ne compte pas
      await p.click('.fc-plein'); await p.waitForSelector('.fc-fiche', { state: 'detached' });
      const range = db.courses.find(x => x.id === c.id);
      pb.push(egal([null, null], [range.ravitaillements_km, range.ravitaillements_details], 'tout retiré : rangé vide'), egal([], erreurs, 'contrôles de la fiche, erreurs JavaScript'));
      await ctx.close();
    }
    // 3. Évolution 070 pas passée : course existante, les km seuls ; nouvelle course, rangée sans les lieux, avec un message.
    {
      const { db, page, c } = jeu(db0); db.colonnesAbsentes = ['ravitaillements_details'];
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, 1200, db, {}, PARIS);
      await lu(p); await fiche(p);
      pb.push(egal([2, 0], [await p.locator('.sp-ligne [data-rv="km"]').count(), await p.locator('.sp-ligne [data-rv="nom"], .sp-ligne .mrt-pastille').count()], 'sans la colonne : les km seuls'));
      await km(p, 0).fill('6'); await p.click('.fc-plein'); await p.waitForSelector('.fc-fiche', { state: 'detached' });
      pb.push(egal([6, 12], db.courses.find(x => x.id === c.id).ravitaillements_km, 'sans la colonne : la course se range'));
      await p.goto(p.url().replace(/course\.html.*/, 'objectif.html')); await p.click('[data-cs="ajouter"]'); await p.waitForSelector('.fc-fiche');
      await p.fill('#fc-course', 'Trail des Lacs'); await p.fill('#fc-date', '2027-06-12'); await p.dispatchEvent('#fc-date', 'change');
      await p.selectOption('#fc-type', 'trail'); await p.selectOption('#fc-format', { index: 1 }); await p.fill('#fc-distance', '30');
      await p.evaluate(() => { const g = document.getElementById('fc-ravitaillements_km').closest('.fc-grille'); if (g.hidden) g.previousElementSibling.click(); });
      await p.click('[data-rv-act="ajouter"]'); await km(p, 0).fill('10'); await p.fill('.sp-ligne [data-rv="nom"]', 'Le Lac'); await p.click('.fc-plein');
      await p.waitForFunction(() => /pas les lieux des ravitaillements/.test(document.body.innerText));
      const neuve = db.courses.find(x => x.course === 'Trail des Lacs');
      pb.push(egal([[10], false], [neuve && neuve.ravitaillements_km, !!neuve && 'ravitaillements_details' in neuve], 'nouvelle course sans la colonne : rangée, sans les lieux, et c\'est dit'));
      pb.push(egal([], erreurs.filter(e => !/400/.test(e)), 'sans la colonne, erreurs JavaScript'));
      await ctx.close();
    }
    return pb;
  },
  // Crayons de la page (n° 87 à 92) : ravitaillements et stratégie écrits sur place, rangés aussitôt ; question avant de quitter une saisie modifiée.
  async saisiePage(nav, db0) {
    const pb = [];
    const reperes = p => p.evaluate(() => [document.querySelectorAll('.tr-carte .leaflet-overlay-pane path').length, [...document.querySelectorAll('.tr-ravito i')].map(x => x.textContent)]);
    for (const w of [1200, 390]) {
      const { db, page, c } = jeu(db0, { ravitaillements_details: DETAILS, strategie: 'Partir doucement.' });
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, w, db, {}, PARIS);
      const base = () => db.courses.find(x => x.id === c.id);
      await lu(p);
      const carte = await p.evaluate(() => { window.__carte = document.querySelector('.tr-carte'); return !!window.__carte; });
      // « Annuler » : le tableau et les repères reviennent, rien de rangé.
      await p.click('[data-lp="modifier"]');
      pb.push(egal([[['5', 'Bois <b>Clair</b>', true, true], ['12', '', true, false]], 0, 4, false], [await rang(p), await p.locator('.lp-ravitos').count(), await p.locator('.lp .lp-points .lp-ligne').count(), await deborde(p)], 'crayon (' + w + ' px) : les lignes à la place du tableau, les points clés restent, rien ne dépasse'));
      await km(p, 1).fill('14');
      pb.push(egal([5, ['5', '14']], await reperes(p), 'km changé : la carte et le profil suivent'));
      await p.click('[data-sp="annuler"]'); await p.mouse.move(1, 1); // sinon la ligne revenue sous la souris s'allume
      pb.push(egal([['N° 2 / Eau', 12], [5, ['5', '12']], 0], [[(await tableau(p))[1].split(' | ')[0], base().ravitaillements_km[1]], await reperes(p), db.ecritures.length], '« Annuler » : tout revient, rien de rangé'));
      // Km fautif, puis « Enregistrer » : rangé, tableau et points clés à jour, la carte pas redessinée.
      await p.click('[data-lp="modifier"]'); await km(p, 1).fill('25'); await p.click('.lp-saisie [type="submit"]');
      pb.push(egal(['Un ravitaillement se place entre le départ et l\'arrivée.', 0], [simple(await p.textContent('.sp-msg')), db.ecritures.length], 'km au-delà de l\'arrivée : message, rien de rangé'));
      await km(p, 1).fill('14'); await p.click('[data-rv-act="ajouter"]'); await p.keyboard.type('8'); await p.keyboard.press('Enter');
      await p.waitForSelector('.lp-saisie', { state: 'detached' }); await p.mouse.move(1, 1);
      pb.push(egal([[5, 8, 14], [5, 14]], [base().ravitaillements_km, base().ravitaillements_details.map(d => d.km)], '« Enregistrer » (Entrée) : rangé dans l\'ordre'));
      pb.push(egal([4, true, [6, ['5', '8', '14']], 'modifier'], [(await tableau(p)).length, await p.evaluate(() => window.__carte.isConnected), await reperes(p), await p.evaluate(() => document.activeElement.dataset.lp)], 'tableau à jour, même carte, le curseur sur le crayon'), egal(true, carte, 'carte lue'));
      // Stratégie : écrite sur place ; une saisie de ravitaillements ouverte ne bouge pas ; les heures suivent.
      await p.click('[data-lp="modifier"]'); await km(p, 0).fill('6');
      await p.click('[data-st="modifier"]');
      pb.push(egal(['Partir doucement.', 0], [await p.inputValue('.sp-texte'), await p.locator('.st-act').count()], 'stratégie : son texte, sans les autres actions'));
      await p.fill('.sp-texte', 'Stratégie\n## Départ · km 0 à 6\n- Passage visé : 0:50:00\n\n## Suite · km 6 à 20\n- Passage visé : 2:40:00');
      await p.click('.pc-strategie [type="submit"]'); await p.waitForSelector('.pc-st-texte .pc-st-titre');
      pb.push(egal([true, 'Départ · km 0 à 6', '6', true], [/Passage visé : 0:50:00/.test(base().strategie), simple(await p.textContent('.pc-st-titre')), await km(p, 0).inputValue(), await p.locator('.pc-st-texte').isVisible()], 'stratégie rangée, visible ; l\'autre saisie est intacte'));
      await p.click('.lp-saisie [type="submit"]'); await p.waitForSelector('.lp-saisie', { state: 'detached' });
      pb.push(egal('8 h 20 / 00:50:00', (await tableau(p))[0].split(' | ')[3], 'heures de passage : celles de la nouvelle stratégie'));
      // Quitter avec une saisie modifiée : question ; sans changement, la page se ferme.
      await p.click('[data-st="modifier"]'); await p.fill('.sp-texte', 'Autre chose');
      const question = () => p.waitForSelector('.mrt-dialogue');
      await p.keyboard.press('Escape'); await question();
      await p.click('.mrt-dialogue >> text=Continuer la saisie'); await p.waitForSelector('.mrt-dialogue', { state: 'detached' });
      pb.push(egal('Autre chose', await p.inputValue('.sp-texte'), 'Échap : on demande ; « Continuer la saisie » garde le texte'));
      await toutModifier(p); await question(); await p.click('.mrt-dialogue >> text=Continuer la saisie'); await p.waitForSelector('.mrt-dialogue', { state: 'detached' });
      pb.push(egal([0, 1], [await p.locator('.fc-fiche').count(), await p.locator('.sp-texte').count()], 'crayon de la page : la même question'));
      await p.fill('.sp-texte', ''); await p.click('.pc-strategie [type="submit"]'); await p.waitForSelector('.st-act .mrt-btn[data-st="modifier"]');
      pb.push(egal([null, ['Proposer une stratégie avec l\'IA', 'Écrire moi-même']], [base().strategie, await p.locator('.st-act .mrt-btn').allTextContents()], 'stratégie vidée : rangée vide ; « Proposer une stratégie » et « Écrire moi-même »'));
      await p.click('[data-st="modifier"]'); await p.click('.pc-fermer'); await p.waitForSelector('.mc-voile', { state: 'detached' });
      pb.push(egal([], erreurs, 'saisie sur la page (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    }
    // Sans tracé ni ravitaillement : « Ajouter un ravitaillement », une ligne vide prête ; panne : message, la saisie reste.
    {
      const { db, page, c } = jeu(db0, { gpx: null, ravitaillements_km: null, ravitaillements_details: null });
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, 390, db, {}, PARIS);
      await p.click('.lp-vide [data-lp="modifier"]');
      pb.push(egal([[['', '', false, false]], 'km'], [await rang(p), await p.evaluate(() => document.activeElement.dataset.rv)], 'aucun ravitaillement : une ligne vide, le curseur sur le km'));
      await p.keyboard.type('10 km'); db.colonnesAbsentes = ['ravitaillements_km'];
      await p.click('.lp-saisie [type="submit"]'); await p.waitForFunction(() => /impossible/.test(document.querySelector('.sp-msg').textContent));
      pb.push(egal('10 km', await km(p, 0).inputValue(), 'panne : message, la saisie reste'));
      db.colonnesAbsentes = [];
      await p.click('.lp-saisie [type="submit"]'); await p.waitForSelector('.lp-ravitos');
      pb.push(egal([[10], null], [db.courses.find(x => x.id === c.id).ravitaillements_km, db.courses.find(x => x.id === c.id).ravitaillements_details || null], 'puis rangé'), egal([], erreurs.filter(e => !/400/.test(e)), 'sans tracé, erreurs JavaScript'));
      await ctx.close();
    }
    return pb;
  },
  // Poser un ravitaillement sur le profil (n° 93) : à la souris, un clic ; au doigt, viser puis « Ajouter » ; seulement quand une saisie est ouverte.
  async poserProfil(nav, db0) {
    const pb = [];
    const kms = async p => (await rang(p)).map(x => x[0]), bulle = async p => simple(await p.evaluate(() => (document.querySelector('.tr-reperes').hidden ? '' : document.querySelector('.tr-bulle').textContent)));
    const place = async (p, k) => { const z = p.locator('.tr-trace:visible'); await z.evaluate(x => x.scrollIntoView({ block: 'center' })); const r = await z.boundingBox(); return [r.x + r.width * k / 20, r.y + r.height / 2]; };
    // 1. Souris : la page, puis la fiche.
    {
      const { db, page, c } = jeu(db0, { ravitaillements_details: DETAILS });
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, 1200, db, {}, PARIS);
      await lu(p);
      await p.mouse.click(...await place(p, 9));
      pb.push(egal([0, false], [await p.locator('.sp-ligne').count(), await p.evaluate(() => document.querySelector('.tr-trace').classList.contains('is-pose'))], 'en lecture : un clic sur le profil n\'ajoute rien'));
      await p.click('[data-lp="modifier"]');
      pb.push(egal(true, await p.isVisible('.sp-ou'), 'saisie ouverte : « ou directement sur le profil »'));
      await p.mouse.click(...await place(p, 9));
      pb.push(egal([['5', '9', '12'], 'Ajouté au km 9', ['5', '9', '12']], [await kms(p), await bulle(p), await p.evaluate(() => [...document.querySelectorAll('.tr-ravito i')].map(x => x.textContent))], 'clic au km 9 : une ligne à sa place, son repère, et c\'est dit'));
      await p.mouse.click(...await place(p, 9));
      pb.push(egal([3, 'Déjà un ravitaillement au km 9'], [(await kms(p)).length, await bulle(p)], 'second clic au même endroit : pas de doublon'));
      const [x, y] = await place(p, 15); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 60, y); await p.mouse.up();
      pb.push(egal(3, (await kms(p)).length, 'glisser à la souris n\'ajoute rien'));
      const [x0, y0] = await place(p, 0); await p.mouse.click(x0 + 0.5, y0);
      pb.push(egal([3, 'Entre le départ et l\'arrivée'], [(await kms(p)).length, await bulle(p)], 'au départ : refusé'));
      // Une ligne vide sert d'abord ; la ligne où l'on écrit garde son curseur.
      await p.click('[data-rv-act="ajouter"]'); await p.mouse.click(...await place(p, 16));
      pb.push(egal(['5', '9', '12', '16'], await kms(p), 'ligne vide : remplie, pas une de plus'));
      await p.click('.lp-saisie [type="submit"]'); await p.waitForSelector('.lp-saisie', { state: 'detached' });
      pb.push(egal([[5, 9, 12, 16], false], [db.courses.find(v => v.id === c.id).ravitaillements_km, await p.evaluate(() => document.querySelector('.tr-trace').classList.contains('is-pose'))], 'rangé ; le profil redevient une lecture'));
      await toutModifier(p); await p.waitForSelector('.fc-fiche'); await p.locator('.fc-trace').scrollIntoViewIfNeeded(); await p.waitForSelector('.fc-trace .tr-trace');
      await p.mouse.click(...await place(p, 7));
      pb.push(egal([['5', '7', '9', '12', '16'], true], [await kms(p), await p.isVisible('.sp-ou')], 'fiche : le même geste'));
      await p.evaluate(() => { document.querySelector('[data-fc="gpx-supprimer"]').click(); });
      pb.push(egal(false, await p.isVisible('.sp-ou'), 'fiche, tracé supprimé : le profil n\'est plus proposé'));
      pb.push(egal([], erreurs, 'poser à la souris, erreurs JavaScript'));
      await ctx.close();
    }
    // 2. Doigt : toucher montre la lecture et « Ajouter » ; rien n'est posé avant.
    {
      const { db, page } = jeu(db0, { ravitaillements_details: DETAILS });
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, 390, db, {}, Object.assign({}, PARIS, { mobile: true }));
      await lu(p); await p.tap('[data-lp="modifier"]');
      await p.touchscreen.tap(...await place(p, 9)); await p.waitForSelector('.tr-poser');
      const vise = /^km (\d+(?:,\d)?) · /.exec(await bulle(p));
      pb.push(egal([2, true, true], [(await kms(p)).length, !!vise && Math.abs(Number(vise[1].replace(',', '.')) - 9) <= 0.2, await p.evaluate(() => { const b = document.querySelector('.tr-bulle').getBoundingClientRect(), z = document.querySelector('.tr-trace').getBoundingClientRect(); return b.left >= z.left - 1 && b.right <= z.right + 1 && document.documentElement.scrollWidth <= innerWidth; })], 'doigt : la lecture et « Ajouter », rien de posé ; la bulle ne dépasse pas'));
      await p.waitForTimeout(400); await p.tap('.tr-poser');
      pb.push(egal([['5', vise && vise[1], '12'], 'Ajouté au km ' + (vise && vise[1])], [await kms(p), await bulle(p)], 'doigt : « Ajouter » pose le km lu'));
      await p.tap('[data-sp="annuler"]'); await p.touchscreen.tap(...await place(p, 15));
      pb.push(egal(0, await p.locator('.tr-poser').count(), 'doigt, saisie fermée : la lecture seule'));
      pb.push(egal([], erreurs, 'poser au doigt, erreurs JavaScript'));
      await ctx.close();
    }
    return pb;
  },
  // GPX téléchargé (n° 27, 94) : les ravitaillements en points d'intérêt, avant le tracé, qui n'est pas touché.
  async gpxRavitaillements(nav, db0) {
    const pb = [], fs = require('fs');
    const dl = async (champs, fichier) => {
      const { db, page } = jeu(db0, champs);
      if (fichier) Object.keys(db.fichiers).forEach(k => { db.fichiers[k] = fichier; });
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, 1200, db, {}, PARIS);
      await lu(p);
      const [f] = await Promise.all([p.waitForEvent('download'), p.click('.tr-telecharger')]);
      const texte = fs.readFileSync(await f.path(), 'utf8');
      const lus = await p.evaluate(x => { const d = new DOMParser().parseFromString(x, 'application/xml'); return { valide: !d.getElementsByTagName('parsererror').length,
        points: [...d.getElementsByTagNameNS('*', 'wpt')].map(w => [Number(w.getAttribute('lat')).toFixed(3), w.getAttribute('lon'), ...[...w.children].map(e => e.localName + ' ' + e.textContent)].join(' | ')),
        ordre: [...d.documentElement.children].map(e => e.localName).filter((e, i, l) => e !== l[i - 1]).join(' ') }; }, texte);
      pb.push(egal([], erreurs, 'GPX téléchargé, erreurs JavaScript'));
      await ctx.close();
      return { texte, ...lus };
    };
    const [nommes, sans, repris] = await Promise.all([
      dl({ ravitaillements_details: DETAILS, ravitaillements_km: [5, 12, 25] }), dl({ ravitaillements_km: null }),
      // Fichier qui a déjà un point du même nom au même endroit, et un autre point.
      dl({ ravitaillements_details: DETAILS }, TRACE.replace('<trk>', '<wpt lat="' + (45 + 5 / 111.1949).toFixed(6) + '" lon="4"><name>Bois &lt;b&gt;Clair&lt;/b&gt;</name></wpt><wpt lat="45" lon="4"><name>Parking</name></wpt><trk>'))]);
    pb.push(egal({ valide: true, ordre: 'wpt trk', points: ['45.045 | 4.000000 | ele 800 | name Bois <b>Clair</b> | desc km 5 · Eau · Solide', '45.108 | 4.000000 | ele 700 | name Ravitaillement 2 | desc km 12 · Eau'] },
      { valide: nommes.valide, ordre: nommes.ordre, points: nommes.points.map(simple) }, 'deux points d\'intérêt, avant le tracé ; un km au-delà de l\'arrivée n\'y est pas'));
    pb.push(egal([TRACE, TRACE], [sans.texte, nommes.texte.replace(/<wpt[\s\S]*?<\/wpt>\n/g, '')], 'sans ravitaillement : le fichier tel quel ; avec : le tracé n\'est pas touché'));
    pb.push(egal([true, 3, 1, true], [repris.valide, repris.points.length, repris.points.filter(x => /Clair/.test(x)).length, repris.points.some(x => /Ravitaillement 2/.test(x))], 'fichier qui a déjà ce point : pas de doublon, ses autres points gardés'));
    return pb;
  },
  // Carte et profil dans la fiche (n° 86) : tracé rangé, ravitaillements au fil de la saisie, tracé choisi puis supprimé.
  async carteFiche(nav, db0) {
    const pb = [];
    for (const w of [1200, 390]) {
      const { db, page, c } = jeu(db0);
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, w, db, {}, PARIS);
      await lu(p); await toutModifier(p); await p.waitForSelector('.fc-fiche');
      await p.locator('.fc-trace').scrollIntoViewIfNeeded();
      await p.waitForSelector('.fc-trace .leaflet-overlay-pane path', { timeout: 8000, state: 'attached' });
      const etat = () => p.evaluate(() => [document.querySelectorAll('.fc-trace .leaflet-overlay-pane path').length, [...document.querySelectorAll('.fc-trace .tr-ravito i')].map(x => x.textContent), document.querySelectorAll('.fc-trace .tr-telecharger').length]);
      pb.push(egal([5, ['5', '12'], 0], await etat(), 'fiche (' + w + ' px) : carte, profil et ravitaillements du tracé rangé, sans « GPX »'));
      await p.click('[data-rv-act="ajouter"]'); await km(p, 2).fill('16,5');
      pb.push(egal([6, ['5', '12', '16,5'], 0], await etat(), 'km ajouté : placé aussitôt sur la carte et le profil'));
      await km(p, 0).fill('x');
      pb.push(egal([5, ['12', '16,5'], 0], await etat(), 'km illisible : les autres repères restent'));
      pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'fiche (' + w + ' px) : rien ne dépasse'));
      for (let i = 0; i < 3; i++) await p.locator('[data-rv-act="retirer"]').first().click();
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
    const { p, ctx } = await ouvrirParcours(nav, page, 1200, db, {}, PARIS);
    await toutModifier(p); await p.waitForSelector('.fc-fiche');
    pb.push(egal(true, await p.evaluate(() => document.querySelector('.fc-trace').hidden), 'sans tracé : pas de carte'));
    await ctx.close();
    return pb;
  },
  // Profil coloré selon la pente (n° 84).
  async profilPente(nav, db0) {
    const pb = [];
    for (const w of [1200, 390]) {
      const { db, page } = jeu(db0);
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, w, db, {}, PARIS);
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
    const points = async p => (await p.evaluate(() => [...document.querySelectorAll('.lp .lp-points .lp-ligne')].map(l => [...l.children].map(s => [...s.children].map(x => x.textContent).join(' / ')).join(' | ')))).map(simple);
    const MAJ = 'Montée majeure / km 2,1 à 4,9 | +300 m / 10 % sur 2,8 km', RAIDE = 'Passage le plus raide / km 12 à 12,5 | 16 % / sur 500 m', DER = 'Dernière montée / km 12 à 13,5 | +240 m / 16 % sur 1,5 km';
    const cas = [
      ['tout', 1200, {}, [MAJ, RAIDE, 'Plus longue portion sans ravitaillement / km 12 à 20 | 8 km / ≈ 01:02:24', DER]],
      ['téléphone, Finisher', 390, { objectif: 'Finisher' }, [MAJ, RAIDE, 'Plus longue portion sans ravitaillement / km 12 à 20 | 8 km', DER]],
      ['sans ravitaillement', 390, { ravitaillements_km: null }, [MAJ, RAIDE, DER]]
    ];
    for (const [quoi, w, champs, attendu] of cas) {
      const { db, page } = jeu(db0, champs);
      const { p, ctx, erreurs } = await ouvrirParcours(nav, page, w, db, {}, PARIS);
      await lu(p);
      pb.push(egal(attendu, await points(p), 'points clés, ' + quoi), egal(0, await p.locator('text=Touche une ligne').count(), quoi + ' : pas de mode d\'emploi'));
      await p.locator('.lp .lp-points .lp-ligne').nth(1).click();
      pb.push(egal([['60%', '37.5%'], 1], await p.evaluate(() => [[...document.querySelectorAll('.tr-voile')].map(v => v.style.width), document.querySelectorAll('.lp .lp-ligne[aria-pressed="true"]').length]), quoi + ' : toucher un point clé montre son tronçon'));
      // Plein écran : les mêmes points, visibles là seulement ; le choix fait dans la page y est, et celui fait en plein écran revient dans la page.
      const plein = () => p.evaluate(() => [[...document.querySelectorAll('.tr-cles .lp-ligne')].map(l => l.getAttribute('aria-pressed')).indexOf('true'), [...document.querySelectorAll('.lp .lp-points .lp-ligne')].map(l => l.getAttribute('aria-pressed')).indexOf('true'),
        [...document.querySelectorAll('.tr-voile')].filter(v => !v.hidden).map(v => v.style.width)]);
      pb.push(egal(false, await p.locator('.tr-cles').isVisible(), quoi + ' : pas de second tableau dans la page'));
      await p.click('.tr-plein'); await pause();
      pb.push(egal([attendu.length, true, [1, 1, ['60%', '37.5%']]], [await p.locator('.tr-cles .lp-ligne').count(), await p.locator('.tr-cles').isVisible(), await plein()], quoi + ', plein écran : les points clés, le choisi en place'));
      await p.locator('.tr-cles .lp-ligne').nth(0).click();
      pb.push(egal([0, 0, ['10.5%', '75.5%']], await plein(), quoi + ', plein écran : un autre point clé montre son tronçon'));
      pb.push(egal([true, false], await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), k = r('.tr-cles'), m = r('.tr-carte'); return [innerWidth >= 900 ? k.left >= m.right : k.top >= m.bottom && k.bottom <= innerHeight, document.querySelector('.tr-pleine').scrollWidth > innerWidth]; }),
        quoi + ', plein écran : la liste à droite de la carte (ordinateur) ou sous le profil (téléphone), sans rien qui dépasse'));
      await p.locator('.tr-cles .lp-ligne').nth(0).click(); await p.mouse.move(2, 2);
      await p.keyboard.press('Escape'); await pause();
      pb.push(egal([-1, -1, []], await plein(), quoi + ' : le retoucher le rend, page comprise'));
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
