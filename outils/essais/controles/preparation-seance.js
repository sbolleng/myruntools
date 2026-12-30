// Contrôles du banc d'essai (voir ../essais.js) : une seule fenêtre pour toute séance (audit n° 2, lot 6 : C10, C43, C44),
// d'où qu'elle vienne et d'où qu'on l'ouvre (spécification Préparation, § 5.5 ; design, § 1, « Le crayon d'une fenêtre »).
const { ouvrir, PARIS, jeuObjectif, pause, egal } = require('../commun');

module.exports = {
  async fenetreSeance(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const S = (i, date, o) => Object.assign({ id: i, utilisateur: moi, date, type: 'run', libelle: 'Footing', faite: false, duree_s: 3600, distance_km: 10, intensite: 'facile', etat: 'acceptee', course: null }, o);
    const FAITE = { faite: true, duree_reelle_s: 3500, distance_reelle_km: 10.2 };
    const jeu = () => { const d = JSON.parse(JSON.stringify(db)); d.ecritures = [];
      d.seances = [S('ia-a', '2026-10-20', { origine: 'ia' }), S('ma-a', '2026-10-21', { origine: 'saisie' }), S('ia-n', '2026-10-19', Object.assign({ origine: 'ia', ressenti: 9, sensations: 3 }, FAITE)), S('ma-n', '2026-10-18', Object.assign({ origine: 'saisie', ressenti: 9 }, FAITE)),
        S('ia-s', '2026-10-17', Object.assign({ origine: 'ia' }, FAITE)), S('im-s', '2026-10-16', Object.assign({ origine: 'import', intensite: null }, FAITE))];
      return d; };
    // Le crayon : le bouton qui précède la croix, sur la même ligne, à moins de 1 rem d'elle ; rien d'autre qui porte un crayon dans la fenêtre.
    const crayon = p => p.evaluate(() => { const vus = q => [...document.querySelectorAll(q)].filter(e => e.getClientRects().length).pop();
      const pan = vus('[role="dialog"]'), croix = [...pan.querySelectorAll('.is-fermer')].filter(e => e.getClientRects().length)[0], c = [...pan.querySelectorAll('button[aria-label="Modifier la séance"]')].filter(e => e.getClientRects().length);
      if (!c.length) return 'aucun';
      const a = c[0].getBoundingClientRect(), b = croix.getBoundingClientRect();
      return c.length === 1 && Math.abs(a.top - b.top) < 1 && b.left - a.right > 0 && b.left - a.right < 16 ? 'à gauche de la croix' : 'ailleurs'; });
    const etat = async p => ({ crayon: await crayon(p), saisie: await p.locator('[role="dialog"] input:visible').count() > 0,
      bas: await p.evaluate(() => { const b = [...document.querySelectorAll('.cal-pied .mrt-btn, .mc-pied .mrt-btn')].filter(e => e.getClientRects().length); return b.map(e => e.textContent).join(); }),
      deplacer: await p.locator('.cal-lire-jour [data-act="deplacer"]:visible').count(), noter: await p.locator('[data-act="noter"]:visible').count(),
      ua: / UA\b|Charge/.test(await p.innerText('[role="dialog"]')) });
    const LECTURE = { crayon: 'à gauche de la croix', saisie: false, bas: '', deplacer: 0, noter: 0, ua: false };
    const ATTENDU = {
      'ia-a': Object.assign({}, LECTURE, { crayon: 'aucun', bas: 'Marquer comme faite', deplacer: 1 }),
      'ma-a': Object.assign({}, LECTURE, { bas: 'Marquer comme faite', deplacer: 1 }),
      'ia-n': LECTURE, 'ma-n': LECTURE,
      'ia-s': Object.assign({}, LECTURE, { crayon: 'aucun', saisie: true, bas: 'Enregistrer' }),
      'im-s': Object.assign({}, LECTURE, { noter: 1 })
    };
    const NOM = { 'ia-a': 'de l\'IA à faire', 'ma-a': 'saisie à la main, à faire', 'ia-n': 'de l\'IA faite et notée', 'ma-n': 'saisie à la main, faite et notée', 'ia-s': 'de l\'IA faite, sans effort noté', 'im-s': 'importée, sans effort noté' };
    for (const largeur of [390, 1200]) {
      const d = jeu(), o = await ouvrir(nav, 'calendrier.html#mois', largeur, d, {}, PARIS);
      for (const k of Object.keys(ATTENDU)) {
        await o.p.evaluate(k => document.querySelector('[data-edit="' + k + '"]').click(), k); await o.p.waitForSelector('.cal-seance');
        pb.push(egal(ATTENDU[k], await etat(o.p), 'séance ' + NOM[k] + ', ' + largeur + ' px'));
        await o.p.click('.cal-barre [data-act="annuler"]'); await o.p.waitForSelector('.cal-seance', { state: 'detached' });
      }
      if (largeur === 1200) {
        // Les mots de l'effort (l'effort, pas un type de séance) ; « Noter l'effort » ouvre la saisie ; une séance saisie à la main se déplace et se marque faite sans son formulaire.
        pb.push(egal(['Très facile', 'Facile', 'Soutenu', 'Difficile', 'Très difficile', 'Maximal'], await o.p.evaluate(() => [2, 4, 6, 8, 9, 10].map(n => window.mrtPreparation.niveauRessenti(n)[1])), 'effort perçu : six mots, du plus facile au maximal'));
        await o.p.click('[data-edit="im-s"]'); await o.p.click('[data-act="noter"]');
        pb.push(egal([true, true, 'Enregistrer'], [await o.p.isVisible('.cal-curseur'), await o.p.isVisible('.cal-saisie'), (await etat(o.p)).bas], '« Noter l\'effort » : la saisie, le curseur en vue'));
        await o.p.click('.cal-barre [data-act="annuler"]'); await o.p.waitForSelector('.cal-seance', { state: 'detached' });
        await o.p.click('[data-edit="ma-a"]'); await o.p.click('[data-act="deplacer"]'); await o.p.fill('.cal-deplacer [name="jour"]', '2026-10-22'); await o.p.press('.cal-deplacer [name="jour"]', 'Enter');
        await o.p.waitForSelector('.cal-seance', { state: 'detached' }); await pause();
        if (await o.p.locator('.mrt-dialogue').count()) await o.p.click('.mrt-dialogue [data-r="oui"]');
        pb.push(egal([{ date: '2026-10-22', date_prevue: '2026-10-21' }], d.ecritures.filter(e => e.table === 'seances' && e.methode === 'PATCH').map(e => e.corps), 'saisie à la main : « Déplacer », Entrée : déplacée aussitôt, son jour prévu gardé'));
        d.ecritures = []; await pause();
        await o.p.click('[data-edit="ma-a"]'); await o.p.click('[data-act="marquer"]'); await o.p.waitForSelector('.cal-feuille-retour');
        pb.push(egal([[{ faite: true }], false], [d.ecritures.filter(e => e.table === 'seances' && e.methode === 'PATCH').map(e => e.corps), / UA\b|Charge/.test(await o.p.innerText('.cal-feuille-retour'))], 'saisie à la main : « Marquer comme faite », puis la feuille « Effort et sensations », sans charge'));
        await o.p.click('.cal-feuille-retour [data-fermer]'); await o.p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
        // Un commentaire et une description : chacun son compteur.
        await o.p.click('[data-edit="ma-n"]'); await o.p.click('[data-act="modifier"]'); await o.p.fill('.cal-seance [name="commentaire"]', 'Bonnes jambes');
        pb.push(egal(['0/800', '13/300'], await o.p.locator('.cal-seance .cal-compteur').allTextContents(), 'saisie : le commentaire ne compte pas dans la description'));
      }
      pb.push(egal([], o.erreurs, 'fenêtre d\'une séance, ' + largeur + ' px : erreurs JavaScript'));
      await o.ctx.close();
    }
    // Depuis Ma nutrition : la même fenêtre dans sa feuille, sans « Modifier la séance » en titre, les traits de l'intensité dessinés.
    for (const [k, n] of [['ia-a', 'de l\'IA à faire'], ['ma-n', 'saisie à la main, faite et notée']]) {
      const d = jeu(); Object.assign(d.profils[0], { sexe: 'homme', naissance: '1986-03-15', poids: 70, taille: 175, activite: 'peu' }); d.seances = d.seances.filter(s => s.id === k).map(s => Object.assign(s, { date: '2026-10-20' }));
      const o = await ouvrir(nav, 'nutrition.html', 390, d, {}, PARIS);
      await o.p.click('[data-act="seance"][data-id="' + k + '"]'); await o.p.waitForSelector('.nu-feuille .cal-lire');
      pb.push(egal([ATTENDU[k], false, 'Footing', true], [await etat(o.p), await o.p.isVisible('#nu-feuille-titre'), await o.p.evaluate(() => document.getElementById(document.querySelector('.nu-feuille').getAttribute('aria-labelledby')).textContent),
        await o.p.evaluate(() => { const b = document.querySelector('.nu-feuille .cal-int b.on'); return b && getComputedStyle(b).width === '3px'; })], 'Ma nutrition, séance ' + n + ' : la même fenêtre'));
      if (k === 'ma-n') { await o.p.click('[data-act="modifier"]'); pb.push(egal(['aucun', true, 'Enregistrer'], (e => [e.crayon, e.saisie, e.bas])(await etat(o.p)), 'Ma nutrition : ✎ passe à la saisie')); }
      pb.push(egal([], o.erreurs, 'Ma nutrition, séance : erreurs JavaScript'));
      await o.ctx.close();
    }
    // Page à plusieurs zones (design, § 1) : la page d'une course se modifie par « Modifier la course », sans crayon ; juste à gauche de la croix, à la même place que le crayon d'une fenêtre.
    const o = await ouvrir(nav, 'course.html?id=' + id(3), 390, jeu(), {}, PARIS);
    await o.p.waitForSelector('.pc-titre');
    pb.push(egal([true, 1, 0], await o.p.evaluate(() => { const a = document.querySelector('[data-ob="ajuster"]').getBoundingClientRect(), b = document.querySelector('.pc-fermer').getBoundingClientRect();
      return [Math.abs((a.top + a.bottom) - (b.top + b.bottom)) < 4 && b.left - a.right > 0 && b.left - a.right < 16, document.querySelectorAll('.pc-barre [data-ob="ajuster"]').length, document.querySelectorAll('.pc-tete .mrt-rond, #course .mrt-rond').length]; }), 'page d\'une course : « Modifier la course » juste à gauche de la croix, aucun crayon'));
    await o.ctx.close();
    return pb;
  }
};
