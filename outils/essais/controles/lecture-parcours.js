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
    const FIN = ' Touche une ligne pour voir son tronçon.';
    // 1. Sans stratégie : l'objectif (2 h 32 min 24 s pour 25,4 km-effort, 6 min chacun) réparti selon le km-effort.
    for (const w of [1200, 390]) {
      const { db, page } = jeu(db0);
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, w, db, {}, PARIS);
      await lu(p);
      pb.push(egal(['N° 1 | 5 / +5 km | +300 m / 0 m | ≈ 8 h 18 / 00:48:00', 'N° 2 | 12 / +7 km | 0 m / −100 m | ≈ 9 h / 01:30:00', 'Arrivée | 20 / +8 km | +240 m / −440 m | 10 h 02 / 02:32:24'], await tableau(p),
        'ravitaillements (' + w + ' px) : distance, D+ et D− depuis le précédent, passage estimé ; l\'arrivée à l\'objectif, sans « ≈ »'));
      pb.push(egal('≈ : estimé d\'après ton objectif, réparti selon le km-effort.' + FIN, await note(p), 'note : d\'où viennent les heures'));
      // Toucher une ligne : le tronçon en valeur ; la retoucher montre tout.
      const etat = () => p.evaluate(() => ({ choisies: [...document.querySelectorAll('.lp-ligne')].map(l => l.getAttribute('aria-pressed')),
        voiles: [...document.querySelectorAll('.tr-voile')].map(v => (v.hidden ? null : v.style.width)), traits: document.querySelectorAll('.tr-carte .leaflet-overlay-pane path').length }));
      pb.push(egal({ choisies: ['false', 'false', 'false'], voiles: [null, null], traits: 5 }, await etat(), 'au départ : aucun tronçon choisi ; carte : tracé, départ, arrivée, deux ravitaillements'));
      await p.locator('.lp-ligne').nth(1).click();
      pb.push(egal({ choisies: ['false', 'true', 'false'], voiles: ['25%', '40%'], traits: 6 }, await etat(), 'ligne touchée : km 5 à 12 sur le profil et la carte, le reste voilé'));
      await p.locator('.lp-ligne').nth(0).focus(); await p.keyboard.press('Enter');
      pb.push(egal({ choisies: ['true', 'false', 'false'], voiles: ['0%', '75%'], traits: 6 }, await etat(), 'clavier : une autre ligne la remplace'));
      await p.locator('.lp-ligne').nth(0).click();
      pb.push(egal({ choisies: ['false', 'false', 'false'], voiles: [null, null], traits: 5 }, await etat(), 'ligne retouchée : tout le parcours'));
      pb.push(egal([false, true], await p.evaluate(() => [document.documentElement.scrollWidth > innerWidth, [...document.querySelectorAll('.lp-ligne > span')].every(s => s.scrollWidth <= s.clientWidth + 1)]), 'rien ne dépasse (' + w + ' px)'));
      pb.push(egal([], erreurs, 'ravitaillements (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    }
    // 2. Les heures : la stratégie fait foi ; un ravitaillement hors de ses tronçons est estimé entre deux ; Finisher, sans stratégie : pas de colonne Passage ;
    //    sans heure de départ : le temps de course seul ; départ à 23 h : le jour quand il change ; course courue : pas de passage.
    const STRAT = 'Stratégie\n## Départ · km 0 à 5\n- Passage visé : 0:50:00\n\n## Suite · km 5 à 20\n- Passage visé : 2:40:00';
    const cas = [
      ['stratégie', { strategie: STRAT }, ['8 h 20 / 00:50:00', '≈ 9 h 04 / 01:34:00', '10 h 10 / 02:40:00'], 'Passages de ta stratégie ; ≈ : estimés entre deux selon le km-effort.' + FIN],
      ['Finisher', { objectif: 'Finisher' }, null, FIN.trim()],
      ['Sub, sans heure de départ', { objectif: 'Sub 02:32:24', heure: null }, ['≈ 00:48:00', '≈ 01:30:00', '02:32:24'], '≈ : estimé d\'après ton objectif, réparti selon le km-effort.' + FIN],
      ['départ à 23 h', { heure: '23:00:00' }, ['≈ 23 h 48 / 00:48:00', '≈ lun. 0 h 30 / 01:30:00', 'lun. 1 h 32 / 02:32:24'], '≈ : estimé d\'après ton objectif, réparti selon le km-effort.' + FIN],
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
      await p.click('[data-lp="saisir"]'); await p.waitForSelector('.fc-fiche');
      pb.push(egal(true, await p.evaluate(() => { const c = document.getElementById('fc-ravitaillements_km'); return !!c && c.getBoundingClientRect().height > 0; }), '« Ajouter les ravitaillements » : la fiche s\'ouvre, le champ visible'));
      pb.push(egal([], erreurs, 'sans ravitaillement, erreurs JavaScript'));
      await ctx.close();
    }
    return pb;
  }
};
