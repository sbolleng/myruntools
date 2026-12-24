// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { volet, chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER, toutModifier } = require('../commun');

module.exports = {
  // Logistique d'une course (module-logistique-specification.md, § 6) : logement, transport, total, matos, jour J, Mon matériel, partage.
  async logistique(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id, GORGES = id(3);
    // Catalogue de départ (en base fictive) et deux équipements.
    const art = (n, nom, categorie) => ({ id: 'art-' + n, utilisateur: moi, nom, categorie, ordre: n });
    db.materiel_catalogue = [art(1, 'Frontale', 'Sécurité'), art(2, 'Sifflet', 'Sécurité'), art(3, 'Veste pluie', 'Vêtements'), art(4, 'Chaussures', 'Porté'), art(5, 'Save bank', 'Électronique')];
    db.equipements = [{ id: 'eq-ch', utilisateur: moi, type: 'chaussures', marque: 'Salomon', modele: 'Speedcross', surnom: 'les rouges', km_depart: 120, km_limite: 800, actif: true },
      { id: 'eq-fr', utilisateur: moi, type: 'frontale', marque: 'Petzl', modele: 'Actik', surnom: null, km_depart: 0, km_limite: null, actif: true }];
    db.logements = []; db.trajets = []; db.course_materiel = [];
    const ouvrirLogistique = async (...a) => { const r = await ouvrir(...a); await volet(r.p, 'logistique'); return r; };
    const attr = p => p.evaluate(() => (document.querySelector('#logistique [data-ed="detail"]') || { textContent: '' }).textContent.replace(/\u00a0|\u202f/g, ' '));
    const texte = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.textContent.replace(/\s+/g, ' ').trim()), sel);
    const attendre = async p => { await pause(); };

    // Départ de la course connu (carte, distances) ; Photon (adresses) et tuiles OpenStreetMap simulés.
    Object.assign(db.courses.find(c => c.id === GORGES), { latitude: 45.0, longitude: 4.0 });
    const PHOTON = { 'rue des Crê': [{ properties: { housenumber: '12', street: 'Rue des Crêtes', postcode: '42000', city: 'Mont-Clair', countrycode: 'FR' }, geometry: { coordinates: [4.01, 45.005] } },
      { properties: { name: 'Rue des Crêtes', postcode: '69000', city: 'Ville-Haute', countrycode: 'FR' }, geometry: { coordinates: [4.8, 45.7] } }] };
    const demandes = [];
    const simuler = async ctx => {
      await ctx.route(/photon\.komoot\.io/, rt => {
        const u = new URL(rt.request().url()), q = u.searchParams.get('q');
        demandes.push([q, u.searchParams.get('lat'), u.searchParams.get('lon')]);
        const f = PHOTON[q] || [{ properties: { name: q, city: 'Mont-Clair', countrycode: 'FR' }, geometry: { coordinates: [3.99, 44.99] } }];
        rt.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ features: f }) });
      });
      await ctx.route(/tile\.openstreetmap\.org/, r => r.fulfill({ body: TUILE, contentType: 'image/png' }));
    };
    const fiche = async p => {
      await toutModifier(p); await p.waitForSelector('.fc-fiche');
      await ouvrirBloc(p, 'logistique'); await p.waitForSelector('.fc-logistique .lg-cartes');
    };
    const P = '#logistique ', Z = '.fc-logistique ';
    const ouverte = (p, zone) => p.locator(zone + '.lg-carte.is-ouverte').first();
    const contient = (p, sel, re) => p.evaluate(([s, r]) => new RegExp(r).test((document.querySelector(s) || {}).textContent || ''), [sel, re]);
    const attendreListe = async (p, sel, re) => { for (let i = 0; i < 20 && !(await contient(p, sel, re)); i++) await pause(); };

    // 1. Page de la course : le volet Logistique, modifiable ici.
    let o = await ouvrirLogistique(nav, 'course.html?id=' + GORGES, 1200, db, {}, PARIS);
    await simuler(o.ctx);
    await o.p.waitForSelector(P + '.lg-ed'); await pause();
    pb.push(egal([true, ['Logement', 'Transport', 'Matériel Jour J', 'Notes complémentaires'], ['Logement / Ajouter un logement', 'Transport / Ajouter un transport'], true],
      [await o.p.locator('#logistique').isVisible(), await texte(o.p, P + '.lg-rub-titre'), await o.p.$$eval(P + '.lg-ajouter', l => l.map(b => b.textContent.trim() + ' / ' + b.title)), await o.p.$$eval(P + '.lg-ajouter', l => l.every(b => b.querySelector('svg')))], 'page : volet Logistique, titres, « + Logement », « + Transport » (nom complet au survol) sous chaque rubrique'));

    // 2. Logement ajouté sur la page : une seule carte dépliée, son « Annuler · Enregistrer » ; adresse par autocomplétion.
    await o.p.click(P + '.lg-cartes[data-r="logement"] [data-ed="ajouter"]');
    pb.push(egal([1, 'option', 1], [await o.p.locator(P + '.lg-carte.is-ouverte').count(), await o.p.inputValue(P + '.lg-carte.is-ouverte [data-ed-sel="statut"]'), await o.p.locator('.mc-panneau .mrt-btn.is-principal:visible').count()],
      'page : nouvelle carte dépliée, en Option, un seul bouton principal visible'));
    const c1 = ouverte(o.p, P);
    await c1.locator('[data-f="nom"]').fill('Gîte des Crêtes');
    await c1.locator('[data-f="adresse"]').pressSequentially('rue des Crê');
    await o.p.waitForSelector(P + '.lg-auto-liste');
    pb.push(egal([['rue des Crê', '45', '4'], ['12 Rue des Crêtes, 42000 Mont-Clair|à 1 km du départ', 'Rue des Crêtes, 69000 Ville-Haute|à 100 km du départ']],
      [demandes[demandes.length - 1], await o.p.$$eval(P + '.lg-auto-l', l => l.map(x => x.querySelector('span').textContent + '|' + x.querySelector('small').textContent))], 'adresse : propositions pendant la frappe, près du départ, avec la distance'));
    await c1.locator('[data-f="adresse"]').press('Enter');
    await c1.locator('[data-f="arrivee:d"]').fill('2027-03-05'); await c1.locator('[data-f="arrivee:h"]').fill('17:00');
    await c1.locator('[data-f="depart:d"]').fill('2027-03-07'); await c1.locator('[data-f="depart:h"]').fill('10:00');
    await c1.locator('[data-f="prix"]').fill('180'); await c1.locator('[data-f="url"]').fill('https://example.org/gite');
    await c1.locator('[data-ed="enregistrer"]').click(); await o.p.waitForSelector(P + '.lg-carte:not(.is-ouverte)'); await pause();
    pb.push(egal([['Gîte des Crêtes', 'option', 180, 45.005, '2027-03-05T17:00']], db.logements.map(l => [l.nom, l.statut, l.prix, l.latitude, l.arrivee]), 'page : logement enregistré par sa carte'));
    // 3. Second logement en option, adresse à la main (coordonnées cherchées) ; logement sans nom refusé.
    await o.p.click(P + '.lg-cartes[data-r="logement"] [data-ed="ajouter"]');
    await ouverte(o.p, P).locator('[data-f="adresse"]').fill('quai du Lac');
    await ouverte(o.p, P).locator('[data-ed="enregistrer"]').click();
    pb.push(egal(['Indique le nom du logement.', 1], [(await o.p.textContent(P + '.lg-msg')).trim(), db.logements.length], 'page : logement sans nom refusé'));
    await ouverte(o.p, P).locator('[data-f="nom"]').fill('Gîte du Lac'); await ouverte(o.p, P).locator('[data-f="prix"]').fill('95');
    await ouverte(o.p, P).locator('[data-ed="enregistrer"]').click(); await pause(); await pause();
    pb.push(egal([['Gîte du Lac', 'option', 44.99]], db.logements.slice(1).map(l => [l.nom, l.statut, l.latitude]), 'page : second logement, coordonnées cherchées'));
    pb.push(egal([2, 0, 2], [await o.p.locator(P + '.lg-cartes[data-r="logement"] .lg-carte.is-option').count(), await o.p.locator(P + '.lg-options').count(), await o.p.locator(P + '.lg-cartes[data-r="logement"] [data-ed="deplier"]').count()],
      'page : les options en cartes en tirets (plus de ligne « en option »), un crayon chacune'));
    // 4. Carte : drapeau du départ, deux maisons ; survol d'un logement : son repère s'allume.
    await o.p.waitForSelector(P + '.lg-pin.is-course');
    pb.push(egal([1, 2], [await o.p.locator(P + '.lg-pin.is-course').count(), await o.p.locator(P + '.lg-pin.is-option').count()], 'carte : drapeau du départ, logements en maisons'));
    // La carte passe sous la barre fixe de la feuille (crayon, croix), jamais dessus.
    await o.p.evaluate(() => { const b = document.querySelector('.pc-barre'), m = document.querySelector('#logistique .lg-plan'); m.scrollIntoView({ block: 'start' }); document.querySelector('.mc-panneau').scrollBy(0, -10); });
    pb.push(egal(true, await o.p.evaluate(() => { const b = document.querySelector('.pc-barre .pc-fermer').getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!e && !!e.closest('.pc-barre'); }), 'carte : sous la barre fixe (la croix reste au-dessus)'));
    await o.p.hover(P + '.lg-cartes[data-r="logement"] .lg-carte:nth-child(2)');
    pb.push(egal(1, await o.p.locator(P + '.lg-pin.is-allume').count(), 'survol d\'un logement : son repère s\'allume'));
    // 4 bis. Carte : un bandeau discret (110 px, inerte, légende) ; un toucher l'agrandit en plein écran, avec la liste des logements ; la croix ou Échap le ferme.
    pb.push(egal([110, true, 0, 'Départ et logements · Agrandir'], await o.p.evaluate(() => { const z = document.querySelector('#logistique .lg-plan');
      return [Math.round(z.getBoundingClientRect().height), !!z.querySelector('.lg-plan-leg'), z.querySelectorAll('.leaflet-control-zoom').length, z.querySelector('.lg-plan-leg').textContent]; }), 'carte : bandeau de 110 px, sans boutons de zoom, avec sa légende'));
    await o.p.click(P + '.lg-plan .lg-pin.is-course', { force: true }); await o.p.waitForSelector(P + '.lg-plan.is-pleine');
    pb.push(egal([true, 1, 2, true], await o.p.evaluate(() => { const z = document.querySelector('#logistique .lg-plan'), r = z.getBoundingClientRect();
      return [r.width >= innerWidth - 1 && r.height >= innerHeight - 20, z.querySelectorAll('.leaflet-control-zoom').length, z.querySelectorAll('.lg-plan-l').length, !!z.querySelector('[data-lg-plan-x]')]; }),
      'carte : un toucher l\'ouvre en plein écran, avec le zoom, la liste des deux logements et la croix'));
    await o.p.click(P + '.lg-plan-l:nth-child(1)'); await o.p.waitForTimeout(150);
    pb.push(egal(1, await o.p.locator(P + '.lg-plan .lg-pin.is-allume').count(), 'plein écran : toucher un logement de la liste allume son repère'));
    await o.p.keyboard.press('Escape'); await o.p.waitForTimeout(150);
    pb.push(egal([0, 1], [await o.p.locator(P + '.lg-plan.is-pleine').count(), await o.p.locator('.mc-panneau').count()], 'Échap ferme le plein écran de la carte, pas la page de la course'));
    // 5. Confirmer un logement : « Passer les autres … en Non retenu ? » ; « Les garder » : l'option reste, en tirets.
    await o.p.click(P + '.lg-cartes[data-r="logement"] .lg-carte:nth-child(1) [data-ed="deplier"]');
    await o.p.selectOption(P + '.lg-carte.is-ouverte [data-ed-sel="statut"]', 'confirme');
    pb.push(egal('Passer les autres logements en option en Non retenu ?', await repondre(o.p, false), 'confirmer : la question des autres options'));
    await o.p.click(P + '.lg-carte.is-ouverte [data-ed="enregistrer"]'); await pause();
    pb.push(egal([['confirme', 'option'], 'Total 238 €', 1], [db.logements.map(l => l.statut), await attr(o.p), await o.p.locator(P + '.lg-cartes[data-r="logement"] .lg-carte.is-option').count()], 'garder les options : confirmé + option en tirets ; total 238 €'));
    // 6. Annuler une carte dépliée : rien ne change.
    await o.p.click(P + '.lg-cartes[data-r="logement"] .lg-carte:nth-child(2) [data-ed="deplier"]');
    await ouverte(o.p, P).locator('[data-f="prix"]').fill('999');
    await ouverte(o.p, P).locator('[data-ed="annuler"]').click();
    pb.push(egal([95, 0], [db.logements[1].prix, await o.p.locator(P + '.lg-carte.is-ouverte').count()], 'Annuler : la carte se replie, rien n\'est enregistré'));

    // 7. Matos sur la page : autocomplétion, une ligne (case, nom, crayon, poubelle) ; le crayon ouvre ses réglages.
    const mat = P + '.lg-auto-matos input';
    // « Ranger dans » et « Imposé » : absents tant que le champ d'ajout n'est pas touché ; alors au-dessus de lui, sans qu'il bouge ; valent pour les articles ajoutés ensuite.
    await o.p.locator(mat).scrollIntoViewIfNeeded();
    const cache = !(await o.p.locator(P + '.lg-ranger').isVisible()), yMat = (await o.p.locator(mat).boundingBox()).y;
    await o.p.click(mat);
    pb.push(egal([true, true, true], [cache, await o.p.locator(P + '.lg-ranger').isVisible(), Math.abs((await o.p.locator(mat).boundingBox()).y - yMat) <= 2], 'matos : « Ranger dans » et « Imposé » n\'apparaissent qu\'au toucher du champ, qui reste à sa place'));
    pb.push(egal(['En course', 'Avant-après', 'Autres'], await texte(o.p, P + '.lg-ranger .mrt-pastille'), 'matos : « Ranger dans » au-dessus du champ'));
    await o.p.click(P + '.lg-ranger [data-ed="ranger"][data-v="en_course"]'); await o.p.check(P + '[data-ed-coche="impose-ajout"]');
    await o.p.locator(mat).pressSequentially('fron'); await attendreListe(o.p, P + '.lg-auto-matos .lg-auto-liste', '« fron »');
    pb.push(egal(['Frontale|déjà dans ton matériel', 'Ajouter « fron » comme nouvel article|Entrée'], await o.p.$$eval(P + '.lg-auto-matos .lg-auto-l', l => l.map(x => x.querySelector('span').textContent + '|' + x.querySelector('small').textContent)), 'matos : autocomplétion sur le catalogue'));
    await o.p.locator(mat).press('Enter'); await pause();
    pb.push(egal([true, 'en_course'], [(db.course_materiel.find(m => m.article === 'art-1') || {}).impose, db.materiel_catalogue[0].groupe], 'matos : ajouté dans le groupe choisi, imposé'));
    await o.p.click(P + '.lg-ranger [data-ed="ranger"][data-v="autres"]'); await o.p.uncheck(P + '[data-ed-coche="impose-ajout"]');
    await o.p.locator(mat).pressSequentially('Gants'); await attendreListe(o.p, P + '.lg-auto-matos .lg-auto-liste', '« Gants »'); await o.p.locator(mat).press('Enter'); await pause();
    const gants = (db.materiel_catalogue.find(a => a.nom === 'Gants') || {}).id;
    pb.push(egal([['art-1', gants], 0, 2, 0], [db.course_materiel.map(m => m.article), await o.p.locator(P + '.lg-art .mrt-rond').count(), await o.p.locator(P + '.lg-art-ouvrir').count(), await o.p.locator(P + '[name="impose"]').count()],
      'matos : ajoutés aussitôt ; plus de crayon ni de poubelle par ligne, toucher le nom ouvre la feuille'));
    // Petite feuille d'un article : groupe, Imposé, équipement, puis « Enregistrer » ; la liste reste derrière.
    await o.p.click(P + '[data-article="art-1"] .lg-art-ouvrir'); await o.p.waitForSelector('.lg-feuille form');
    pb.push(egal(['Modifier l\'article', 'Frontale', 1, 1], [await o.p.textContent('.lg-feuille-t'), await o.p.inputValue('.lg-feuille [name="nom"]'), await o.p.locator('.lg-feuille .is-principal').count(), await o.p.locator('.lg-feuille .is-danger').count()],
      'feuille de l\'article : titre, nom, un seul « Enregistrer », « Retirer de la course » seul en bas'));
    await o.p.click('.lg-feuille [data-ed="groupe"][data-v="en_course"]');
    await o.p.check('.lg-feuille [name="impose"]');
    await o.p.selectOption('.lg-feuille [name="equipement"]', 'eq-fr');
    await o.p.click('.lg-feuille [type="submit"]'); await o.p.waitForSelector('.lg-feuille', { state: 'detached' }); await pause();
    await o.p.click(P + '[data-article="' + gants + '"] .lg-art-ouvrir'); await o.p.waitForSelector('.lg-feuille form');
    await o.p.fill('.lg-feuille [name="nom"]', 'Gants chauds'); await o.p.click('.lg-feuille [type="submit"]'); await pause();
    pb.push(egal(['en_course', ['art-1', true, 'eq-fr'], 'Gants chauds'], [db.materiel_catalogue[0].groupe, (m => [m.article, m.impose, m.equipement])(db.course_materiel[0]), (db.materiel_catalogue.find(a => a.id === gants) || {}).nom],
      'matos : groupe, imposé, équipement et nom enregistrés depuis la feuille'));
    // Échap ferme la feuille seule, la page de la course reste ouverte.
    await o.p.click(P + '[data-article="' + gants + '"] .lg-art-ouvrir'); await o.p.waitForSelector('.lg-feuille form');
    await o.p.keyboard.press('Escape'); await pause();
    pb.push(egal([0, true], [await o.p.locator('.lg-feuille').count(), await o.p.locator('#logistique').count() > 0], 'Échap ferme la feuille, la course reste ouverte'));
    // Retirer de la course : confirmation, gardé au catalogue.
    await o.p.click(P + '[data-article="' + gants + '"] .lg-art-ouvrir'); await o.p.waitForSelector('.lg-feuille form');
    await o.p.click('.lg-feuille [data-art-retirer]'); await o.p.waitForSelector('.mrt-dialogue-cadre'); await o.p.click('.mrt-dialogue-cadre [data-r="oui"]'); await pause();
    await o.p.check(P + '[data-article="art-1"] [data-ed-coche="pris"]'); await pause();
    pb.push(egal([[['art-1', true]], true, 'Matériel 1 sur 1 pris'], [db.course_materiel.map(m => [m.article, m.pris]), db.materiel_catalogue.some(a => a.id === gants), (await texte(o.p, P + '.lg-matos-t'))[0].replace('Jour J', '').trim()],
      'matos : « Retirer de la course » après confirmation (gardé au catalogue) ; case Pris enregistrée'));
    pb.push(egal(['En course', ['FrontaleImposéPetzl Actik']], [(await texte(o.p, P + '.lg-cat'))[0], await texte(o.p, P + '.lg-art')], 'matos : la ligne montre Imposé et l\'équipement'));
    await o.p.click(P + '[data-ed="jour-j"]');
    pb.push(egal([true, '1 sur 1 pris'], [await o.p.evaluate(() => document.querySelector('.lg-jourj .lg-art').getBoundingClientRect().height >= 44), (await texte(o.p, '.lg-jourj .lg-compte'))[0]], 'jour J : grandes lignes, compteur'));
    await o.p.click('.lg-jourj [data-jj="fermer"]');
    pb.push(egal([], o.erreurs, 'Logistique, page : erreurs JavaScript'));
    if (CAPTURES) {
      await o.p.setViewportSize({ width: 1200, height: 4000 }); await o.p.waitForTimeout(600);
      await o.p.locator('#logistique').screenshot({ path: path.join(DOSSIER, 'captures', 'logistique-course.png') });
      await o.p.setViewportSize({ width: 1200, height: 900 });
    }

    // 8. Crayon de la page (C5) : la fiche s'ouvre sur la zone regardée (Logistique), le même bloc.
    await o.p.locator(P + '.lg-rub-titre').first().scrollIntoViewIfNeeded();
    await toutModifier(o.p); await o.p.waitForSelector('.fc-fiche'); await o.p.waitForSelector(Z + '.lg-cartes .lg-carte');
    pb.push(egal(['true', ['Logement', 'Transport', 'Matériel 1 sur 1 pris'], 'Notes complémentaires'], [await o.p.getAttribute('.fc-bloc-titre[data-bloc="logistique"]', 'aria-expanded'), await texte(o.p, Z + '.lg-rub-titre'),
      (await o.p.textContent('.fc-champ:has([data-k="logistique"]) label')).trim()], 'crayon : la fiche s\'ouvre sur Logistique ; mêmes titres ; « Notes complémentaires »'));
    pb.push(egal(1, await o.p.locator('.fc-fiche .mrt-btn.is-principal').count(), 'fiche : un seul bouton principal (Enregistrer de la fiche)'));
    // 9. Fiche : deux transports en option, confirmer l'avion et passer l'autre en Non retenu ; voiture sans heures ; tout part avec la fiche.
    await o.p.click(Z + '.lg-cartes[data-r="trajet"] [data-ed="ajouter"]');
    const tr = () => o.p.locator(Z + '.lg-cartes[data-r="trajet"] .lg-carte.is-ouverte').nth(0);
    await tr().locator('[data-ed-sel="type"]').selectOption('avion');
    pb.push(egal(['Mode', 'Aller-retour', 'État'], await tr().locator('.lg-reglages .lg-reglage').evaluateAll(l => l.map(x => x.textContent.replace(/(Train|Avion|Voiture|Bus|Autre|Option|Confirmé|Non retenu)/g, '').trim())), 'transport : Mode, Aller-retour et État sur une ligne'));
    await tr().locator('[data-f="lieu_depart"]').fill('Aéroport de Lyon'); await tr().locator('[data-f="lieu_arrivee"]').fill('Aéroport de Nice');
    await tr().locator('[data-f="depart:d"]').fill('2027-03-06'); await tr().locator('[data-f="depart:h"]').fill('08:12');
    await tr().locator('[data-ed-coche="ar"]').check();
    pb.push(egal(['Aéroport de Nice', 'Aéroport de Lyon', 'Prix de l\'aller-retour (€)'], [await tr().locator('[data-f="retour_lieu_depart"]').inputValue(), await tr().locator('[data-f="retour_lieu_arrivee"]').inputValue(),
      (await tr().locator('.lg-grille .lg-champ label').first().textContent()).trim()], 'aller-retour : retour présaisi à l\'envers, un seul prix'));
    await tr().locator('[data-f="retour_depart:d"]').fill('2027-03-08'); await tr().locator('[data-f="retour_depart:h"]').fill('18:00');
    await tr().locator('[data-f="prix"]').fill('100');
    await o.p.click(Z + '.lg-cartes[data-r="trajet"] [data-ed="ajouter"]');
    const tr2 = () => o.p.locator(Z + '.lg-cartes[data-r="trajet"] .lg-carte.is-ouverte').nth(1);
    await tr2().locator('[data-ed-sel="type"]').selectOption('voiture');
    pb.push(egal([0, 2], [await tr2().locator('input[type="date"], input[type="time"]').count(), await tr2().locator('[data-f="lieu_depart"], [data-f="lieu_arrivee"]').count()], 'voiture : De, À et prix, sans heures'));
    await tr2().locator('[data-f="lieu_depart"]').fill('Lyon'); await tr2().locator('[data-f="prix"]').fill('70');
    await tr().locator('[data-ed-sel="statut"]').selectOption('confirme');
    pb.push(egal('Passer les autres transports en option en Non retenu ?', await repondre(o.p, true), 'confirmer un transport : la question des autres options'));
    await o.p.click('.fc-fiche .fc-plein'); await o.p.waitForSelector('.fc-fiche', { state: 'detached' }); await pause(); await pause();
    pb.push(egal([['avion', true, 'confirme', 'Aéroport de Nice', 100], ['voiture', false, 'non_retenu', null, 70]], db.trajets.map(t => [t.type, t.prix_aller_retour, t.statut, t.retour_lieu_depart, t.prix]), 'fiche : transports enregistrés, l\'autre option passée en Non retenu'));

    // 10. Page : le non retenu n'apparaît pas ; total, détail, lignes, menu d'itinéraires.
    await volet(o.p, 'logistique'); await o.p.waitForSelector(P + '.lg-cartes[data-r="trajet"] .lg-carte'); await pause();
    pb.push(egal(['Total 338 €', 1], [await attr(o.p), await o.p.locator(P + '.lg-cartes[data-r="trajet"] .lg-carte').count()], 'page : total 338 € ; le transport non retenu n\'apparaît pas'));
    await o.p.click(P + '[data-ed="detail"]');
    pb.push(egal(['Dossard 58 €', 'Logement 180 €', 'Transport 100 €', 'En option : 95 €'], await texte(o.p, P + '.lg-detail span'), 'détail du total, options à part'));
    pb.push(egal([['Aller : Aéroport de Lyon 8 h 12 Aéroport de Nice, sam. 6 mars', 'Retour : Aéroport de Nice 18 h Aéroport de Lyon, lun. 8 mars'], 2],
      [await texte(o.p, P + '.lg-cartes[data-r="trajet"] .lg-bas'), await o.p.locator(P + '.lg-cartes[data-r="trajet"] .lg-bas .mrt-ico').count()], 'aller-retour : aller et retour, flèches dessinées'));
    pb.push(egal(['12 Rue des Crêtes, 42000 Mont-Clair', 'à 1 km du départ', 'Arrivée : ven. 5 mars · 17 h', 'Départ : dim. 7 mars · 10 h'],
      await texte(o.p, P + '.lg-cartes[data-r="logement"] .lg-carte:nth-child(1) .lg-adr > .mrt-lien, ' + P + '.lg-cartes[data-r="logement"] .lg-carte:nth-child(1) .lg-bas > span:not(.lg-adr)'), 'logement : adresse cliquable, distance, arrivée et départ'));
    await o.p.click(P + '.lg-adr > .mrt-lien >> nth=0');
    pb.push(egal(['Google Maps', 'Waze', 'OpenStreetMap'], await o.p.$$eval('.lg-adr .mrt-menu:not([hidden]) .mrt-menu-l', l => l.map(a => a.textContent)), 'adresse : menu d\'itinéraires'));
    await o.p.click(P + '.lg-rub-titre >> nth=0');
    pb.push(egal(true, await o.p.evaluate(() => [...document.querySelectorAll('.lg-adr .mrt-menu')].every(m => m.hidden)), 'adresse : un toucher ailleurs referme le menu'));
    // 11. Fiche : le non retenu, seulement là.
    await fiche(o.p);
    pb.push(egal(['Non retenus (1)'], await texte(o.p, Z + '.lg-replie'), 'fiche : les non retenus, regroupés'));
    if (CAPTURES) {
      await o.p.setViewportSize({ width: 1200, height: 6000 }); await o.p.waitForTimeout(400);
      await o.p.locator('.fc-logistique').screenshot({ path: path.join(DOSSIER, 'captures', 'logistique-fiche.png') });
      await o.p.setViewportSize({ width: 1200, height: 900 });
    }
    pb.push(egal([], o.erreurs, 'Logistique, fiche : erreurs JavaScript'));
    await o.ctx.close();

    // 11 bis. Départ sans coordonnées (Trail du Lac, lieu Mont-Clair) : cherchées d'après le lieu, le drapeau sur la carte.
    o = await ouvrirLogistique(nav, 'course.html?id=' + id(1), 1200, db, {}, PARIS);
    await simuler(o.ctx); await o.p.reload(); await o.p.waitForSelector('.mc-panneau .pc-barre'); await pause();
    await volet(o.p, 'logistique'); await o.p.waitForSelector(P + '.lg-pin.is-course');
    pb.push(egal([true, 1], [demandes.some(d => d[0] === 'Mont-Clair' && d[1] === null), await o.p.locator(P + '.lg-pin.is-course').count()], 'départ sans coordonnées : cherchées d\'après le lieu, drapeau sur la carte'));
    await o.ctx.close();

    // 12. En un coup d'œil : « Ta course approche », 5 jours avant la course (Trail du Lac, 15 nov.).
    const LAC = id(1);
    db.logements.push({ id: 'lg-lac', utilisateur: moi, course: LAC, nom: 'Chalet du Lac', statut: 'confirme', arrivee: '2026-11-14T18:00:00', prix: 60 });
    db.course_materiel.push({ utilisateur: moi, course: LAC, article: 'art-2', impose: false, pris: false, equipement: null });
    const j5 = { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-10T10:00:00+01:00') };
    o = await ouvrir(nav, 'index.html', 1200, db, {}, j5);
    await o.p.waitForSelector('.lg-approche .lg-approche-b');
    pb.push(egal(['Ta course approche', ['Logement : Chalet du Lac · arrivée sam. 14 nov. · 18 h'], 'Matériel : 0 sur 1 pris'], [(await o.p.textContent('[data-bloc="prochaine"] .ac-titre span')).trim(), await texte(o.p, '.lg-approche-l'), (await o.p.textContent('.lg-approche-b span')).trim()],
      'En un coup d\'œil à J-5 : « Ta course approche », logement et matos'));
    await o.p.click('.lg-approche [data-lg-act="jour-j"]');
    pb.push(egal(1, await o.p.locator('.lg-jourj').count(), 'En un coup d\'œil : « Jour J » ouvre la liste'));
    await o.ctx.close();
    o = await ouvrir(nav, 'index.html', 1200, db, {}, PARIS);
    pb.push(egal(['Prochaine course', 0], [(await o.p.textContent('[data-bloc="prochaine"] .ac-titre span')).trim(), await o.p.locator('.lg-approche').count()], 'En un coup d\'œil, 26 jours avant : rien de la logistique'));
    await o.ctx.close();

    // Téléphone : la fiche, bloc Logistique ouvert, sans débordement.
    o = await ouvrirLogistique(nav, 'course.html?id=' + GORGES, 390, db, {}, PARIS);
    await simuler(o.ctx);
    await o.p.waitForSelector(P + '.lg-cartes .lg-carte'); await o.p.click(P + '.lg-cartes[data-r="logement"] [data-ed="deplier"] >> nth=0');
    pb.push(egal([false, []], await o.p.evaluate(() => [document.documentElement.scrollWidth > innerWidth, [...document.querySelectorAll('#logistique *:not(.lg-plan *)')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName).slice(0, 5)]), 'téléphone : page, carte dépliée, sans débordement'));
    await o.p.click(P + '[data-ed="annuler"]');
    await fiche(o.p); await o.p.click(Z + '.lg-cartes[data-r="trajet"] [data-ed="ajouter"]'); await o.p.click(Z + '.lg-cartes[data-r="logement"] [data-ed="deplier"] >> nth=0');
    pb.push(egal([false, []], await o.p.evaluate(() => [document.documentElement.scrollWidth > innerWidth, [...document.querySelectorAll('.fc-logistique *:not(.lg-plan *)')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName).slice(0, 5)]), 'téléphone : fiche sans débordement'));
    await o.ctx.close();

    // Mon matériel (Mon profil) : section repliée d'office, le nombre d'équipements dans son titre ; ouverte par l'adresse (#materiel).
    o = await ouvrir(nav, 'profil.html', 1200, db, {}, PARIS);
    await o.p.waitForFunction(() => /2 équipements/.test((document.querySelector('#materiel [data-mm-compte]') || {}).textContent || ''));
    pb.push(egal([false, '2 équipements', 'Mon matériel'], await o.p.evaluate(() => [document.querySelector('#materiel details').open, document.querySelector('#materiel [data-mm-compte]').textContent,
      document.querySelector('.mp-cadre > section:nth-last-child(2) summary .mp-sec-t').textContent.trim()]), 'Mon matériel : avant Mes données, replié d\'office, le nombre d\'équipements au titre'));
    await o.ctx.close();
    // Kilomètres seulement pour les chaussures ; ajout.
    o = await ouvrir(nav, 'profil.html#materiel', 1200, db, {}, PARIS);
    await o.p.waitForSelector('#materiel .st-connexion'); await pause();
    pb.push(egal(['Salomon Speedcross (les rouges)Chaussures · départ 120 km · limite 800 km', 'Petzl ActikFrontale'], (await texte(o.p, '#materiel .st-connexion span')).filter(Boolean).slice(0, 2), 'Mon matériel : kilomètres sur les chaussures seulement'));
    pb.push(egal([0, true, 'Équipement'], await o.p.evaluate(() => [document.querySelectorAll('#materiel .mrt-rond').length, [...document.querySelectorAll('#materiel .lg-eq-l')].every(l => l.dataset.mmAct === 'modifier'), document.querySelector('#materiel [data-mm-act="ajouter"]').textContent]),
      'Mon matériel : plus de crayon, toucher la ligne ouvre la feuille'));
    await o.p.click('#materiel .lg-eq-l'); await o.p.waitForSelector('.lg-feuille form');
    pb.push(egal(['Modifier l\'équipement', 'Salomon'], [await o.p.textContent('.lg-feuille-t'), await o.p.inputValue('.lg-feuille [name="marque"]')], 'Mon matériel : la feuille d\'un équipement, remplie'));
    await o.p.click('.lg-feuille [data-feuille-fermer]'); await o.p.waitForSelector('.lg-feuille', { state: 'detached' });
    await o.p.click('[data-mm-act="ajouter"]'); await o.p.waitForSelector('.lg-feuille form');
    await o.p.selectOption('.lg-feuille [name="type"]', 'batons');
    pb.push(egal(true, await o.p.evaluate(() => [...document.querySelectorAll('.lg-feuille .lg-km')].every(x => x.hidden)), 'Mon matériel : pas de kilomètres pour des bâtons'));
    await o.p.fill('.lg-feuille [name="marque"]', 'Leki'); await o.p.fill('.lg-feuille [name="modele"]', 'Micro Vario');
    await o.p.click('.lg-feuille [type="submit"]'); await pause();
    pb.push(egal(['batons', 'Leki', 0, 0], (({ type, marque, km_depart }) => [type, marque, km_depart])(db.equipements[2] || {}).concat(await o.p.locator('.lg-feuille').count()), 'Mon matériel : un équipement ajouté depuis la feuille, qui se ferme'));
    pb.push(egal('3 équipements', await o.p.textContent('#materiel [data-mm-compte]'), 'Mon matériel : le titre compte le nouvel équipement'));
    pb.push(egal([], o.erreurs, 'Mon matériel : erreurs JavaScript'));
    await o.ctx.close();

    // Partage en lecture seule : jamais de Logistique.
    const autre = '00000000-0000-0000-0000-00000000000b', COURSE_AUTRE = id(98);
    const d2 = JSON.parse(JSON.stringify(db));
    d2.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    d2.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
    d2.courses.push(Object.assign({}, d2.courses.find(c => c.id === GORGES), { id: COURSE_AUTRE, utilisateur: autre, course: 'Course partagée' }));
    o = await ouvrir(nav, 'course.html?id=' + COURSE_AUTRE, 1200, d2, { 'mrt-vue': autre }, PARIS);
    pb.push(egal([1, 0], [await o.p.locator('.pc-titre').count(), await o.p.locator('#logistique').count()], 'site partagé : la course s\'affiche sans Logistique'));
    await o.ctx.close();
    return pb;
  },
};
