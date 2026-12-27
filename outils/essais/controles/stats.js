// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { zlib, zip, chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER } = require('../commun');

module.exports = {
  // Mes stats (module-stats-specification.md, § 8) : import d'un export fictif, calculs, analyse de l'IA (réponses simulées).
  async stats(nav, db0) {
    const pb = [];
    // Traces à allure régulière, un point tous les 100 m (vers le nord).
    const PAS = 100 / 6371000 * 180 / Math.PI, t0 = Date.UTC(2026, 0, 1);
    const points = (km, secKm) => Array.from({ length: km * 10 + 1 }, (_, i) => [45 + i * PAS, i * secKm / 10, i * 100]);
    const gpx = (km, secKm) => '<?xml version="1.0"?><gpx version="1.1"><trk><trkseg>' + points(km, secKm).map(([la, s]) => '<trkpt lat="' + la.toFixed(9) + '" lon="4"><time>' + new Date(t0 + s * 1000).toISOString() + '</time><extensions><gpxtpx:cad>84</gpxtpx:cad></extensions></trkpt>').join('') + '</trkseg></trk></gpx>';
    const tcx = (km, secKm) => '<TrainingCenterDatabase><Activities><Activity><Lap><Track>' + points(km, secKm).map(([, s, d]) => '<Trackpoint><Time>' + new Date(t0 + s * 1000).toISOString() + '</Time><DistanceMeters>' + d + '</DistanceMeters></Trackpoint>').join('') + '</Track></Lap></Activity></Activities></TrainingCenterDatabase>';
    const fit = (km, secKm) => { // définition (message 20 : temps, distance, FC, cadence), puis un enregistrement par point
      const def = Buffer.from([0x40, 0, 0, 20, 0, 4, 253, 4, 0x86, 5, 4, 0x86, 3, 1, 2, 4, 1, 2]);
      const recs = points(km, secKm).map(([, s, d]) => { const b = Buffer.alloc(11); b[0] = 0; b.writeUInt32LE(1e9 + s, 1); b.writeUInt32LE(d * 100, 5); b[9] = 152; b[10] = 85; return b; });
      const data = Buffer.concat([def, ...recs]), h = Buffer.alloc(14); h[0] = 14; h[1] = 0x20; h.writeUInt32LE(data.length, 4); h.write('.FIT', 8);
      return Buffer.concat([h, data, Buffer.alloc(2)]);
    };
    const CSV = 'Activity ID,Activity Date,Activity Name,Activity Type,Elapsed Time,Distance,Max Heart Rate,Filename,Moving Time,Distance,Elevation Gain,Average Cadence,Average Heart Rate\n' +
      '101,"Aug 15, 2026, 6:00:00 AM",Course du matin,Run,3300,10.00,170,activities/101.gpx,3300,10000.0,100,84,150\n' +
      '102,"Sep 12, 2026, 7:00:00 AM",Trail des bois,Trail Run,7800,20.00,175,activities/102.gpx.gz,7800,20000.0,600,82,145\n' +
      '103,"Sep 20, 2026, 6:00:00 PM",Tapis,Virtual Run,2400,8.00,160,,2400,8000.0,0,86,148\n' +
      '104,"Oct 3, 2026, 9:00:00 AM",Vélo,Ride,4800,40.00,150,activities/104.gpx,4800,40000.0,200,,130\n' +
      '105,"Oct 10, 2026, 8:00:00 AM","Rando, ""belle"" journée",Hike,9000,12.00,140,activities/105.tcx,9000,12000.0,800,,120\n' +
      '106,"Oct 15, 2026, 5:00:00 PM",Endurance du soir,Run,3600,12.00,168,activities/106.fit,3600,12000.0,60,85,152\n';
    const ZIP = zip([['activities.csv', CSV, true], ['activities/101.gpx', gpx(10, 330), true], ['activities/102.gpx.gz', zlib.gzipSync(gpx(20, 390)), false],
      ['activities/104.gpx', gpx(1, 120), true], ['activities/105.tcx', tcx(12, 750), true], ['activities/106.fit', fit(12, 300), false]]);
    const U = db0.profils[0].id;
    const jeu = maj => {
      const db = JSON.parse(JSON.stringify(db0));
      db.profils[0].fc_repos = 52;
      db.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Calendrier', 'Palmarès', 'Profil', 'Stats'];
      db.profil_entrainement = [{ utilisateur: U, vma: 15, fc_max: 186 }];
      db.courses = [
        { id: 'c-semi', utilisateur: U, course: 'Semi de San Sebastián', format: 'route_semi', date: '2026-10-04', distance: 21.1, dplus: 30, statut: 'confirmee', role: 'preparatoire', etat: 'courue', temps: 6965, dnf: false },
        { id: 'c-obj', utilisateur: U, course: 'Trail d\'essai', format: 'trail_long', date: '2027-04-18', distance: 40, dplus: 2000, statut: 'confirmee', role: 'objectif', etat: 'a_venir', temps: null, dnf: false }];
      db.seances = [
        { id: 's-plan', utilisateur: U, date: '2026-10-15', type: 'run', libelle: 'Endurance', faite: false, distance_km: 10, duree_s: 3600, origine: 'ia' },
        { id: 's-saisie', utilisateur: U, date: '2026-10-18', type: 'run', libelle: 'Endurance', faite: true, distance_km: 8, duree_s: 2700, distance_reelle_km: 8, duree_reelle_s: 2700, denivele_reel_m: 40, fc_moyenne: 140, origine: 'saisie' }];
      db.activites = []; db.analyses_stats = []; db.ecritures = [];
      db.relais = () => ({ status: 403, body: { code: 'reserve' } }); // compte non pilote, sauf mention contraire
      if (maj) maj(db);
      return db;
    };
    const importer = async (p, buffer, nom) => {
      await p.click('.st-rappel [data-importer]');
      await p.waitForSelector('.st-import');
      await p.setInputFiles('.st-import input[type=file]', { name: nom || 'export.zip', mimeType: 'application/zip', buffer });
      await p.waitForFunction(() => { const b = document.querySelector('.st-bilan'), m = document.querySelector('.st-import .st-msg'); return (b && /activit/.test(b.textContent)) || (m && m.textContent); });
      return p.evaluate(() => [document.querySelector('.st-bilan').textContent, document.querySelector('.st-import .st-msg').textContent, document.querySelector('.st-import [data-importer]').disabled]);
    };
    const resultat = p => p.evaluate(() => { const r = document.getElementById('stats').__resultat; return JSON.parse(JSON.stringify(Object.assign({}, r, { tendance: null }))); });
    const parMois = (r, k) => r.mois.filter(m => m[k] != null).map(m => [m.mois, m[k]]);

    // Import, puis tous les chiffres.
    let db = jeu();
    let o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
    pb.push(egal('Mes stats', (await o.p.textContent('.mrt-tab.is-on')).trim(), 'onglet « Mes stats »'));
    pb.push(egal(['6 activités : 6 nouvelles', '', false], await importer(o.p, ZIP), 'import : bilan avant enregistrement (le vélo est gardé, Connexion Strava, § 4 bis)'));
    await o.p.click('.st-import [data-importer]');
    await o.p.waitForSelector('.st-info');
    pb.push(egal('6 séances hors plan ajoutées : associe-les à ton plan depuis le Calendrier.', await o.p.textContent('.st-info'), 'import : message de fin'));
    const plan = db.seances.find(s => s.id === 's-plan');
    pb.push(egal([false, undefined], [plan.faite, plan.distance_reelle_km], 'import : la séance du plan du 15 octobre n\'est pas remplie toute seule'));
    pb.push(egal([168, 164, 172, 170], db.activites.map(a => a.cadence).filter(Boolean), 'import : cadences doublées'));
    pb.push(egal(['course', 'trail', 'tapis', 'autre', 'randonnee', 'course'], db.activites.map(a => a.pratique), 'import : pratiques (le vélo : « autre »)'));
    pb.push(egal(['Run', 'TrailRun', 'VirtualRun', 'Ride', 'Hike', 'Run'], db.activites.map(a => a.sport), 'import : sport de chaque activité (code Strava)'));
    pb.push(egal(['Course du matin', 'Trail des bois', 'Tapis', 'Vélo · 40 km', 'Rando, "belle" journée', 'Endurance du soir'], db.seances.filter(s => s.origine === 'import').map(s => s.libelle), 'import : séances hors plan, au nom de l\'activité (nom générique du vélo remplacé)'));
    pb.push(egal(['run', 'run', 'run', 'velo', 'randonnee', 'run'], db.seances.filter(s => s.origine === 'import').map(s => s.type), 'import : type de séance de chaque sport'));
    pb.push(egal('Endurance du soir', (db.activites.find(a => a.strava_id === '106') || {}).nom, 'import : nom de l\'activité gardé'));
    let r = await resultat(o.p);
    pb.push(egal([['2026-08', 10], ['2026-09', 28], ['2026-10', 32]], parMois(r, 'volume'), 'volume mensuel'));
    pb.push(egal([['2026-08', 100], ['2026-09', 600], ['2026-10', 900]], parMois(r, 'dplus'), 'D+ mensuel'));
    pb.push(egal([['2026-08', 300], ['2026-09', 300], ['2026-10', 300]], parMois(r, 'allure'), 'allure-effort (5:00, la randonnée n\'y entre pas)'));
    pb.push(egal([['2026-08', 168], ['2026-09', 166], ['2026-10', 170]], parMois(r, 'cadence'), 'cadence'));
    pb.push(egal([['2026-08', 750], ['2026-09', 729], ['2026-10', 734]], parMois(r, 'efficience'), 'efficience cardiaque'));
    pb.push(egal([['2026-08', 10], ['2026-09', 21.4], ['2026-10', 28.1]], parMois(r, 'dkm'), 'écart de spécificité, réel'));
    pb.push(egal([['2026-09', 15], ['2026-10', 20], ['2026-11', 25], ['2027-04', 50]], r.specificite.cible.filter(c => ['2026-09', '2026-10', '2026-11', '2027-04'].includes(c.mois)).map(c => [c.mois, c.dkm]), 'écart de spécificité, cible'));
    pb.push(egal({ volume: 70, dplus: 1600, cadence: 2 }, r.progression, 'progression'));
    pb.push(egal([['1 km', 300, '2026-10-15'], ['5 km', 1500, '2026-10-15'], ['10 km', 3000, '2026-10-15'], ['15 km', 5850, '2026-09-12'], ['20 km', 7800, '2026-09-12']],
      r.meilleurs.map(m => [m.nom, m.temps, m.date]), 'meilleurs temps (pas de semi, de 30 km ni de marathon ; ni le tapis)'));
    const texte = s => o.p.$$eval(s + ' tbody tr', l => l.map(x => [...x.children].map(c => c.textContent.trim()).join(' | ')));
    const tuiles = () => o.p.$$eval('.st-estimes .st-tuile', l => l.map(x => [...x.children].map(c => c.textContent.trim()).join(' | ')));
    // Temps estimés (§ 3.2) : référence = le 10 km du 15 oct. ; évolution depuis le 30 sept. (référence : le 10 km du 15 août).
    pb.push(egal('Temps estimés', (await o.p.textContent('.st-estimes .st-titre')).trim(), 'temps estimés : titre'));
    pb.push(egal(['VMA | 13,5 km/h | 4:26 /km | +1,2 km/h', 'Seuil | 11,9 km/h | 5:03 /km | +1,0 km/h', '5 km | 00:23:59 | 4:48 /km | −2:24', '10 km | 00:50:00 | 5:00 /km | −5:00',
      'Semi | 01:50:19 | 5:14 /km | −11:02', 'Marathon | 03:50:01 | 5:27 /km | −23:00'], await tuiles(), 'temps estimés : six tuiles et évolution'));
    pb.push(egal('D\'après ton 10 km du 15 oct. 2026 (00:50:00), le meilleur de tes 6 derniers mois. Évolution depuis le 30 sept.', await o.p.textContent('.st-estimes .st-aide'), 'temps estimés : aide'));
    pb.push(egal([1, 0, 0], [await o.p.locator('.st-estimes [data-calcul]').count(), await o.p.locator('.st-meilleurs').count(), await o.p.locator('.st-estimes table').count()], 'temps estimés : « Voir le calcul », plus de tableau des meilleurs tronçons sur la page'));
    // Page en quatre cadres (§ 2) : la phrase (59), temps estimés, mois par mois (62), repères (63) ; Volume seul déplié à l'arrivée.
    pb.push(egal(['st-etat', 'st-estimes', 'st-mois', 'st-rep'], await o.p.$$eval('#stats .card', l => l.map(x => [...x.classList].find(c => c.startsWith('st-') && c !== 'st-carte'))), 'quatre cadres, dans l\'ordre'));
    pb.push(egal('Tu progresses : 10 km estimé en 00:50:00, 5 min de mieux qu\'au 30 sept.', await o.p.textContent('.st-phrase'), 'phrase du haut de page'));
    const lignes = p => p.$$eval('.st-ligne', l => l.map(d => [d.querySelector('.st-ligne-t').firstChild.textContent, d.querySelector('.st-resume').textContent, d.open, !!d.querySelector('summary .st-mini')]));
    pb.push(egal([['Volume', '32 km en octobre, mois en cours', true, true], ['D+', '900 m en octobre, mois en cours', false, true], ['Allure-effort', '5:00 /km-effort · stable', false, true],
      ['Efficience cardiaque', '734 battements · −16 depuis août', false, true], ['Cadence', '170 pas/min · +2 depuis août', false, true], ['Vers ton Objectif', '28 m de D+ par km · il en faut 50', false, true],
      ['Repères d\'entraînement', 'VMA 15,0 km/h, de Mon profil · Z2 132 à 146 bpm', false, false]], await lignes(o.p), 'mois par mois et repères : titre, résumé, une seule ligne dépliée, petite courbe'));
    pb.push(egal(['70 km sur 12 mois, toutes pratiques. Octobre, plus pâle, est en cours.', 1], [await o.p.textContent('[data-g="volume"] .st-aide'), await o.p.locator('[data-g="volume"] .mg-barre.is-partiel').count()], 'volume : total de la période sous le graphique, mois en cours plus pâle'));
    pb.push(egal('1 600 m sur 12 mois, toutes pratiques. Octobre, plus pâle, est en cours.', await o.p.textContent('[data-g="dplus"] .st-aide'), 'D+ : total de la période'));
    // Déplier : le résumé et la petite courbe s'effacent, le graphique se montre ; l'état tient quand la période change.
    await o.p.click('[data-ligne="reperes"] > summary'); await o.p.click('[data-ligne="volume"] > summary'); await o.p.click('[data-ligne="efficience"] > summary');
    await o.p.clock.runFor(600); await o.p.waitForFunction(() => !document.querySelector('[data-ligne="volume"]').open);
    pb.push(egal([true, false, true, true], [await o.p.isVisible('[data-g="efficience"] .mg-plot'), await o.p.isVisible('[data-ligne="efficience"] .st-resume'), await o.p.isVisible('[data-ligne="volume"] .st-resume'), await o.p.isVisible('.st-zones table')], 'lignes : dépliée, le graphique ; repliée, le résumé'));
    // Feuille du calcul : graphique, texte, efforts retenus.
    await o.p.click('[data-calcul]');
    await o.p.waitForSelector('.st-calcul');
    pb.push(egal('Calcul des temps estimés', await o.p.textContent('#st-calcul-t'), 'feuille du calcul : titre'));
    pb.push(egal(['1 km | 00:05:00 | 5:00 /km | 15 oct. 2026 | Endurance du soir12,0 km · 60 m D+', '1 km | 00:05:30 | 5:30 /km | 15 août 2026 | Course du matin10,0 km · 100 m D+',
      '1 km | 00:06:30 | 6:30 /km | 12 sept. 2026 | Trail des bois20,0 km · 600 m D+ · trail, non compté', '5 km | 00:25:00 | 5:00 /km | 15 oct. 2026 | Endurance du soir12,0 km · 60 m D+',
      '5 km | 00:27:30 | 5:30 /km | 15 août 2026 | Course du matin10,0 km · 100 m D+', '5 km | 00:32:30 | 6:30 /km | 12 sept. 2026 | Trail des bois20,0 km · 600 m D+ · trail, non compté',
      '10 km | 00:50:00 | 5:00 /km | 15 oct. 2026 | Endurance du soir12,0 km · 60 m D+', '10 km | 00:55:00 | 5:30 /km | 15 août 2026 | Course du matin10,0 km · 100 m D+',
      '10 km | 01:05:00 | 6:30 /km | 12 sept. 2026 | Trail des bois20,0 km · 600 m D+ · trail, non compté', '15 km | 01:37:30 | 6:30 /km | 12 sept. 2026 | Trail des bois20,0 km · 600 m D+ · trail, non compté',
      '20 km | 02:10:00 | 6:30 /km | 12 sept. 2026 | Trail des bois20,0 km · 600 m D+ · trail, non compté', 'Semi-marathon | 01:56:05 | 5:30 /km | 4 oct. 2026 | Semi de San Sebastián'],
      await texte('.st-calcul'), 'feuille du calcul : efforts retenus (le tapis n\'y est pas)'));
    pb.push(egal(['is-ref', 'Endurance du soir'], await o.p.$eval('.st-calcul tr.is-ref', x => [x.className, x.children[4].firstChild.textContent]), 'feuille du calcul : l\'effort de référence en Accent'));
    pb.push(egal('Quand la distance double, tu perds 4,2 % de vitesse (valeur moyenne : il faut deux courses sur route de distances bien différentes pour calculer la tienne).', await o.p.textContent('.st-calcul-texte p:nth-child(2)'), 'feuille du calcul : exposant par défaut'));
    pb.push(egal([7, 6, 0, 1], [await o.p.locator('.st-calcul .mg-pt.is-creux, .st-calcul .mg-pt.is-texte').count(), await o.p.locator('.st-calcul .mg-pt.is-carre').count(),
      await o.p.locator('.st-calcul .mg-pt.is-croix').count(), await o.p.locator('.st-calcul polyline.mg-ligne').count()], 'graphique vitesse-durée : 7 efforts (sans le trail), 6 repères, la courbe'));
    await o.p.click('.st-calcul [data-fermer]');
    pb.push(egal(0, await o.p.locator('.st-calcul').count(), 'feuille du calcul fermée'));
    pb.push(egal(['Endurance | plus lente que 5:20 /km', 'Marathon | 5:20 à 4:42 /km', 'Seuil | 4:42 à 4:21 /km', 'VMA | 4:13 à 3:49 /km', 'Sprint | plus rapide que 3:49 /km'], await texte('.st-allures'), 'allures d\'entraînement'));
    pb.push(egal('D\'après Mon profil : VMA 15,0 km/h. Tes efforts récents donnent 13,5 km/h.', await o.p.textContent('.st-allures .st-aide'), 'allures : d\'où vient la VMA, et celle des efforts récents'));
    pb.push(egal(['Z1 · Récupération | 119 – 132 bpm', 'Z2 · Endurance fondamentale | 132 – 146 bpm', 'Z3 · Endurance active | 146 – 159 bpm', 'Z4 · Seuil | 159 – 173 bpm', 'Z5 · VMA | 173 – 186 bpm'], await texte('.st-zones'), 'zones cardiaques'));
    pb.push(egal([6, 0], [await o.p.locator('.st-g .mg-plot').count(), await o.p.locator('.st-g .mg-titre').count()], 'six graphiques, « Vers ton Objectif » compris, sans second titre'));
    // Même sens de lecture : l'axe de l'allure-effort et de l'efficience est retourné, en haut le meilleur.
    pb.push(egal([true, true], await o.p.evaluate(() => ['allure', 'efficience'].map(k => { const g = [...document.querySelectorAll('[data-g="' + k + '"] .mg-gy')].map(x => [parseFloat(x.style.top), Number(x.textContent.replace(/\D/g, ''))]).sort((a, b) => a[0] - b[0]); return g[0][1] < g[g.length - 1][1]; })), 'allure-effort et efficience : la courbe monte quand on progresse'));
    pb.push(egal(true, (await o.p.textContent('[data-g="specificite"]')).includes('Trail d\'essai · 50 m/km'), 'écart de spécificité : étiquette de l\'Objectif'));
    pb.push(egal([1, 0], [await o.p.locator('.st-analyse [data-maj]').count(), await o.p.locator('.st-analyse .st-msg').count()], 'après un premier import : l\'analyse se propose, elle ne part pas'));
    // Second import du même fichier : rien de nouveau, rien d'écrit ; un fichier texte refusé.
    const ecrites = db.ecritures.length;
    pb.push(egal(['6 activités : 0 nouvelle, 6 déjà importées', '', true], await importer(o.p, ZIP), 'second import : rien de nouveau, « Importer » grisé'));
    pb.push(egal(ecrites, db.ecritures.length, 'second import : rien d\'écrit'));
    await o.p.click('.st-import [data-fermer]');
    pb.push(egal(['', 'Ce fichier n\'est pas un export Strava.', true], await importer(o.p, Buffer.from('rien'), 'notes.txt'), 'fichier qui n\'est pas un export'));
    await o.p.click('.st-import [data-fermer]');
    // Période : le bouton Menu (barre d'outils commune, audit, lot 2c), comme la Vue du Calendrier.
    pb.push(egal(['12 mois', 'Période : 12 mois', true], [(await o.p.textContent('[data-periode-menu]')).trim(), await o.p.getAttribute('[data-periode-menu]', 'aria-label'), await o.p.locator('#st-periodes').isHidden()], 'période : un bouton Menu « 12 mois ▾ », menu replié'));
    await o.p.click('[data-periode-menu]'); await o.p.click('[data-periode=\"tout\"]');
    r = await resultat(o.p);
    pb.push(egal(['2026-08', 3], [r.debut, r.mois.length], 'période « Depuis le début » : d\'août à octobre'));
    pb.push(egal([['efficience', 'reperes'], '70 km depuis le début, toutes pratiques. Octobre, plus pâle, est en cours.', 'Tu progresses : 10 km estimé en 00:50:00, 5 min de mieux qu\'au 30 sept.'],
      [await o.p.$$eval('.st-ligne[open]', l => l.map(d => d.dataset.ligne)), await o.p.textContent('[data-g="volume"] .st-aide'), await o.p.textContent('.st-phrase')], 'changer de période : lignes dépliées gardées, total de la période, phrase inchangée'));
    await o.p.click('[data-periode-menu]'); await o.p.click('[data-periode=\"annee\"]');
    r = await resultat(o.p);
    pb.push(egal(['2026-01', [['2026-08', 10], ['2026-09', 28], ['2026-10', 32]]], [r.debut, parMois(r, 'volume')], 'période « Année »'));
    pb.push(egal([], o.erreurs, 'Mes stats : erreurs JavaScript'));
    if (CAPTURES) { await o.p.click('[data-periode-menu]'); await o.p.click('[data-periode=\"12mois\"]'); await o.p.screenshot({ path: path.join(DOSSIER, 'captures', 'stats.png'), fullPage: true }); }
    await o.ctx.close();

    // Association (§ 6.1) : proposition dans le Calendrier, un toucher ; feuille ; dissocier ; sans écraser un réalisé saisi.
    // L'activité est la veille de la séance du plan (14 octobre) : pas un cas évident, pas de question d'elle-même (§ 6.1).
    const hors = d => {
      d.seances.push({ id: 's-imp', utilisateur: U, date: '2026-10-14', type: 'run', libelle: 'Endurance du soir', faite: true, origine: 'import', distance_km: 12, duree_s: 3600,
        distance_reelle_km: 12, duree_reelle_s: 3600, denivele_reel_m: 60, fc_moyenne: 152, commentaire: 'Bonnes jambes' });
      d.activites = [{ id: 'a-106', utilisateur: U, strava_id: '106', nom: 'Endurance du soir', date: '2026-10-14', pratique: 'course', duree_s: 3600, distance_m: 12000, denivele_m: 60, fc_moyenne: 152, cadence: 170, seance: 's-imp' }];
    };
    db = jeu(hors);
    o = await ouvrir(nav, 'calendrier.html#semaines=2026-10-12', 1200, db, {}, PARIS);
    await o.p.waitForSelector('[data-carte="s-imp"]');
    pb.push(egal([0, 'Strava · hors plan'], [await o.p.locator('.as-prop').count(), (await o.p.textContent('[data-carte="s-imp"] .cal-carte-prevu')).trim()],
      'association : aucune question sous les cartes ; séance hors plan marquée « Strava · hors plan », sur la seconde ligne'));
    // Cocher la séance du plan : « Ta séance sur Strava », la séance du jour choisie, le réalisé en lecture ; effort, Enregistrer.
    await o.p.click('[data-carte="s-plan"] input[data-fait]');
    await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on');
    pb.push(egal([2, 'Saisir à la main', '12', true], [await o.p.locator('.cal-strava .ps-choix').count(), (await o.p.textContent('.cal-strava .ps-choix:last-child .ps-choix-t')).trim(),
      await o.p.inputValue('.cal-feuille-retour [name="distance_reelle"]'), await o.p.evaluate(() => document.querySelector('.cal-feuille-retour [name="distance_reelle"]').readOnly)], 'cocher : séance Strava proposée, réalisé en lecture'));
    await o.p.fill('.cal-feuille-retour .cal-curseur', '4');
    await o.p.click('.cal-feuille-retour .mc-pied .is-principal');
    await o.p.click('.cal-analyse [data-fermer]'); // l'analyse, proposée, est laissée
    await o.p.waitForFunction(() => !document.querySelector('.cal-feuille-retour'));
    let pl = db.seances.find(x => x.id === 's-plan');
    pb.push(egal([true, 12, 3600, 60, 152, 'Bonnes jambes', false, 's-plan'], [pl.faite, pl.distance_reelle_km, pl.duree_reelle_s, pl.denivele_reel_m, pl.fc_moyenne, pl.commentaire,
      db.seances.some(x => x.id === 's-imp'), db.activites[0].seance], 'association : séance du plan remplie, séance hors plan supprimée, activité rattachée'));
    await o.p.click('[data-carte="s-plan"] [data-edit]');
    await o.p.waitForSelector('[data-dissocier]');
    await o.p.click('[data-dissocier]');
    await o.p.click('.mrt-dialogue [data-r="oui"]');
    await o.p.waitForFunction(() => { const c = document.querySelector('[data-carte="s-plan"] input[data-fait]'); return c && !c.checked; });
    pl = db.seances.find(x => x.id === 's-plan');
    const revenue = db.seances.find(x => x.origine === 'import');
    pb.push(egal([false, null, null, 'Endurance du soir', 12, 'Bonnes jambes', revenue && revenue.id], [pl.faite, pl.distance_reelle_km, pl.commentaire, revenue && revenue.libelle, revenue && revenue.distance_reelle_km,
      revenue && revenue.commentaire, db.activites[0].seance], 'dissocier : la séance hors plan revient, la séance du plan n\'est plus faite'));
    pb.push(egal([], o.erreurs, 'association : erreurs JavaScript'));
    await o.ctx.close();
    // Feuille « Associer une séance » depuis la fenêtre d'une autre séance du plan (17 octobre), sans écraser un réalisé saisi.
    // Fenêtre d'une séance du plan pas faite (Préparation, § 5.5, 25) : encart « Ta séance sur Strava » (3 jours au plus) et « Associer et noter » en bas,
    // séance de l'IA ou saisie à la main ; à 4 à 7 jours : le lien « Associer une séance ».
    db = jeu(d => { hors(d); d.seances.push({ id: 's-plan2', utilisateur: U, date: '2026-10-17', type: 'run', libelle: 'Footing', faite: false, distance_km: 8, origine: 'saisie' },
      { id: 's-ia', utilisateur: U, date: '2026-10-16', type: 'run', libelle: 'Seuil', faite: false, distance_km: 10, origine: 'ia', etat: 'acceptee' },
      { id: 's-loin', utilisateur: U, date: '2026-10-20', type: 'run', libelle: 'Côtes', faite: false, distance_km: 9, distance_reelle_km: 11, origine: 'saisie' }); });
    o = await ouvrir(nav, 'calendrier.html#semaines=2026-10-12', 1200, db, {}, PARIS);
    const encart = () => o.p.evaluate(() => { const e = document.querySelector('.as-encart'), t = s => { const x = e && e.querySelector(s); return x ? x.textContent.replace(/[\u00a0\u202f]/g, ' ').trim() : null; };
      return [t('.fc-libelle'), t('.as-encart-l1'), t('.as-encart-l2'), t('.mrt-btn'), document.querySelector('.cal-pied .is-principal').textContent]; });
    await o.p.click('[data-carte="s-ia"] [data-edit]'); await o.p.waitForSelector('.as-encart');
    pb.push(egal(['Ta séance sur Strava', 'mer. 14 oct. · Endurance du soir', '12 km · 01:00:00 · 60 m D+', null, 'Associer et noter'], await encart(), 'séance de l\'IA : encart « Ta séance sur Strava », le bouton du bas « Associer et noter »'));
    await o.p.click('.cal-barre [data-act="annuler"]'); await o.p.waitForSelector('.cal-seance', { state: 'detached' });
    await o.p.click('[data-carte="s-plan2"] [data-edit]'); await o.p.waitForSelector('.as-encart');
    pb.push(egal(['Ta séance sur Strava', 'mer. 14 oct. · Endurance du soir', '12 km · 01:00:00 · 60 m D+', null, 'Associer et noter'], await encart(), 'séance saisie à la main : même encart, même bouton du bas'));
    await o.p.click('[data-act="modifier"]');
    pb.push(egal([false, 'Enregistrer'], [await o.p.isVisible('.as-encart'), (await o.p.textContent('.cal-pied .is-principal')).trim()], 'en saisie : « Enregistrer », plus d\'encart'));
    await o.p.keyboard.press('Escape'); await o.p.waitForSelector('.cal-seance', { state: 'detached' });
    await o.p.click('[data-carte="s-loin"] [data-edit]');
    await o.p.waitForSelector('[data-associer-f]');
    pb.push(egal([0, 'mrt-lien', 'Associer une séance'], [await o.p.locator('.as-encart').count(), await o.p.getAttribute('[data-associer-f]', 'class'), await o.p.textContent('[data-associer-f]')], 'à 6 jours : pas d\'encart, le lien « Associer une séance »'));
    await o.p.click('[data-associer-f]');
    await o.p.waitForSelector('.as-feuille');
    pb.push(egal(['Côtes · mar. 20 oct.', 1, true], [(await o.p.textContent('.as-rappel')).trim(), await o.p.locator('.as-feuille .ps-choix').count(), await o.p.isDisabled('[data-associer-ok]')], 'feuille : rappel, une séance hors plan dans les 7 jours, « Associer » inactif'));
    await o.p.click('.as-feuille .ps-choix');
    await o.p.click('[data-associer-ok]');
    await o.p.waitForFunction(() => !document.querySelector('.as-feuille'));
    pl = db.seances.find(x => x.id === 's-loin');
    pb.push(egal([true, 11, 170], [pl.faite, pl.distance_reelle_km, (db.activites.find(a => a.seance === 's-loin') || {}).cadence], 'association sans écraser : le réalisé saisi est gardé, la cadence rattachée'));
    // L'effort se note aussitôt : la feuille s'ouvre, dit la séance associée, sans autre choix ; le réalisé saisi reste modifiable. Fermée sans noter : la séance reste faite.
    await o.p.waitForSelector('.cal-strava.is-associee');
    pb.push(egal(['Associée à ta séance Strava', 'mer. 14 oct. · Endurance du soir', '12 km · 01:00:00 · 60 m D+', 0, '11', false], await o.p.evaluate(() => { const z = document.querySelector('.cal-strava'), t = s => z.querySelector(s).textContent.replace(/[\u00a0\u202f]/g, ' '), d = document.querySelector('.cal-feuille-retour [name="distance_reelle"]');
      return [t('.fc-libelle'), t('.as-encart-l1'), t('.as-encart-l2'), z.querySelectorAll('.ps-choix').length, d.value, d.readOnly]; }), 'après « Associer » : la feuille de l\'effort, avec la séance Strava associée'));
    await o.p.click('.cal-feuille-retour [data-fermer]'); await o.p.waitForSelector('.cal-feuille-retour', { state: 'detached' }); await o.p.waitForTimeout(200);
    pb.push(egal(true, db.seances.find(x => x.id === 's-loin').faite, 'fermée sans noter l\'effort : la séance associée reste faite'));
    pb.push(egal([], o.erreurs, 'feuille d\'association : erreurs JavaScript'));
    await o.ctx.close();

    // Temps estimés, variantes (§ 8) : la période n'y change rien ; exposant tiré des courses (borné) ; tronçon écarté (erreur de GPS).
    {
      const act = (strava, date, pratique, meilleurs, seance) => ({ id: 'a' + strava, utilisateur: U, strava_id: strava, date, pratique, meilleurs, seance, provenance: 'export' });
      const seance = (id, date, libelle, km, s) => ({ id, utilisateur: U, date, type: 'run', libelle, faite: true, distance_km: km, duree_s: s, distance_reelle_km: km, duree_reelle_s: s, origine: 'import' });
      const base = d => {
        d.seances.push(seance('s-a1', '2026-08-15', 'Course du matin', 10, 3300), seance('s-a6', '2026-10-15', 'Endurance du soir', 12, 3600));
        d.activites = [act('101', '2026-08-15', 'course', { 1000: 330, 5000: 1650, 10000: 3300 }, 's-a1'), act('106', '2026-10-15', 'course', { 1000: 300, 5000: 1500, 10000: 3000 }, 's-a6')];
      };
      const tuilesDe = p => p.$$eval('.st-estimes .st-tuile', l => l.map(x => [...x.children].slice(0, 2).map(c => c.textContent.trim()).join(' | ')));
      db = jeu(base);
      o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
      const avant = await tuilesDe(o.p);
      pb.push(egal('10 km | 00:50:00', avant[3], 'variantes : même référence qu\'après l\'import'));
      await o.p.click('[data-periode-menu]'); await o.p.click('[data-periode="tout"]');
      pb.push(egal(avant, await tuilesDe(o.p), 'période « Depuis le début » : temps estimés inchangés'));
      await o.ctx.close();
      db = jeu(d => { base(d); d.courses.push({ id: 'c-10', utilisateur: U, course: '10 km fictif', format: 'route_10km', date: '2026-09-20', distance: 10, statut: 'confirmee', role: 'plaisir', etat: 'courue', temps: 3000, dnf: false }); });
      o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
      pb.push(egal(['VMA | 15,1 km/h', 'Seuil | 11,8 km/h', '5 km | 00:23:00', '10 km | 00:50:00', 'Semi | 01:55:22', 'Marathon | 04:10:46'], await tuilesDe(o.p), 'exposant tiré des courses (1,13), ramené à 1,12'));
      await o.p.click('[data-calcul]'); await o.p.waitForSelector('.st-calcul');
      pb.push(egal(true, (await o.p.textContent('.st-calcul-texte')).includes('tu perds 8,7 % de vitesse (d\'après tes courses).'), 'exposant tiré des courses : texte du calcul'));
      await o.ctx.close();
      db = jeu(d => { base(d); d.activites[1].meilleurs[1000] = 150; });
      o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
      pb.push(egal(avant, await tuilesDe(o.p), 'tronçon de 1 km en 2:30 : écarté, temps estimés inchangés'));
      await o.p.click('[data-calcul]'); await o.p.waitForSelector('.st-calcul');
      pb.push(egal([1, true], [await o.p.locator('.st-calcul .mg-pt.is-croix').count(), (await o.p.textContent('.st-calcul tr.is-discret')).includes('écarté')], 'tronçon écarté : croix sur le graphique, « écarté » dans la liste'));
      pb.push(egal([], o.erreurs, 'temps estimés : erreurs JavaScript'));
      await o.ctx.close();
      // Une séance rapide confirmée par ses autres distances compte, même si le seul autre mois n'a qu'un footing (24 déc. 2026).
      db = jeu(d => {
        base(d);
        d.courses = d.courses.filter(c => c.id !== 'c-semi');
        d.activites[0].meilleurs = { 1000: 390, 5000: 2150, 10000: 4500 };
        d.seances.push(seance('s-oct', '2026-10-10', 'Endurance', 10, 3500));
        d.activites.push(act('107', '2026-10-10', 'course', { 1000: 320, 5000: 1650, 10000: 3500 }, 's-oct'));
      });
      o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
      pb.push(egal(avant, await tuilesDe(o.p), 'séance rapide confirmée par ses autres distances : elle reste la référence'));
      await o.p.click('[data-calcul]'); await o.p.waitForSelector('.st-calcul');
      pb.push(egal(0, await o.p.locator('.st-calcul .mg-pt.is-croix').count(), 'séance rapide confirmée : aucun effort écarté'));
      await o.ctx.close();
      db = jeu(base);
      o = await ouvrir(nav, 'stats.html', 390, db, {}, PARIS);
      pb.push(egal(3, await o.p.$eval('.st-tuiles', x => getComputedStyle(x).gridTemplateColumns.split(' ').length), 'téléphone : tuiles des temps estimés sur trois colonnes'));
      await o.ctx.close();
      // Téléphones étroits compris, tout déplié : ni débordement, ni chiffre d'une tuile sur la voisine.
      for (const w of [320, 360, 390]) {
        o = await ouvrir(nav, 'stats.html', w, db, {}, PARIS);
        await o.p.evaluate(() => document.querySelectorAll('.st-ligne').forEach(d => { d.open = true; }));
        await o.p.waitForTimeout(100);
        pb.push(egal([true, []], await o.p.evaluate(() => [document.documentElement.scrollWidth <= window.innerWidth, [...document.querySelectorAll('.st-grand')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent)]), w + ' px : pas de débordement, tuiles entières'));
        await o.ctx.close();
      }
      // Phrase du haut (§ 3.8) : chaque cas, et une date de comparaison qui finit ou non par un point.
      o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
      const ph = await o.p.evaluate(() => { const dix = (valeur, avant, ecart, depuis) => ({ estimes: { source: 'efforts', depuis, tuiles: [{ cle: '10km', valeur, avant, ecart }] } }), t = pente => ({ estimes: null, tendance: pente == null ? null : { pente } });
        return [dix(3000, 3041, '−0:41', '2026-09-30'), dix(3000, 3090, '−1:30', '2026-08-31'), dix(3000, 3005, 'Stable', '2026-08-31'), dix(3090, 3000, '+1:30', '2026-09-30'), t(-4.5), t(0.2), t(2), t(null)].map(window.mrtStats.phrase); });
      pb.push(egal(['Tu progresses : 10 km estimé en 00:50:00, 41 s de mieux qu\'au 30 sept.', 'Tu progresses : 10 km estimé en 00:50:00, 1 min 30 s de mieux qu\'au 31 août.', 'Tu tiens ton niveau : 10 km estimé en 00:50:00, comme au 31 août.',
        'Ton 10 km estimé recule : 00:51:30, 1 min 30 s de plus qu\'au 30 sept.', 'Tu progresses : ton allure-effort gagne 4,5 s par mois.', 'Tu tiens ton niveau : ton allure-effort est stable.', 'Ton allure-effort recule de 2,0 s par mois.',
        'Encore trop peu de séances pour dire si tu progresses.'], ph, 'phrase du haut : chaque cas'));
      await o.ctx.close();
    }

    // Sans le semi : temps estimés d'après la VMA ; sans FC de repos : le lien vers Mon profil ; sans Objectif : pas d'écart de spécificité.
    db = jeu(d => { d.courses = []; d.profils[0].fc_repos = null; });
    o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
    pb.push(egal(['VMA | 15,0 km/h | 4:00 /km', 'Seuil | 13,2 km/h | 4:33 /km', '5 km | 00:21:30 | 4:18 /km', '10 km | 00:44:49 | 4:29 /km', 'Semi | 01:38:54 | 4:41 /km', 'Marathon | 03:26:12 | 4:53 /km'],
      await o.p.$$eval('.st-estimes .st-tuile', l => l.map(x => [...x.children].map(c => c.textContent.trim()).join(' | '))), 'temps estimés d\'après la VMA de Mon profil, sans évolution'));
    pb.push(egal(['D\'après ta VMA de Mon profil (15,0 km/h).', 0, 'Renseigne ta FC max et ta FC de repos dans Mon profil', 0],
      [await o.p.textContent('.st-estimes .st-aide'), await o.p.locator('[data-calcul]').count(), (await o.p.textContent('.st-zones .st-vide')).trim(), await o.p.locator('[data-g="specificite"]').count()], 'sans FC de repos ni Objectif ; pas de « Voir le calcul »'));
    pb.push(egal(['Encore trop peu de séances pour dire si tu progresses.', 'VMA 15,0 km/h, de Mon profil'], [await o.p.textContent('.st-phrase'), await o.p.textContent('[data-ligne="reperes"] .st-resume')], 'une seule séance : la phrase ne conclut pas ; repères sans les zones'));
    pb.push(egal(['volume', 'dplus'], await o.p.$$eval('.st-ligne', l => l.filter(d => d.querySelector('.st-mini')).map(d => d.dataset.ligne)), 'un seul mois : pas de petite courbe, les barres seulement'));
    await o.p.click('[data-ligne="reperes"] > summary'); await o.p.clock.runFor(400);
    await o.p.click('.st-zones [data-profil]');
    pb.push(egal(1, await o.p.locator('.ps-profil').count(), 'lien vers la feuille Mon profil'));
    await o.ctx.close();

    // Analyse de l'IA (réponses simulées) : bornée, nettoyée ; premier paragraphe puis « Lire la suite » ; « Mettre à jour » ; panne ; compte non pilote. Rien ne part sans un toucher.
    const long = 'Ton volume monte bien depuis août. '.repeat(40) + 'Ta montre Garmin le confirme. Fin.';
    db = jeu(d => { d.appels = []; d.relais = c => { d.appels.push(c); return d.appels.length === 1 ? { status: 403, body: { code: 'reserve' } } : { status: 200, body: { texte: long, cree: '2026-10-20T08:00:00Z' } }; }; });
    o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
    await o.p.waitForSelector('.st-analyse [data-maj]'); await o.p.waitForTimeout(500);
    pb.push(egal([['Analyse', 'Ton progrès le plus net et ce que tu peux travailler, en quelques lignes.', 'Analyser avec l\'IA', false], 0], [await o.p.evaluate(() => { const b = document.querySelector('.st-analyse [data-maj]');
      return [document.querySelector('.st-analyse .st-titre').textContent, document.querySelector('.st-analyse .st-texte').textContent, b.textContent.trim(), b.classList.contains('is-principal')]; }), db.appels.length], 'première visite : l\'analyse se propose, aucun appel à l\'IA'));
    await o.p.click('.st-analyse [data-maj]'); await o.p.waitForSelector('.st-analyse .st-msg');
    pb.push(egal(['Réservé aux comptes pilotes pour l\'instant.', 1], [(await o.p.textContent('.st-analyse .st-msg')).trim(), await o.p.locator('.st-analyse [data-maj]').count()], 'compte non pilote : dit au toucher, le bouton reste'));
    await o.p.click('.st-analyse [data-maj]'); await o.p.waitForFunction(() => /volume monte/.test((document.querySelector('.st-texte') || {}).textContent || ''));
    pb.push(egal([['premiere', 'premiere'], 0], [db.appels.map(c => c.motif), await o.p.locator('.st-analyse [data-maj]').count()], '« Analyser avec l\'IA » : le motif envoyé, puis plus rien à demander'));
    const aff = await o.p.textContent('.st-analyse .st-texte');
    pb.push(egal([true, true, false], [aff.length <= 1500, /\.$/.test(aff.trim()), /huawei|garmin|strava|montre|renforcement/i.test(aff)], 'analyse : 1 500 caractères au plus, phrase entière, sans appareil ni renforcement'));
    await o.ctx.close();
    db = jeu(d => { d.analyses_stats = [{ id: 'a1', utilisateur: U, cree: '2026-10-19T07:00:00Z', motif: 'import', texte: 'Analyse précédente.' }]; d.appels = []; d.relais = c => { d.appels.push(c); return { status: 502, body: { code: 'ia' }, attente: 800 }; }; });
    o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
    pb.push(egal([0, 'Analyse précédente.', 'Analyseau 19 oct. 2026'], [await o.p.locator('.st-analyse button').count(), (await o.p.textContent('.st-texte')).trim(), await o.p.textContent('.st-analyse .st-titre')], 'analyse à jour, d\'un seul paragraphe : le texte et sa date, sans bouton'));
    await importer(o.p, ZIP);
    await o.p.click('.st-import [data-importer]'); await o.p.waitForSelector('.st-info');
    // Les activités importées sont reçues après l'analyse : la base simulée ne pose pas la date d'import, la base réelle si.
    db.activites.forEach(a => { a.importe_le = '2026-10-20T08:00:00Z'; }); await o.p.reload(); await o.p.waitForSelector('.st-analyse [data-maj]'); await o.p.waitForTimeout(500);
    pb.push(egal([0, 'Mettre à jour avec l\'IA'], [db.appels.length, (await o.p.textContent('.st-analyse [data-maj]')).trim()], 'après un import : aucune analyse d\'office, « Mettre à jour » la propose'));
    await o.p.click('.st-analyse [data-maj]'); await o.p.waitForSelector('.st-analyse .mrt-patience-bloc');
    pb.push(egal(['Analyse avec l\'IA…', 0], [(await o.p.textContent('.st-analyse .mrt-patience-bloc')).trim(), await o.p.locator('.st-texte').count()], 'pendant l\'analyse : l\'attente commune (les trois traits) à la place du texte'));
    await o.p.waitForSelector('.st-analyse .st-msg');
    pb.push(egal(['Analyse impossible pour l\'instant.', 'Analyse précédente.'], [(await o.p.textContent('.st-analyse .st-msg')).trim(), (await o.p.textContent('.st-texte')).trim()], 'panne de l\'IA : l\'analyse précédente reste'));
    await o.ctx.close();

    // « Lire la suite » et « Mettre à jour » (60, 61) : 2 séances depuis (une courue après, une reçue de Strava après) ; IA du mois épuisée ; puis la nouvelle analyse.
    db = jeu(d => { d.analyses_stats = [{ id: 'a1', utilisateur: U, cree: '2026-10-16T07:00:00Z', motif: 'premiere', texte: 'L\'essentiel.\n\nLe volume.\n\nLes pistes.' }];
      ['2026-10-08', '2026-10-09'].forEach((date, i) => { d.seances.push({ id: 's-r' + i, utilisateur: U, date, type: 'run', libelle: 'Endurance', faite: true, distance_km: 8, duree_s: 2700, distance_reelle_km: 8, duree_reelle_s: 2700, origine: 'import' });
        d.activites.push({ id: 'a-r' + i, utilisateur: U, strava_id: 'r' + i, seance: 's-r' + i, date, pratique: 'course', provenance: 'connexion', importe_le: i ? '2026-10-17T07:00:00Z' : '2026-10-09T07:00:00Z' }); });
      d.appels = []; d.relais = c => { d.appels.push(c); return d.appels.length === 1 ? { status: 429, body: { code: 'plafond' } } : { status: 200, body: { texte: 'Du neuf.\n\nLa suite.', cree: '2026-10-20T08:00:00Z' } }; }; });
    o = await ouvrir(nav, 'stats.html', 390, db, {}, PARIS);
    const etatAnalyse = () => o.p.evaluate(() => { const q = s => document.querySelector(s), vu = s => !!q(s) && q(s).getBoundingClientRect().height > 0;
      return [q('.st-texte > p').textContent, vu('.st-suite'), q('[data-suite]').textContent, q('[data-suite]').getAttribute('aria-expanded'), q('.st-depuis') ? q('.st-depuis').textContent : null]; });
    pb.push(egal(['L\'essentiel.', false, 'Lire la suite', 'false', 'Mettre à jour avec l\'IA 2 séances depuis'], await etatAnalyse(), 'analyse : le premier paragraphe seul, les séances courues ou reçues depuis'));
    await o.p.click('[data-suite]');
    await o.p.waitForFunction(() => { const s = document.querySelector('.st-suite'); return !s.hidden && !s.getAnimations().length; }); // déroulé fini : il suit l'heure réelle, pas l'horloge figée
    pb.push(egal(['L\'essentiel.', true, 'Réduire', 'true', 'Mettre à jour avec l\'IA 2 séances depuis'], await etatAnalyse(), '« Lire la suite » : tout le texte'));
    pb.push(egal([true, true], await o.p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), t = r('.st-analyse .st-texte'), a = r('[data-suite]'), b = r('[data-maj]');
      return [Math.abs(a.left - t.left) <= 1, b.top >= a.bottom ? Math.abs(b.left - t.left) <= 1 : b.left - a.right <= 20]; }), '« Lire la suite » et « Mettre à jour » groupés à gauche'));
    await o.p.click('[data-maj]'); await o.p.waitForSelector('.st-analyse .st-msg');
    pb.push(egal(['Ton IA du mois est épuisée, elle revient le 1er nov.', true], [(await o.p.textContent('.st-analyse .st-msg')).replace(/[\u00a0\u202f]/g, ' ').trim(), (await o.p.textContent('.st-texte')).startsWith('L\'essentiel.')], '« Mettre à jour », IA du mois épuisée : dit, l\'analyse reste'));
    await o.p.click('[data-maj]'); await o.p.waitForFunction(() => /Du neuf/.test((document.querySelector('.st-texte') || {}).textContent || ''));
    pb.push(egal(['Du neuf.', false, 'Lire la suite', 'false', null, 'Analyseau 20 oct. 2026'], (await etatAnalyse()).concat(await o.p.textContent('.st-analyse .st-titre')), '« Mettre à jour » : nouvelle analyse, repliée, plus rien à mettre à jour'));
    pb.push(egal(['actualiser', 'actualiser'], db.appels.map(c => c.motif), '« Mettre à jour » : le motif envoyé à la fonction'));
    pb.push(egal([], o.erreurs, 'analyse : erreurs JavaScript'));
    await o.ctx.close();

    // Page vide ; menu par défaut sans Mes stats ; site partagé ; Mon profil, section Connexions.
    db = jeu(d => { d.seances = []; });
    o = await ouvrir(nav, 'stats.html', 390, db, {}, PARIS);
    pb.push(egal(['Aucune séance faite pour l\'instant. Connecte Strava pour recevoir tes séances, ou note-les dans Mon calendrier.', [['Connecter Strava', true], ['Importer un fichier', false]], 0],
      [(await o.p.textContent('main .mrt-vide p')).trim(), await o.p.$$eval('main .mrt-vide .mrt-btn', l => l.map(b => [b.textContent, b.classList.contains('is-principal')])), await o.p.locator('.st-rappel').count()], 'page vide : « Connecter Strava » d\'abord, « Importer un fichier » en second (C39)'));
    pb.push(egal(16, await o.p.evaluate(() => Math.round(document.querySelector('.st-estimes').getBoundingClientRect().top - document.querySelector('main .mrt-vide').getBoundingClientRect().bottom)), 'page vide : 1 rem entre les deux cadres'));
    pb.push(egal(false, await o.p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'téléphone : pas de débordement'));
    await o.ctx.close();
    db = jeu(d => { d.preferences[0].modules = null; });
    o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
    // Menu par défaut sans Mes stats : sur sa page, son onglet s'ajoute au bout, actif, le temps de la visite (repasse de cohérence).
    pb.push(egal(['Mes stats', true], await o.p.evaluate(() => { const t = [...document.querySelectorAll('.mrt-tab')], on = document.querySelector('.mrt-tab.is-on'); return [on && on.textContent.trim(), t[t.length - 1] === on]; }), 'menu par défaut sans Mes stats : onglet de la page, actif, au bout'));
    await o.ctx.close();
    const autre = '00000000-0000-0000-0000-00000000000b';
    db = jeu(d => { d.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] }; d.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false }); });
    o = await ouvrir(nav, 'stats.html', 1200, db, { 'mrt-vue': autre }, PARIS);
    pb.push(egal('Les stats ne sont pas partagées.', (await o.p.textContent('#stats')).trim(), 'site partagé : les stats ne sont pas partagées'));
    await o.ctx.close();
    // Mes stats, Strava non connecté : le rappel « Connecter Strava › » vers la section Strava de Mon profil.
    db = jeu();
    o = await ouvrir(nav, 'stats.html', 390, db, {}, PARIS);
    await o.p.waitForSelector('.st-rappel');
    pb.push(egal(['Reçois tes séances d\'elles-mêmes : Connecter Strava ou Importer un fichier', 'profil.html#connexions'], [(await o.p.textContent('.st-rappel')).replace(/\s+/g, ' ').trim(), await o.p.getAttribute('.st-rappel a', 'href')],
      'Mes stats, Strava non connecté : le rappel vers Mon profil'));
    await o.ctx.close();
    db = jeu();
    o = await ouvrir(nav, 'profil.html', 1200, db, {}, PARIS);
    // Mon profil : « Importer un export » au menu « Plus » de la section Strava ; le bilan sous les boutons.
    await o.p.waitForSelector('[data-strava-plus]');
    const date = () => o.p.textContent('#st-strava-menu [data-import] small:last-child');
    const avant = await date();
    await o.p.click('[data-strava-plus]'); await o.p.click('#connexions [data-import]');
    await o.p.setInputFiles('.st-import input[type=file]', { name: 'export.zip', mimeType: 'application/zip', buffer: ZIP });
    await o.p.waitForFunction(() => /activit/.test((document.querySelector('.st-bilan') || {}).textContent || ''));
    db.activites.forEach(a => { a.importe_le = '2026-10-20T08:00:00Z'; });
    await o.p.click('.st-import [data-importer]');
    await o.p.waitForFunction(() => /ajout/.test((document.querySelector('#connexions .st-strava-bilan') || {}).textContent || ''));
    pb.push(egal([true, true], [(await o.p.textContent('#connexions .st-strava-bilan')).includes('6 séances hors plan ajoutées'), await o.p.evaluate(() => document.getElementById('st-strava-menu').hidden)],
      'Mon profil : import depuis le menu Plus de Strava, bilan sous les boutons'));
    pb.push(egal(['Jamais importé', 'Dernier import le 20 oct. 2026'], [avant, await date()], 'Mon profil : la date du dernier import sous « Importer un export », relue après l\'import'));
    pb.push(egal([], o.erreurs, 'Mon profil : erreurs JavaScript'));
    await o.ctx.close();
    return pb;
  },
};
