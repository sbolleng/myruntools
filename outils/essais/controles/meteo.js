// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { ouvrir, jeuObjectif, egal } = require('../commun.js');

// Météo (module-objectif-specification.md, § 5.4, jeu d'essai « Météo ») : Open-Meteo simulé (commun.js, meteoSimulee).
// Trail du Lac (15 nov. 2026, 9 h, objectif 02:45:00) : coordonnées et tracé (départ à 900 m, point le plus haut à 1 450 m).
const TRACE = '<?xml version="1.0"?><gpx version="1.1" creator="essai"><trk><trkseg>' +
  [[45.0, 6.0, 900], [45.01, 6.0, 1100], [45.02, 6.01, 1450], [45.01, 6.02, 1200], [45.0, 6.0, 900]].map(p => '<trkpt lat="' + p[0] + '" lon="' + p[1] + '"><ele>' + p[2] + '</ele></trkpt>').join('') +
  '</trkseg></trk></gpx>';
const quand = iso => ({ fuseau: 'Europe/Paris', maintenant: new Date(iso) });
const texte = p => p.evaluate(() => [...document.querySelectorAll('.mt-meteo p')].map(x => x.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()));

module.exports = {
  async meteo(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const lac = db.courses.find(c => c.id === id(1));
    Object.assign(lac, { latitude: 45.0, longitude: 6.0, gpx: lac.utilisateur + '/lac.gpx' });
    db.fichiers = Object.assign({}, db.fichiers, { ['traces/' + lac.gpx]: TRACE });
    const jeu = () => { const d = JSON.parse(JSON.stringify(db)); d.meteo = { appels: [] }; return d; };

    // Le 20 oct. (26 j) : « D'habitude » seul, au départ et au sommet ; un second affichage n'interroge plus les archives.
    let d = jeu();
    let { p, ctx, erreurs } = await ouvrir(nav, 'index.html', 390, d, {}, quand('2026-10-20T10:00:00+02:00'));
    await p.waitForSelector('.mt-meteo .mt-l');
    pb.push(egal(['MÉTÉO AU DÉPART · 9 H', 'Au sommet (1 450 m) le plus souvent −5° à 3°', 'D\'habitude le plus souvent 1° à 9° · pluie 3 jours sur 10 · vent 15 km/h'], await texte(p),
      '26 jours avant : « D\'habitude » seul (pas de prévision avant J-15), au départ et au sommet'));
    pb.push(egal([20, 0], [d.meteo.appels.filter(u => /archive/.test(u)).length, d.meteo.appels.filter(u => /forecast/.test(u)).length], 'archives : 10 années, au départ et au sommet ; aucune prévision'));
    const garde = await p.evaluate(() => localStorage.getItem('mrt-meteo-hab'));
    await ctx.close();
    d = jeu();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, d, { 'mrt-meteo-hab': garde, 'mrt-meteo-sommet': JSON.stringify({ [lac.gpx]: { lat: 45.02, lon: 6.01, alt: 1450 } }) }, quand('2026-10-20T10:00:00+02:00')));
    await p.waitForSelector('.mt-meteo .mt-l');
    pb.push(egal(0, d.meteo.appels.length, 'second affichage : « D\'habitude » et le sommet gardés sur l\'appareil, rien n\'est redemandé'));
    pb.push(egal([], erreurs, 'météo : erreurs JavaScript'));
    await ctx.close();

    // Le 31 oct. (15 j) : « Prévue » apparaît, avec sa tendance ; la pluie est la plus forte entre 9 h et 11 h 45 (40 %, pas les 90 % de midi).
    d = jeu();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, d, {}, quand('2026-10-31T10:00:00+01:00')));
    await p.waitForSelector('.mt-meteo .mt-fiab');
    const t = await texte(p);
    pb.push(egal(['Prévue Couvert · 4° (ressenti 0°) · pluie 40 % · vent 20 km/h, rafales 45', 'Au sommet (1 450 m) −3° · vent 45 km/h', 'Tendance à 15 jours, encore incertaine'], [t[1], t[2], t[4]],
      '15 jours avant : prévision au départ et au sommet, pluie la plus forte sur la durée prévue, tendance'));
    await ctx.close();
    // Le 9 nov. (6 j) : « Prévision du … » ; le 14 nov. : « Mise à jour à … ».
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, jeu(), {}, quand('2026-11-09T10:00:00+01:00')));
    await p.waitForSelector('.mt-meteo .mt-fiab');
    pb.push(egal('Prévision du lun. 9 nov. à 10 h', (await texte(p)).pop(), '6 jours avant : « Prévision du … »'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, jeu(), { 'mrt-jourj': id(1) + '|2026-11-14' }, quand('2026-11-14T07:40:00+01:00')));
    await p.waitForSelector('.mt-meteo .mt-fiab');
    pb.push(egal('Mise à jour à 7 h 40', (await texte(p)).pop(), 'la veille : « Mise à jour à … »'));
    await ctx.close();

    // Fiche de la course, le 9 nov. : ligne « Météo » sous « Départ dans », sans titre ; « Heure par heure » repliée (9 h, 10 h, 11 h).
    ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + id(1), 390, jeu(), {}, quand('2026-11-09T10:00:00+01:00')));
    await p.waitForSelector('.pc-fiche .mt-meteo .mt-l');
    const libs = await p.evaluate(() => [...document.querySelectorAll('.pc-fiche > .ob-ligne > .ob-lib')].map(x => x.textContent.trim()));
    pb.push(egal([true, 0, false, ['9 h Couvert · 4° · pluie 10 % · vent 20 km/h', '10 h Couvert · 4° · pluie 40 % · vent 20 km/h', '11 h Couvert · 4° · pluie 10 % · vent 20 km/h']],
      [libs.indexOf('Météo') === libs.indexOf('Départ dans') + 1, await p.locator('.pc-fiche .mt-titre').count(), await p.evaluate(() => document.querySelector('.mt-heures').open),
        await p.evaluate(() => [...document.querySelectorAll('.mt-heures li')].map(x => x.textContent.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()))],
      'fiche : « Météo » sous « Départ dans », sans titre ; « Heure par heure » repliée, une ligne par heure de la course'));
    await p.click('.mt-heures summary');
    pb.push(egal([true, []], [await p.evaluate(() => document.querySelector('.mt-heures').open), erreurs], 'fiche : un toucher déplie l\'heure par heure ; pas d\'erreur'));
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
