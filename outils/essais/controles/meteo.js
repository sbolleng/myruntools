// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { ouvrir, jeuObjectif, egal } = require('../commun.js');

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
    await p.waitForSelector('.pc-fiche .mt-meteo .mt-l');
    pb.push(egal([['D\'habitude 1° à 9° [Pluie]3 jours sur 10 [Vent]15 km/h', 'Au sommet (1 450 m) −5° à 3°'], 0], [await lu('.pc-fiche .mt-meteo p')(p), await p.locator('.mt-titre').count()],
      '26 jours avant, page de la course : « D\'habitude » seul (pas de prévision avant J-15), « Au sommet » dessous, sans titre'));
    pb.push(egal([20, 0], [d.meteo.appels.filter(u => /archive/.test(u)).length, d.meteo.appels.filter(u => /forecast/.test(u)).length], 'archives : 10 années, au départ et au sommet ; aucune prévision'));
    const garde = await p.evaluate(() => localStorage.getItem('mrt-meteo-hab'));
    await ctx.close();
    d = jeu();
    ({ p, ctx } = await ouvrir(nav, 'course.html?id=' + id(1), 390, d, { 'mrt-meteo-hab': garde, 'mrt-meteo-sommet': JSON.stringify({ [lac.gpx]: { lat: 45.02, lon: 6.01, alt: 1450 } }) }, quand('2026-10-20T10:00:00+02:00')));
    await p.waitForSelector('.pc-fiche .mt-meteo .mt-l');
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
    // Tuile (design, § 9) : sous les chiffres de la carte ; libellés dans une colonne commune, en Space Mono ; valeurs alignées sur un même bord ;
    // un seul écart de 0,3 rem entre deux lignes.
    pb.push(egal({ sousChiffres: true, police: 'Space Mono', aligne: true, ecarts: [5, 5] }, await p.evaluate(() => {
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

    // Fiche de la course, le 9 nov. : ligne « Météo » sous « Départ dans », sans titre ; « Heure par heure » repliée (9 h, 10 h, 11 h), en dernier.
    ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + id(1), 390, jeu(), {}, quand('2026-11-09T10:00:00+01:00')));
    await p.waitForSelector('.pc-fiche .mt-meteo .mt-l');
    const libs = await p.evaluate(() => [...document.querySelectorAll('.pc-fiche > .ob-ligne > .ob-lib')].map(x => x.textContent.trim()));
    pb.push(egal([true, true, 0, false, ['9 h [Couvert]4° [Pluie]10 % [Vent]20 km/h', '10 h [Couvert]4° [Pluie]40 % [Vent]20 km/h', '11 h [Couvert]4° [Pluie]10 % [Vent]20 km/h'], 1],
      [libs.indexOf('Départ dans') === libs.indexOf('Date / heure') + 1, libs.indexOf('Météo') === libs.indexOf('Départ dans') + 1, await p.locator('.pc-fiche .mt-titre').count(), await p.evaluate(() => document.querySelector('.mt-heures').open),
        await heures(p), await p.locator('.pc-fiche .mt-rond').count()],
      'fiche : « Météo » sous la date et « Départ dans », sans titre ; « Heure par heure » repliée, une ligne par heure de la course'));
    pb.push(egal([['Au sommet (1 450 m) −3° [Vent]45 km/h'], true, true], [await lu('.pc-fiche p.mt-sommet')(p),
      await p.evaluate(() => /^Prévue/.test(document.querySelector('.pc-fiche .mt-sommet').previousElementSibling.textContent)),
      await p.evaluate(() => document.querySelector('.pc-fiche .mt-meteo').lastElementChild.classList.contains('mt-heures'))],
      'fiche : « Au sommet » juste sous la prévision, « Heure par heure » en dernier'));
    // Un seul interligne entre les lignes de la météo (0,3 rem), « Heure par heure » compris ; la ligne n'est pas grandie par le rond des prévisions.
    pb.push(egal([true, true], await p.evaluate(() => {
      const r = [...document.querySelectorAll('.pc-fiche .mt-l'), document.querySelector('.pc-fiche .mt-heures')].map(e => e.getBoundingClientRect());
      const ecarts = r.slice(1).map((b, i) => Math.round(b.top - r[i].bottom));
      const ligne = document.querySelector('.pc-fiche .is-meteo').getBoundingClientRect(), fin = r[r.length - 1].bottom;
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
  }
};
