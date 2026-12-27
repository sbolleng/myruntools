// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { ouvrir, ouvrirZone, jeuObjectif, egal, pause } = require('../commun.js');

// Météo (module-objectif-specification.md, § 5.4, jeu d'essai « Météo ») : Open-Meteo simulé (commun.js, meteoSimulee).
// Trail du Lac (15 nov. 2026, 9 h, objectif 02:45:00) : coordonnées et tracé (départ à 900 m, point le plus haut à 1 450 m).
const TRACE = '<?xml version="1.0"?><gpx version="1.1" creator="essai"><trk><trkseg>' +
  [[45.0, 6.0, 900], [45.01, 6.0, 1100], [45.02, 6.01, 1450], [45.01, 6.02, 1200], [45.0, 6.0, 900]].map(p => '<trkpt lat="' + p[0] + '" lon="' + p[1] + '"><ele>' + p[2] + '</ele></trkpt>').join('') +
  '</trkseg></trk></gpx>';
const quand = iso => ({ fuseau: 'Europe/Paris', maintenant: new Date(iso) });
// Texte d'une ligne : chaque icône lue par son nom entre crochets, chaque valeur séparée d'une espace.
const lu = sel => p => p.evaluate(s => [...document.querySelectorAll(s)].map(x => { const c = x.cloneNode(true); c.querySelectorAll('svg').forEach(v => v.replaceWith('[' + (v.getAttribute('aria-label') || '') + ']')); c.querySelectorAll('.mt-v, .mt-lib').forEach(v => v.append(' '));
  return c.textContent.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim(); }), sel);
const texte = lu('.mt-meteo p'), heures = lu('.mt-heures li');

