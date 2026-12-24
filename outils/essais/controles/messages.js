// Contrôles du banc d'essai (voir ../essais.js) : le message d'une fenêtre à bouton collé en bas (design, § 1) se lit en Alerte au-dessus de ce bouton, où qu'on en soit dans la fenêtre.
const { ouvrir, reglage, modifier, toutModifier, jeuObjectif, PARIS, egal, pause } = require('../commun');

module.exports = {
  async messages(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0), U = db.profils[0].id;
    const jeu = maj => { const d = JSON.parse(JSON.stringify(db)); d.persister = true; d.ecritures = [];
      d.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Préparation', 'Calendrier', 'Nutrition', 'Palmarès', 'Profil', 'Stats']; if (maj) maj(d); return d; };
    // Séance du plan du 17 octobre et séance hors plan importée le 15.
    const semaine = d => { d.activites = []; d.seances = [{ id: 's-plan', utilisateur: U, date: '2026-10-17', type: 'run', libelle: 'Footing', faite: false, distance_km: 8, origine: 'saisie' },
      { id: 's-imp', utilisateur: U, date: '2026-10-15', type: 'run', libelle: 'Endurance du soir', faite: true, distance_reelle_km: 12, duree_reelle_s: 3600, origine: 'import', realise_provenance: 'export' }]; };
    const repas = d => { Object.assign(d.profils[0], { sexe: 'homme', naissance: '1986-03-15', poids: 70, taille: 175, activite: 'peu' }); d.aliments = [{ id: 'al-1', utilisateur: U, nom: 'Riz cuit', unite: '100g', kcal: 130, proteines: 2.7, glucides: 28, lipides: 0.3 }];
      d.repas_lignes = [{ id: 'rl-1', utilisateur: U, date: '2026-10-20', repas: 'midi', aliment: 'al-1', nom: 'Riz cuit', quantite: 200, kcal: 260, proteines: 5.4, glucides: 56, lipides: 0.6 }]; };
    const PANNE = 'Enregistrement impossible pour l\'instant.', SEM = 'calendrier.html#semaines=2026-10-12';
    const seance = async p => { await p.click('[data-carte="s-plan"] [data-edit]'); await p.waitForSelector('.cal-seance'); };
    // quoi, page, données, message attendu, la fenêtre à ouvrir, le bouton touché, panne : la base refuse l'écriture, la fenêtre si le bouton n'y est pas, enHaut.
    const CAS = [
      ['Effort et sensations, sans effort', SEM, semaine, 'Note ton effort perçu pour enregistrer la séance faite.', async p => { await p.click('[data-carte="s-plan"] input[data-fait]'); await p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on'); }, '.cal-feuille-retour [type="submit"]'],
      ['Effort et sensations, panne', SEM, semaine, PANNE, async p => { await p.click('[data-carte="s-plan"] input[data-fait]'); await p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on'); await p.click('.cal-feuille-retour .ps-choix[data-id=""]'); await p.fill('.cal-feuille-retour .cal-curseur', '4'); }, '.cal-feuille-retour [type="submit"]', true],
      ['séance, sans effort', SEM, semaine, 'Note ton effort perçu pour marquer la séance faite.', async p => { await seance(p); await modifier(p); await p.click('.cal-seance [data-quand="passee"]'); }, '.cal-seance [type="submit"]'],
      ['séance en lecture, « Supprimer » refusé', SEM, semaine, PANNE, async p => { await seance(p); await p.click('.cal-seance [data-act="supprimer"]'); }, '.mrt-dialogue [data-r="oui"]', true, '.cal-seance'],
      ['séance à faire, « Marquer comme faite » refusé', SEM, semaine, PANNE, async p => { await seance(p); }, '.cal-seance [data-act="marquer"]', true],
      ['Associer une séance, panne', SEM, d => { semaine(d); d.seances[1].date = '2026-10-12'; }, 'Association impossible pour l\'instant.', async p => { await seance(p); await p.click('[data-associer-f]'); await p.click('.as-feuille .ps-choix'); }, '[data-associer-ok]', true],
      ['Régler les phases, panne', 'preparation.html', null, PANNE, async p => { await p.waitForSelector('[data-reglages]'); await reglage(p, '[data-preparer]'); await p.waitForSelector('.cal-preparer'); }, '.cal-preparer [data-act="enregistrer"]', true],
      ['repas, panne', 'nutrition.html', repas, PANNE, async p => { await p.click('.nu-ligne:has-text("Riz cuit")'); await p.waitForSelector('.nu-modifier'); await p.fill('.nu-modifier .nu-qte', '3'); }, '.nu-modifier [type="submit"]', true],
      ['aliment libre, sans nom', 'nutrition.html', repas, 'Écris le nom de l\'aliment.', async p => { await p.locator('.nu-journal .mrt-rond').first().click(); await p.click('[data-source="libre"]'); await p.waitForSelector('#nu-libre'); }, '[form="nu-libre"]', false, null, true],
      ['fiche d\'une course, panne', 'course.html?id=' + id(3), null, PANNE, async p => { await toutModifier(p); await p.waitForSelector('.fc-fiche'); }, '.fc-plein', true],
      ['zone d\'une course, panne', 'course.html?id=' + id(3), null, PANNE, async p => { await p.click('[data-z="objectif"]'); await p.waitForSelector('.fc-zone'); }, '.fc-zone [type="submit"]', true]
    ];
    async function voir([quoi, page, maj, texte, ouvre, bouton, panne, fenetre, enHaut], largeur) {
      const d = jeu(maj), { p, ctx } = await ouvrir(nav, page, largeur, d, {}, PARIS), qui = quoi + ' (' + largeur + ' px)';
      p.setDefaultTimeout(8000);
      try {
        await p.setViewportSize({ width: largeur, height: 640 }); // un écran court : la fenêtre défile
        await ouvre(p); await pause();
        if (panne) d.panne = true;
        await p.evaluate(h => document.querySelectorAll('.mc-panneau, .cal-panneau, .cal-voile').forEach(x => { x.scrollTop = h ? 0 : x.scrollHeight; }), !!enHaut); // tout en bas, comme après la saisie (enHaut : à l'ouverture)
        await p.click(bouton);
        const r = await p.waitForFunction(([b, f]) => {
          const h = document.querySelector(f || b), z = h && (f ? h : h.closest('.mc-panneau, .cal-panneau')), m = z && [...z.querySelectorAll('.cal-msg, .fc-msg, .nu-msg')].find(x => x.textContent.trim() && !x.querySelector('.mrt-patience') && !/…$/.test(x.textContent));
          if (!m) return null;
          const t = m.getBoundingClientRect(), e = document.elementFromPoint((t.left + t.right) / 2, (t.top + t.bottom) / 2), bt = f ? null : h.getBoundingClientRect();
          const temoin = document.createElement('i'); temoin.style.color = 'var(--red)'; m.after(temoin); const alerte = getComputedStyle(temoin).color; temoin.remove();
          return { alerte: getComputedStyle(m).color === alerte, texte: m.textContent.replace(/[\u00a0\u202f]/g, ' '), vu: !!e && (e === m || m.contains(e)), audessus: !bt || (t.bottom <= bt.top && bt.top - t.bottom < 20), aligne: !bt || Math.abs(t.left - bt.left) < 1 || (!!h.closest('.fc-zone') && Math.abs(t.right - bt.right) < 1) };
        }, [bouton, fenetre || ''], { timeout: 8000 }).then(x => x.jsonValue());
        pb.push(egal({ alerte: true, texte, vu: true, audessus: true, aligne: true }, r, qui + ' : le message, en Alerte, sous les yeux, juste au-dessus du bouton'));
        // « Associer » a les marges du contenu, comme les autres boutons du bas.
        if (quoi.startsWith('Associer')) pb.push(egal([0, 0], await p.evaluate(() => { const b = document.querySelector('[data-associer-ok]').getBoundingClientRect(), l = document.querySelector('.as-feuille .ps-groupe-l').getBoundingClientRect(); return [Math.round(b.left - l.left), Math.round(l.right - b.right)]; }), qui + ' : le bouton, aligné sur la liste'));
      } catch (e) { pb.push(qui + ' : ' + String(e.message).split('\n')[0]); }
      await ctx.close();
    }
    const file = [390, 1200].flatMap(l => CAS.map(c => [c, l]));
    await Promise.all([1, 2, 3, 4].map(async () => { while (file.length) await voir(...file.shift()); }));
    return pb;
  }
};