module.exports = {
  async meteo(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const lac = db.courses.find(c => c.id === id(1));
    Object.assign(lac, { latitude: 45.0, longitude: 6.0, gpx: lac.utilisateur + '/lac.gpx' });
    db.fichiers = Object.assign({}, db.fichiers, { ['traces/' + lac.gpx]: TRACE });
    const jeu = () => { const d = JSON.parse(JSON.stringify(db)); d.meteo = { appels: [] }; return d; };

    // Le 20 oct. (26 j) : pas de tuile sur En un coup d'œil (avant J-15), aucun appel ; sur la page de la course, « D'habitude » seul, au départ
    // et au sommet ; un second affichage n'interroge plus les archives.
    let d = jeu();
    let { p, ctx, erreurs } = await ouvrir(nav, 'index.html', 390, d, {}, quand('2026-10-20T10:00:00+02:00'));
    await p.waitForSelector('.ac-course');
    pb.push(egal([0, 0], [await p.locator('.mt-meteo').count(), d.meteo.appels.length], '26 jours avant : pas de tuile météo sur En un coup d\'œil (à partir de J-15), aucun appel'));
    await ctx.close();
    d = jeu();
    ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + id(1), 390, d, {}, quand('2026-10-20T10:00:00+02:00')));
    await p.waitForSelector('.pc .mt-meteo .mt-l');
    pb.push(egal([['D\'habitude 1° à 9° [Pluie]3 jours sur 10 [Vent]15 km/h', 'Au sommet (1 450 m) −5° à 3°'], 0], [await lu('.pc .mt-meteo p')(p), await p.locator('.mt-titre').count()],
      '26 jours avant, page de la course : « D\'habitude » seul (pas de prévision avant J-15), « Au sommet » dessous, sans titre'));
    pb.push(egal([20, 0], [d.meteo.appels.filter(u => /archive/.test(u)).length, d.meteo.appels.filter(u => /forecast/.test(u)).length], 'archives : 10 années, au départ et au sommet ; aucune prévision'));
    const garde = await p.evaluate(() => localStorage.getItem('mrt-meteo-hab'));
    await ctx.close();
    d = jeu();
    ({ p, ctx } = await ouvrir(nav, 'course.html?id=' + id(1), 390, d, { 'mrt-meteo-hab': garde, 'mrt-meteo-sommet': JSON.stringify({ [lac.gpx]: { lat: 45.02, lon: 6.01, alt: 1450 } }) }, quand('2026-10-20T10:00:00+02:00')));
    await p.waitForSelector('.pc .mt-meteo .mt-l');
    pb.push(egal(0, d.meteo.appels.length, 'second affichage : « D\'habitude » et le sommet gardés sur l\'appareil, rien n\'est redemandé'));
    pb.push(egal([], erreurs, 'météo : erreurs JavaScript'));
    await ctx.close();

    // Le 31 oct. (15 j) : « Prévue » apparaît, avec sa tendance ; la pluie est la plus forte entre 9 h et 11 h 45 (40 %, pas les 90 % de midi).
    d = jeu();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, d, {}, quand('2026-10-31T10:00:00+01:00')));
    await p.waitForSelector('.mt-meteo .mt-fiab');
    pb.push(egal([['[Couvert]4° ressenti 0° [Pluie]40 % [Vent]20 km/h rafales 45', 'Au sommet 1 450 m −3° [Vent]45 km/h', 'Tendance à 15 jours, encore incertaine'], 0,
      'https://www.meteoblue.com/fr/meteo/semaine/45.000N6.000E'], [await texte(p), d.meteo.appels.filter(u => /archive/.test(u)).length, await p.getAttribute('.mt-meteo .mt-tuile', 'href')],
      '15 jours avant : la prévision remplace « D\'habitude » (aucune archive lue), sans le mot « Prévue » sur la carte, icônes à la place des mots, pluie la plus forte sur la durée prévue, tendance ; toute la tuile mène aux prévisions détaillées'));
    pb.push(egal([0, 1], [await p.locator('.ac-course .mt-rond').count(), await p.locator('.ac-course .mt-grand .mt-ciel').count()], 'carte : plus de rond ; le ciel et la température en grand'));
    // Tuile (design, § 9) : sous les chiffres de la carte ; libellés dans une colonne commune ; valeurs alignées sur un même bord ;
    // un seul écart de 0,3 rem entre deux lignes.
    pb.push(egal({ sousChiffres: true, police: 'Space Grotesk', aligne: true, ecarts: [5, 5] }, await p.evaluate(() => {
      const m = document.querySelector('.ac-course .mt-meteo'), v = [...m.querySelectorAll('.mt-vals')].map(e => Math.round(e.getBoundingClientRect().left));
      const l = [...m.querySelectorAll('.mt-cols > *')].map(e => e.getBoundingClientRect());
      return { sousChiffres: m.previousElementSibling.classList.contains('ac-course-lignes'), police: getComputedStyle(m.querySelector('.mt-lib')).fontFamily.split(',')[0].replace(/"/g, ''),
        aligne: v.length === 2 && v[0] === v[1], ecarts: l.slice(1).map((b, i) => Math.round(b.top - l[i].bottom)) };
    }), 'tuile : sous les lignes à libellé, libellés en colonne, valeurs alignées, un seul écart entre les lignes'));
    await ctx.close();
    // Le 30 oct. (16 j) : pas encore de tuile.
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, jeu(), {}, quand('2026-10-30T10:00:00+01:00')));
    await p.waitForSelector('.ac-course');
    pb.push(egal(0, await p.locator('.mt-meteo').count(), '16 jours avant : pas de tuile'));
    await ctx.close();
    // Le 9 nov. (6 j) : « Prévision du … » ; le 14 nov. : « Mise à jour à … ».
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, jeu(), {}, quand('2026-11-09T10:00:00+01:00')));
    await p.waitForSelector('.mt-meteo .mt-l');
    pb.push(egal([0, 0], [await p.locator('.mt-meteo .mt-fiab').count(), await p.locator('.mt-meteo p:has-text("habitude")').count()], '6 jours avant : ni horodatage ni « D\'habitude »'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, jeu(), { 'mrt-jourj': id(1) + '|2026-11-14' }, quand('2026-11-14T07:40:00+01:00')));
    await p.waitForSelector('.mt-meteo .mt-l');
    pb.push(egal([0, 0], [await p.locator('.mt-meteo .mt-fiab').count(), await p.locator('.mt-meteo p:has-text("habitude")').count()], 'la veille : la prévision seule, sans horodatage'));
    await ctx.close();

    // Fiche de la course, le 9 nov. : case « Météo », sans titre ; « Heure par heure » repliée (9 h, 10 h, 11 h), en dernier.
    ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + id(1), 390, jeu(), {}, quand('2026-11-09T10:00:00+01:00')));
    await p.waitForSelector('.pc .mt-meteo .mt-l');
    const libs = await p.evaluate(() => [...document.querySelectorAll('#course .pc-lib')].map(x => x.textContent.trim()));
    pb.push(egal([true, true, 0, false, ['9 h [Couvert]4° [Pluie]10 % [Vent]20 km/h', '10 h [Couvert]4° [Pluie]40 % [Vent]20 km/h', '11 h [Couvert]4° [Pluie]10 % [Vent]20 km/h'], 1],
      [libs.includes('Météo'), libs.indexOf('Météo') === libs.indexOf('À propos') - 1, await p.locator('.pc .mt-titre').count(), await p.evaluate(() => document.querySelector('.mt-heures').open),
        await heures(p), await p.locator('.pc .mt-rond').count()],
      'fiche : la case « Météo » juste avant « À propos », sans titre ; « Heure par heure » repliée, une ligne par heure de la course'));
    pb.push(egal([['Au sommet (1 450 m) −3° [Vent]45 km/h'], true, true], [await lu('.pc p.mt-sommet')(p),
      await p.evaluate(() => /^Prévue/.test(document.querySelector('.pc .mt-sommet').previousElementSibling.textContent)),
      await p.evaluate(() => document.querySelector('.pc .mt-meteo').lastElementChild.classList.contains('mt-heures'))],
      'fiche : « Au sommet » juste sous la prévision, « Heure par heure » en dernier'));
    // Un seul interligne entre les lignes de la météo (0,3 rem), « Heure par heure » compris ; la ligne n'est pas grandie par le rond des prévisions.
    pb.push(egal([true, true], await p.evaluate(() => {
      const r = [...document.querySelectorAll('.pc .mt-l'), document.querySelector('.pc .mt-heures')].map(e => e.getBoundingClientRect());
      const ecarts = r.slice(1).map((b, i) => Math.round(b.top - r[i].bottom));
      const ligne = document.querySelector('.pc .mt-meteo').closest('.pc-case').querySelector('.mt-meteo').getBoundingClientRect(), fin = r[r.length - 1].bottom;
      return [ecarts.every(e => Math.abs(e - ecarts[0]) <= 1), Math.abs(ligne.bottom - fin) <= 1];
    }), 'fiche : même interligne entre toutes les lignes de la météo, et la ligne s\'arrête à « Heure par heure »'));
    await p.click('.mt-heures summary');
    pb.push(egal([true, true, []], [await p.evaluate(() => document.querySelector('.mt-heures').open), await p.evaluate(() => [...document.querySelectorAll('.mt-heures li')].every(l => l.getBoundingClientRect().height < 30)), erreurs],
      'fiche : un toucher déplie l\'heure par heure, une ligne par heure sur téléphone ; pas d\'erreur'));
    await ctx.close();

    // Service en erreur : « Météo indisponible pour l'instant », « D'habitude » gardé reste affiché.
    d = jeu(); d.meteo.erreur = true;
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, d, { 'mrt-meteo-hab': garde }, quand('2026-11-09T10:00:00+01:00')));
    await p.waitForSelector('.mt-meteo .mt-fiab');
    const e = await texte(p);
    pb.push(egal([true, 'Météo indisponible pour l\'instant'], [e.some(x => /^D'habitude/.test(x)), e.pop()], 'service en erreur : « Météo indisponible pour l\'instant », « D\'habitude » gardé reste'));
    await ctx.close();

    // Sans coordonnées (Corrida de Noël, prochaine course une fois le Trail du Lac couru) : aucune ligne météo.
    d = jeu(); d.courses.find(c => c.id === id(1)).etat = 'courue';
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, d, {}, quand('2026-11-20T10:00:00+01:00')));
    await p.waitForSelector('.ac-course');
    pb.push(egal([0, 0], [await p.locator('.mt-meteo').count(), d.meteo.appels.length], 'course sans coordonnées : pas de météo, aucun appel'));
    await ctx.close();
    return pb;
  },

  // Météo dès la ville saisie (§ 5.4) : une course sans coordonnées, mais avec un lieu ; Photon simulé, une position par ville.
  async meteoVille(nav, db0) {
    const pb = [], VILLES = { 'Mont-Clair': [6.0, 45.0], 'Ville-Haute': [4.0, 44.0] };
    const jeu = maj => { const { db, id } = jeuObjectif(db0); if (maj) maj(db, id); Object.assign(db, { persister: true, ecritures: [], meteo: { appels: [] }, villes: [] }); return db; };
    const { id } = jeuObjectif(db0), course = (d, n) => d.courses.find(c => c.id === id(n));
    // La page s'ouvre après la mise en place de Photon : une première page, sans course, puis la bonne.
    const aller = async (page, d, date, stock) => {
      const o = await ouvrir(nav, 'profil.html', 390, d, stock || {}, quand(date));
      await o.ctx.route(/photon\.komoot\.io/, r => {
        const q = new URL(r.request().url()).searchParams.get('q'); d.villes.push(q);
        if (d.photonPanne) return r.fulfill({ status: 503, body: '' });
        r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ features: VILLES[q] ? [{ properties: { name: q, city: q, countrycode: 'FR' }, geometry: { coordinates: VILLES[q] } }] : [] }) });
      });
      d.meteo.appels = [];
      await o.p.goto(new URL(page, o.p.url()).href); await o.p.waitForSelector('html[data-mrt-donnees]');
      return o;
    };
    const positions = d => d.ecritures.filter(e => e.table === 'courses' && 'latitude' in (e.corps || {})).map(e => [e.corps.latitude, e.corps.longitude]);
    const cas = p => p.evaluate(() => [...document.querySelectorAll('#course .pc-lib')].some(x => x.textContent.trim() === 'Météo'));

    // 1. Première ouverture de la page : la météo est là, une seule recherche (la Logistique la partage), la position rangée.
    let d = jeu(), o = await aller('course.html?id=' + id(1), d, '2026-11-09T10:00:00+01:00');
    await o.p.waitForSelector('.pc .mt-meteo .mt-l'); await pause();
    pb.push(egal([true, ['Mont-Clair'], [[45, 6]], 45, true], [/^Prévue/.test((await texte(o.p))[0]), d.villes, positions(d), course(d, 1).latitude, d.meteo.appels.every(u => /latitude=45&longitude=6/.test(u))],
      'page d\'une course sans coordonnées : météo dès la première ouverture, une seule recherche de la ville, position rangée'));
    // 2. Ville changée depuis la page : la météo de la nouvelle ville, sans recharger.
    d.meteo.appels = [];
    await ouvrirZone(o.p, 'epreuve'); await o.p.fill('#fc-lieu', 'Ville-Haute'); await o.p.click('.fc-zone [type="submit"]');
    await o.p.waitForFunction(() => { const r = document.querySelector('.pc .mt-rond'); return r && /44\.000N4\.000E/.test(r.href); }); await pause();
    pb.push(egal([['Mont-Clair', 'Ville-Haute'], 44, true], [d.villes, course(d, 1).latitude, d.meteo.appels.length > 0 && d.meteo.appels.every(u => /latitude=44&longitude=4/.test(u))],
      'ville changée : météo de la nouvelle ville aussitôt, sans recharger'));
    // 3. Ville retirée : plus de case, plus de position.
    await ouvrirZone(o.p, 'epreuve'); await o.p.fill('#fc-lieu', ''); await o.p.click('.fc-zone [type="submit"]');
    await o.p.waitForFunction(() => !document.querySelector('.fc-zone')); await pause();
    pb.push(egal([false, null, 2, []], [await cas(o.p), course(d, 1).latitude, d.villes.length, o.erreurs], 'ville retirée : pas de case Météo, aucune recherche, pas d\'erreur'));
    await o.ctx.close();

    // 4. Ville saisie sur une course qui n'en avait pas.
    d = jeu((x, i) => { x.courses.find(c => c.id === i(1)).lieu = null; });
    o = await aller('course.html?id=' + id(1), d, '2026-11-09T10:00:00+01:00');
    await o.p.waitForSelector('.pc .pc-lib'); await pause();
    const avant = await cas(o.p);
    await ouvrirZone(o.p, 'epreuve'); await o.p.fill('#fc-lieu', 'Mont-Clair'); await o.p.click('.fc-zone [type="submit"]');
    await o.p.waitForSelector('.pc .mt-meteo .mt-l'); await pause();
    pb.push(egal([false, true, ['Mont-Clair'], [45, 6]], [avant, await cas(o.p), d.villes, positions(d).pop()], 'ville saisie : la météo apparaît à l\'enregistrement'));
    await o.ctx.close();

    // 5. En un coup d'œil, à J-6, sans être passé par la page de la course.
    d = jeu(); o = await aller('index.html', d, '2026-11-09T10:00:00+01:00');
    await o.p.waitForSelector('.ac-course .mt-meteo .mt-l'); await pause();
    pb.push(egal([['Mont-Clair'], [[45, 6]], 'https://www.meteoblue.com/fr/meteo/semaine/45.000N6.000E', []], [d.villes, positions(d), await o.p.getAttribute('.ac-course .mt-tuile', 'href'), o.erreurs],
      'En un coup d\'œil : la tuile dès la première visite, position rangée'));
    await o.ctx.close();

    // 5 bis. meteoblue s'ouvre sur la ville : ni l'homonyme lointain, ni l'aéroport ; département retiré ; gardée sur l'appareil, donc cherchée une fois.
    const T = 'https://www.meteoblue.com/fr/meteo/semaine/', TROUVEES = [{ id: 11, name: 'Mont-Clair', latitude: 48, longitude: 2, country: 'France', feature_code: 'PPL' },
      { id: 12, name: 'Mont-Clair Aéroport', latitude: 45, longitude: 6, country: 'France', feature_code: 'AIRP' }, { id: 13, name: 'Mont-Clair-l\'Évêque', latitude: 45.01, longitude: 6.02, country: 'Pays-Bas', feature_code: 'PPLA3' }];
    const lien = (p, sel) => p.waitForFunction(s => document.querySelector(s) && !/\dN\d/.test(document.querySelector(s).href), sel).then(() => p.getAttribute(sel, 'href'));
    d = jeu((x, i) => { Object.assign(x.courses.find(c => c.id === i(1)), { lieu: 'Mont-Clair (62)', latitude: 45, longitude: 6 }); }); d.meteo.villes = { 'Mont-Clair': TROUVEES };
    o = await aller('course.html?id=' + id(1), d, '2026-11-09T10:00:00+01:00');
    const surPage = await lien(o.p, '.pc .mt-rond');
    await o.p.goto(new URL('index.html', o.p.url()).href);
    pb.push(egal([T + 'mont-clair-l-eveque_pays-bas_13', T + 'mont-clair-l-eveque_pays-bas_13', ['Mont-Clair'], []], [surPage, await lien(o.p, '.ac-course .mt-tuile'), d.meteo.recherches, o.erreurs],
      'prévisions détaillées : la page de la ville chez meteoblue, aux deux places, une seule recherche'));
    await o.ctx.close();

    // 6. Ville introuvable, puis service de recherche en panne : ni case, ni tuile, ni erreur, rien de rangé.
    for (const [nom, maj, panne] of [['ville introuvable', (x, i) => { x.courses.find(c => c.id === i(1)).lieu = 'Nulle-Part'; }, false], ['recherche en panne', null, true]]) {
      d = jeu(maj); d.photonPanne = panne;
      o = await aller('course.html?id=' + id(1), d, '2026-11-09T10:00:00+01:00');
      await o.p.waitForFunction(() => document.querySelector('.pc .pc-lib') && !document.querySelector('.mt-meteo')); await pause();
      const page = await cas(o.p);
      await o.p.goto(new URL('index.html', o.p.url()).href);
      await o.p.waitForFunction(() => document.querySelector('.ac-course') && !document.querySelector('.mt-meteo')); await pause();
      pb.push(egal([false, 0, 0, [], []], [page, await o.p.locator('.mt-meteo').count(), d.meteo.appels.length, positions(d), o.erreurs], nom + ' : pas de météo, pas de trou, rien de rangé'));
      await o.ctx.close();
    }

    // 7. Espace partagé : le lieu d'un autre coureur n'est jamais cherché.
    const autre = '00000000-0000-0000-0000-00000000000b';
    d = jeu(x => { x.courses = x.courses.filter(c => c.utilisateur !== autre).map(c => Object.assign({}, c, { utilisateur: autre })); });
    d.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    d.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
    o = await aller('course.html?id=' + id(1), d, '2026-11-09T10:00:00+01:00', { 'mrt-vue': autre });
    await o.p.waitForSelector('.pc .pc-lib'); await pause();
    pb.push(egal([false, [], []], [await cas(o.p), d.villes, positions(d)], 'espace partagé : aucune recherche, aucune écriture'));
    await o.ctx.close();
    return pb;
  }
};
