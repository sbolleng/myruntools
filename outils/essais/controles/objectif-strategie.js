// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { ouvrirParcours, volet, chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER, toutModifier } = require('../commun');

module.exports = {
  // Objectif : la page d'une course en modale (module-objectif-specification.md, § 3.4 et § 10).
  async modale(nav, db0) {
    const { db, id } = jeuObjectif(db0);
    const pb = [];
    const ouverte = p => p.evaluate(() => !!document.querySelector('.mc-voile'));
    // Ordinateur : ouverture depuis la feuille de route, la page reste dessous, la croix et Échap ferment, le défilement revient.
    let { p, ctx, erreurs } = await ouvrir(nav, 'objectif.html', 1200, db, {}, PARIS);
    await toucher(p, '.ob-et:nth-child(3) .ob-info');
    await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal({ titre: 'Trail des Gorges', barre: ['ajuster', 'zone', 'zone', 'zone', 'bloc', 'bloc', 'zone', 'modifier', 'plus', 'agenda', 'supprimer', 'fermer'], retour: 0, cartes: 6, fond: true, defilement: 'hidden' }, await p.evaluate(() => ({
      titre: document.querySelector('.pc-titre').firstChild.textContent.trim(), barre: [...document.querySelectorAll('.pc-barre [data-ob]')].map(b => b.dataset.ob), retour: document.querySelectorAll('.pc-retour').length,
      cartes: document.querySelectorAll('.ob-et').length, fond: getComputedStyle(document.querySelector('.mc-voile')).backgroundColor !== 'rgba(0, 0, 0, 0)',
      defilement: getComputedStyle(document.documentElement).overflow })), 'ordinateur : modale ouverte, feuille de route dessous'));
    // Course suivante, puis précédente : la modale change de course sans se fermer ni ajouter d'entrée d'historique.
    const longueur = await p.evaluate(() => history.length);
    await p.click('.pc-nav .is-suivante');
    pb.push(egal(['Trail des Cimes', id(4), longueur], await p.evaluate(() => [document.querySelector('.pc-titre').firstChild.textContent.trim(), history.state.mrtCourse, history.length]),
      'course suivante : dans la modale, historique inchangé'));
    await p.click('.pc-nav .is-precedente');
    pb.push(egal('Trail des Gorges', await p.evaluate(() => document.querySelector('.pc-titre').firstChild.textContent.trim()), 'course précédente : dans la modale'));
    await p.keyboard.press('Escape');
    await p.waitForSelector('.mc-voile', { state: 'detached' });
    pb.push(egal([false, 'objectif.html'], [await ouverte(p), p.url().split('/').pop()], 'Échap ferme la modale'));
    // La croix, le retour et la zone autour ferment aussi ; fermer par l'interface revient en arrière dans l'historique.
    await toucher(p, '.ob-et:first-child .ob-info');
    await p.waitForSelector('.mc-panneau .pc-titre');
    await p.click('.pc-fermer'); await p.waitForSelector('.mc-voile', { state: 'detached' });
    await toucher(p, '.ob-et:first-child .ob-info');
    await p.waitForSelector('.mc-panneau .pc-titre');
    await p.keyboard.press('Escape'); await p.waitForSelector('.mc-voile', { state: 'detached' });
    await toucher(p, '.ob-et:first-child .ob-info');
    await p.waitForSelector('.mc-panneau .pc-titre');
    await p.mouse.click(10, 10); await p.waitForSelector('.mc-voile', { state: 'detached' });
    pb.push(egal([false, true], [await ouverte(p), await p.evaluate(() => getComputedStyle(document.documentElement).overflow !== 'hidden')], 'croix, Échap et clic autour : ferment la modale'));
    // Clic modifié (nouvel onglet) : le lien garde son comportement habituel.
    pb.push(egal('course.html?id=' + id(1), await p.evaluate(() => document.querySelector('.ob-et:first-child .ob-nom a').getAttribute('href')), 'le lien d\'une course garde son adresse'));
    pb.push(egal([], erreurs, 'modale, ordinateur, erreurs JavaScript'));
    await ctx.close();

    // Adresse d'une course ouverte directement : feuille de route dessous ; fermer y reste.
    ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + id(3), 1200, db, {}, PARIS));
    pb.push(egal([6, 'Trail des Gorges'], await p.evaluate(() => [document.querySelectorAll('.ob-et').length, document.title.split(' · ')[0]]), 'adresse d\'une course : feuille de route dessous, modale dessus'));
    await p.click('.pc-fermer'); await p.waitForSelector('.mc-voile', { state: 'detached' });
    pb.push(egal([false, 6], [await ouverte(p), await p.locator('.ob-et').count()], 'adresse d\'une course : fermer laisse la feuille de route'));
    pb.push(egal([], erreurs, 'adresse d\'une course, erreurs JavaScript'));
    await ctx.close();

    // Téléphone : plein écran, qui monte du bas ; la croix ferme.
    ({ p, ctx, erreurs } = await ouvrir(nav, 'objectif.html', 390, db, {}, PARIS));
    await toucher(p, '.ob-et:nth-child(3) .ob-info');
    await p.waitForSelector('.mc-panneau .pc-titre');
    await p.waitForFunction(() => !document.getAnimations().length);
    const f = await p.evaluate(() => { const b = document.querySelector('.mc-panneau').getBoundingClientRect();
      return { haut: Math.round(b.top), gauche: Math.round(b.left), droite: Math.round(innerWidth - b.right), bas: Math.round(innerHeight - b.bottom), debordement: document.documentElement.scrollWidth > innerWidth }; });
    pb.push(egal({ haut: 0, gauche: 0, droite: 0, bas: 0, debordement: false }, f, 'téléphone : plein écran'));
    await p.click('.pc-fermer'); await p.waitForSelector('.mc-voile', { state: 'detached' });
    pb.push(egal(false, await ouverte(p), 'téléphone : la croix ferme'));
    pb.push(egal([], erreurs, 'modale, téléphone, erreurs JavaScript'));
    await ctx.close();

    // Calendrier et Accueil : même modale, retour qui nomme la page d'origine.
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#annee', 1200, db, {}, PARIS));
    await p.click('.cal-a-j[data-course="' + id(3) + '"]');
    await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal(true, await p.evaluate(() => !!document.querySelector('.cal-a-blocs') && !!document.querySelector('.mc-panneau')), 'Calendrier : modale au-dessus du calendrier'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, db, {}, PARIS));
    await p.click('.ac-course');
    await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal(true, await p.evaluate(() => !!document.querySelector('.ac-bloc') && !!document.querySelector('.mc-panneau')), 'Accueil : modale au-dessus de la page'));
    await ctx.close();
    return pb;
  },
  // Objectif : saisie et édition d'une course à venir (module-objectif-specification.md, § 3.7 et § 10).
  // Objectif, § 3.10 : Proposer une stratégie ; la fonction est remplacée par une réponse fixe, sans coût.
  async strategie(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    db.courses.find(c => c.id === id(3)).ravitaillements_km = [12, 25, 38];
    db.courses.find(c => c.id === id(2)).format = null;
    db.aliments = [{ id: 'al-1', utilisateur: moi, nom: 'Gel coco', portion: '1 pièce', kcal: 90, proteines: 0, glucides: 22, lipides: 0, favori: true },
      { id: 'al-2', utilisateur: moi, nom: 'Pain', portion: '100 g', kcal: 250, proteines: 8, glucides: 50, lipides: 1, favori: false }];
    db.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', fc_max: 186, fragiles: 'genou' }]; db.profils[0].fc_repos = 52;
    // La fonction rend la stratégie et, dans la même réponse, son résumé pour le mode course (§ 3.11).
    const REPONSE = { strategie: 'Partir à l\'économie jusqu\'au km 12.\n- Marcher dès 15 % de pente.', boire_manger: '- 60 g de glucides par heure.',
      troncons: [{ du_km: 0, au_km: 12, temps_s: 5400, allure: '7:30' }, { du_km: 12, au_km: 45, temps_s: 23400, allure: '9:05' }], eau_ml_h: 500, glucides: '60 g par heure', consigne: 'Marche dès 15 %' };
    const copie = rep => { const d = JSON.parse(JSON.stringify(db)); d.persister = true; d.ecritures = []; d.appels = [];
      d.relais = corps => { d.appels.push(corps); return rep || { status: 200, body: REPONSE }; }; return d; };
    const etat = p => p.evaluate(() => {
      const t = x => (x ? x.textContent.replace(/\s+/g, ' ').trim() : null), q = s => document.querySelector(s);
      const b = q('[data-st="proposer"]');
      return { ravitos: q('.lp-ravitos') ? [...document.querySelectorAll('.lp-ravitos .lp-ligne')].map(l => t(l.querySelector('.lp-n .lp-h'))).join(' · ') : null, strategie: [t(q('.pc-st-tete')), t(q('.pc-st-texte'))], bouton: b ? [b.getAttribute('aria-label') || t(b), b.disabled, b.hidden] : null, msg: t(q('.st-msg')),
        proposition: q('.st-proposition') ? !q('.st-proposition').hidden : null, titres: [...document.querySelectorAll('.st-texte .pc-sous-titre')].map(t),
        parcours: !!q('#parcours') && !q('#parcours').hidden };
    });

    // Tant qu'une proposition attend : pastilles (choisie : *), nouvelle visible, actuelle visible, boutons du pied, à l'écran, côte à côte.
    const choixStrategie = p => p.evaluate(() => { const vu = x => !!x && x.getBoundingClientRect().height > 0, q = s => document.querySelector(s), l = s => [...document.querySelectorAll(s)].filter(vu);
      const b = l('.st-ok .mrt-btn'), r = b.map(x => x.getBoundingClientRect());
      return [l('.st-vues button').map(x => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? ' *' : '')), vu(q('.st-proposition')), vu(q('.pc-st-texte')), b.map(x => x.textContent),
        b.length ? r.every(x => x.top >= 0 && x.bottom <= innerHeight) : null, b.length ? r[1].left - r[0].right > 0 && r[1].left - r[0].right < 16 && Math.abs(r[0].top - r[1].top) < 1 : null]; });

    // 1. Trail des Gorges : ravitaillements ; à droite du titre de la stratégie, « Refaire avec l'IA » et « Mode course » ; la proposition, « Nouvelle · Actuelle », puis « Remplacer ».
    let d = copie();
    let { p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(3), 1200, d, {}, PARIS);
    await p.waitForSelector('.pc-titre');
    let e = await etat(p);
    pb.push(egal({ ravitos: '12 · 25 · 38 · 45', strategie: ['Stratégie de courseRefaire avec l\'IAMode course', 'Partir prudemment jusqu\'au premier ravitaillement.'], bouton: ['Refaire avec l\'IA', false, false], msg: '', proposition: false, parcours: true },
      { ravitos: e.ravitos, strategie: e.strategie, bouton: e.bouton, msg: e.msg, proposition: e.proposition, parcours: e.parcours }, 'Trail des Gorges : ravitaillements, titre et ses actions, texte complet, Parcours ouvert'));
    const ordre = await p.evaluate(() => { const cl = el => [...el.children].map(x => x.className).filter(c => !/^tr-/.test(c));
      return [cl(document.querySelector('#parcours')), cl(document.querySelector('.pc-strategie')), cl(document.querySelector('.st-act'))]; });
    pb.push(egal([['mrt-rubrique', 'lp mrt-rubrique', 'pc-strategie mrt-rubrique'], ['pc-st-tete', 'st-zone', 'st-vues', 'st-proposition', 'pc-st-texte', 'st-ok mrt-pied-panneau'], ['mrt-btn mrt-ia', 'mrt-rond', 'mrt-btn']], ordre,
      'Parcours : ravitaillements puis stratégie (titre, message, pastilles, proposition, texte, pied) ; à droite du titre, « Refaire avec l\'IA », le crayon, « Mode course »'));
    // Ordinateur : les actions sur la ligne du titre, calées à droite.
    pb.push(egal([true, true], await p.evaluate(() => { const t = document.querySelector('.pc-st-tete'), a = document.querySelector('.st-act'), h = t.querySelector('.mrt-rub-titre');
      const rt = t.getBoundingClientRect(), ra = a.getBoundingClientRect(), rh = h.getBoundingClientRect();
      return [Math.abs(ra.right - rt.right) <= 1, Math.abs((ra.top + ra.bottom) / 2 - (rh.top + rh.bottom) / 2) <= 2]; }), 'ordinateur : les actions à droite du titre, sur sa ligne'));
    await p.click('[data-st="proposer"]');
    await p.waitForSelector('.st-proposition:not([hidden])');
    e = await etat(p);
    pb.push(egal({ titres: ['Boire et manger'], bouton: true, msg: '' }, { titres: e.titres, bouton: e.bouton[2], msg: e.msg }, 'proposition : présentée comme le texte en place, « Boire et manger » titrée ; le bouton masqué'));
    // Un seul texte à la fois ; le choix collé en bas, les deux boutons côte à côte ; rien d'écrit avant « Remplacer ».
    pb.push(egal([['Nouvelle *', 'Actuelle'], true, false, ['Garder l\'actuelle', 'Remplacer'], true, true], await choixStrategie(p), 'proposition en attente : « Nouvelle » choisie, son texte seul, « Garder l\'actuelle » et « Remplacer » côte à côte, à l\'écran'));
    await p.click('[data-st-vue="actuelle"]');
    pb.push(egal([['Nouvelle', 'Actuelle *'], false, true, ['Garder l\'actuelle', 'Remplacer'], true, true], await choixStrategie(p), '« Actuelle » : le texte en place, à la même place'));
    await p.click('[data-st="garder"]');
    e = await etat(p);
    pb.push(egal([[[], false, true, [], null, null], false, 0, 'Partir prudemment jusqu\'au premier ravitaillement.', true], [await choixStrategie(p), e.bouton[2], d.ecritures.length, d.courses.find(c => c.id === id(3)).strategie, await p.locator('[data-st="modifier"]').isVisible()], '« Garder l\'actuelle » : la proposition abandonnée, rien d\'écrit, « Refaire » et le crayon revenus'));
    await p.click('[data-st="proposer"]');
    await p.waitForSelector('.st-proposition:not([hidden])');
    d.appels.pop();
    pb.push(egal([false, false, true], await Promise.all(['proposer', 'modifier', 'mode-course'].map(x => p.locator('[data-st="' + x + '"]').isVisible())), 'proposition en attente : « Refaire » et le crayon ne se voient plus'));
    const cx = d.appels[0] && d.appels[0].contexte, brut = JSON.stringify(cx || {});
    pb.push(egal([1, false, false, false], [d.appels.length, /Trail des Gorges/.test(brut), /Mont-Clair/.test(brut), /Essai|@/.test(JSON.stringify(cx.profil || {}))], 'contexte : un appel, ni nom de course, ni lieu, ni nom du coureur'));
    pb.push(egal({ format: 'Trail long', distance_km: 45, dplus_m: 2100, objectif: '06:30:00', ravitaillements_km: [12, 25, 38], heure_depart: '07:30' },
      (({ format, distance_km, dplus_m, objectif, ravitaillements_km, heure_depart }) => ({ format, distance_km, dplus_m, objectif, ravitaillements_km, heure_depart }))(cx.course), 'contexte : la course'));
    pb.push(egal([[{ nom: 'Gel coco', portion: '1 pièce', kcal: 90, glucides_g: 22 }], 5, 'Z2 Endurance fondamentale : 132 à 146 bpm', false, 'genou'], [cx.aliments_favoris, (cx.profil.zones_cardiaques || []).length, (cx.profil.zones_cardiaques || [])[1], 'fc_max' in cx.profil || 'fc_repos' in cx.profil, cx.profil.points_fragiles], 'contexte : favoris seulement, profil'));
    await p.click('[data-st="ok"]');
    await p.waitForFunction(() => /Partir à l'économie/.test((document.querySelector('.pc-st-texte') || {}).textContent || ''));
    const texte = 'Stratégie\n' + REPONSE.strategie + '\n\nBoire et manger\n' + REPONSE.boire_manger;
    e = await etat(p);
    pb.push(egal([texte, false, false, true], [d.courses.find(c => c.id === id(3)).strategie, e.proposition, e.bouton[2], e.parcours], '« Remplacer » : la stratégie remplacée et rangée ; la proposition fermée, le bouton revenu, Parcours ouvert'));
    pb.push(egal([[], false, true, [], null, null], await choixStrategie(p), '« Remplacer » : ni pastilles, ni pied'));
    // Le résumé du mode course se range avec la stratégie, en une écriture ; l'écran s'ouvre complet, sans second appel.
    const ecrits = d.ecritures.filter(x => x.table === 'courses').map(x => Object.keys(x.corps).sort().join()), resume = d.courses.find(c => c.id === id(3)).strategie_course || {}, nA = d.appels.length;
    await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco-troncon');
    pb.push(egal([['strategie,strategie_course'], 2, true, 2, 0, 0], [ecrits, (resume.troncons || []).length, !!resume.source, await p.locator('.mco-troncon').count(), await p.locator('.mco-maj, .mco-propose').count(), d.appels.length - nA],
      '« Remplacer » : le résumé du mode course rangé avec la stratégie ; l\'écran s\'ouvre complet, sans second appel'));
    await p.click('[data-mco="fermer"]');
    // Texte structuré : « ## Titre » en gras, lignes « - » en liste, un ancien texte inchangé.
    const rendu = await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = window.mrtTexteStrategie('Stratégie\n## Départ · km 0 à 2,9\n- Descente de 131 m\n- Effort facile\n\nBoire et manger\n## Avant le départ\n- Dernier repas 3 h avant\n\nPartir prudemment.');
      return [[...d.querySelectorAll('.pc-st-partie')].map(x => x.textContent), [...d.querySelectorAll('.pc-st-titre')].map(x => x.textContent), [...d.querySelectorAll('li')].length, d.lastChild.tagName + ':' + d.lastChild.textContent]; });
    pb.push(egal([['Stratégie', 'Boire et manger'], ['Départ · km 0 à 2,9', 'Avant le départ'], 3, 'P:Partir prudemment.'], rendu, 'stratégie structurée : titres de partie et de tronçon, liste à puces, ancien texte inchangé'));
    pb.push(egal([], erreurs, 'proposer une stratégie, erreurs JavaScript'));
    await ctx.close();

    // 1 bis. Attente : trois traits à droite du titre, plus de phrase affichée ; retirés à la réponse.
    for (const [quoi, strategie, largeur] of [['avec une stratégie', 'Partir prudemment.', 1200], ['sans stratégie', null, 1200], ['avec une stratégie, téléphone', 'Partir prudemment.', 390], ['sans stratégie, téléphone', null, 390]]) {
      d = copie({ status: 200, body: REPONSE, attente: 1200 });
      d.courses.find(c => c.id === id(3)).strategie = strategie;
      ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(3), largeur, d, {}, PARIS));
      await p.waitForSelector('[data-st="proposer"]');
      await p.click('[data-st="proposer"]');
      await p.waitForSelector('.mrt-patience');
      if (CAPTURES) await p.locator('.pc-strategie').screenshot({ path: path.join(DOSSIER, 'captures', 'strategie-attente-' + (strategie ? 'refaire' : 'premiere') + '-' + largeur + '.png') });
      pb.push(egal({ nombre: 1, traits: 3, lu: 'Proposition en cours…', msg: '', droite: true, ligne: true, deborde: false }, await p.evaluate(() => {
        const t = document.querySelector('.mrt-patience'), r = t.getBoundingClientRect(), l = document.querySelector('.pc-st-tete .mrt-rub-titre'), m = document.createRange();
        m.selectNodeContents(l);
        const n = m.getBoundingClientRect();
        return { nombre: document.querySelectorAll('.mrt-patience').length, traits: t.querySelectorAll('.mrt-trait').length, lu: t.textContent, msg: document.querySelector('.st-msg').textContent,
          droite: r.left > n.right && r.left - n.right < 16, ligne: Math.abs((r.top + r.bottom) / 2 - (n.top + n.bottom) / 2) <= 3, deborde: document.documentElement.scrollWidth > window.innerWidth };
      }), 'attente ' + quoi + ' : les trois traits à droite, sur la même ligne, sans phrase'));
      await p.waitForSelector('.st-proposition:not([hidden])');
      pb.push(egal([0, []], [await p.locator('.mrt-patience').count(), erreurs], 'attente ' + quoi + ' : les traits retirés à la réponse'));
      await ctx.close();
    }

    // 2. Compte non pilote, panne : message, stratégie inchangée.
    for (const [rep, msg] of [[{ status: 403, body: { code: 'reserve' } }, 'Réservé aux comptes pilotes pour l\'instant.'], [{ status: 429, body: { code: 'plafond', prochaine: '2026-11-01' } }, 'Ton IA du mois est épuisée, elle revient le 1er nov.'], [{ status: 502, body: { code: 'ia' } }, 'La proposition n\'a pas abouti. Réessaie dans un moment.']]) {
      d = copie(rep);
      ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(3), 1200, d, {}, PARIS));
      await p.waitForSelector('[data-st="proposer"]');
      await p.click('[data-st="proposer"]');
      // Espaces insécables posés par la typographie du site : comparés comme des espaces simples.
      await p.waitForFunction(m => ((document.querySelector('.st-msg') || {}).textContent || '').replace(/[\u00a0\u202f]/g, ' ') === m, msg);
      e = await etat(p);
      pb.push(egal([msg, false, 'Partir prudemment jusqu\'au premier ravitaillement.'], [e.msg, e.proposition, d.courses.find(c => c.id === id(3)).strategie], 'réponse ' + rep.status + ' : message, stratégie inchangée'));
      await ctx.close();
    }

    // 3. Course courue : pas de bouton ; course sans format : bouton grisé et message.
    const courue = db.courses.find(c => c.etat === 'courue').id;
    ({ p, ctx } = await ouvrirParcours(nav, 'course.html?id=' + courue, 1200, copie(), {}, PARIS));
    await p.waitForSelector('.pc-titre');
    pb.push(egal(0, await p.locator('[data-st="proposer"]').count(), 'course courue : pas de bouton'));
    await ctx.close();
    ({ p, ctx } = await ouvrirParcours(nav, 'course.html?id=' + id(2), 1200, copie(), {}, PARIS));
    await p.waitForSelector('.pc-titre');
    e = await etat(p);
    pb.push(egal([['Proposer une stratégie avec l\'IA', true, false], 'Indique d\'abord la distance et le format de la course.', null, ['Stratégie de courseProposer une stratégie avec l\'IAÉcrire moi-même', null]], [e.bouton, e.msg, e.ravitos, e.strategie],
      'Corrida de Noël sans format, sans stratégie : le titre, dessous la pastille grisée et « Écrire moi-même », message ; pas de ravitaillements'));
    await ctx.close();

    // 4. Fiche d'édition : un ravitaillement corrigé (détail de la saisie : lecture-parcours.js, « lieuxRavitaillements »).
    d = copie();
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(3), 1200, d, {}, PARIS));
    await toutModifier(p); await p.waitForSelector('.fc-fiche');
    await ouvrirBloc(p, 'parcours');
    pb.push(egal(['12', '25', '38'], await p.evaluate(() => [...document.querySelectorAll('.sp-ligne [data-rv="km"]')].map(x => x.value)), 'fiche : une ligne par ravitaillement'));
    await p.locator('.sp-ligne [data-rv="km"]').nth(1).fill('20,5');
    await p.click('.fc-plein');
    await p.waitForSelector('.fc-fiche', { state: 'detached' });
    pb.push(egal([12, 20.5, 38], d.courses.find(c => c.id === id(3)).ravitaillements_km, 'fiche : « 20,5 » rangé'));
    // La page s'affiche d'abord telle quelle, puis se relit : on attend la relecture (sans elle, l'attente échoue).
    await volet(p); await p.waitForFunction(() => /20,5/.test((document.querySelector('.lp-ravitos') || {}).textContent || ''), null, { timeout: 8000 });
    pb.push(egal('12 · 20,5 · 38 · 45', (await etat(p)).ravitos, 'page : les nouveaux ravitaillements'));
    pb.push(egal([], erreurs, 'fiche, ravitaillements, erreurs JavaScript'));
    await ctx.close();

    // 5. Tracé en tronçons : une montée de 200 m sur 2 km, puis la descente.
    ({ p, ctx } = await ouvrirParcours(nav, 'course.html?id=' + id(3), 1200, copie(), {}, PARIS));
    await p.waitForSelector('.pc-titre');
    const tr = await p.evaluate(() => {
      const pts = [];
      for (let i = 0; i <= 400; i++) { const km = i / 100; pts.push([45, 4, km <= 2 ? 500 + km * 100 : 900 - km * 100, km, false]); }
      const r = window.mrtStrategie.troncons(pts);
      return [r.par_km.length, r.par_km[0].pente_pct, r.montees_descentes.map(x => x.sens + ' ' + x.du_km + '-' + x.au_km + ' ' + x.denivele_m)];
    });
    pb.push(egal([4, 9.9, ['montée 0-2 198', 'descente 2-4 198']], tr, 'tronçons : 4 km, pente de 10 % (altitude lissée sur 50 m), une montée et une descente de 200 m'));
    await ctx.close();

    // 6. Téléphone : la proposition sur toute la largeur, rien ne dépasse.
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(3), 390, copie(), {}, PARIS));
    await p.waitForSelector('[data-st="proposer"]');
    await p.click('[data-st="proposer"]');
    await p.waitForSelector('.st-proposition:not([hidden])');
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'strategie-telephone.png'), fullPage: true });
    pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), 'téléphone : rien ne dépasse'));
    pb.push(egal([], erreurs, 'téléphone, erreurs JavaScript'));
    await ctx.close();

    // 7. Longue proposition : au milieu de la lecture, les pastilles restent sous la barre du haut et le choix en bas ; un texte plus court ramène au titre.
    const LONGUE = { strategie: Array.from({ length: 30 }, (_, i) => '## Tronçon ' + (i + 1) + '\n- Effort facile, relance sur le plat.\n- Marcher dès 15 % de pente.').join('\n\n'), boire_manger: '- 60 g de glucides par heure.' };
    for (const largeur of [1200, 390]) {
      d = copie({ status: 200, body: LONGUE });
      ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(3), largeur, d, {}, PARIS));
      await p.waitForSelector('[data-st="proposer"]'); await p.click('[data-st="proposer"]'); await p.waitForSelector('.st-proposition:not([hidden])');
      await p.evaluate(() => { const m = document.querySelector('.mc-panneau'), t = document.querySelector('.st-proposition').getBoundingClientRect(); m.scrollTop += t.top + t.height * 0.3; });
      const colles = () => p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), m = r('.mc-panneau'), v = r('.st-vues'), o = r('.st-ok'), b = r('.pc-barre');
        return [v.top <= b.bottom && v.bottom > b.bottom + 20, Math.abs(o.bottom - m.bottom) <= 2, Math.abs(o.width - m.width) <= 20]; });
      pb.push(egal([true, true, true], await colles(), largeur + ' px, au milieu du texte : pastilles sous la barre, choix collé en bas, sur toute la largeur'));
      await p.click('[data-st-vue="actuelle"]');
      pb.push(egal(true, await p.evaluate(() => { const t = document.querySelector('.pc-st-texte').getBoundingClientRect(); return t.top > document.querySelector('.pc-barre').getBoundingClientRect().bottom && t.bottom < innerHeight; }), largeur + ' px, « Actuelle », plus courte : son texte à l\'écran'));
      pb.push(egal([], erreurs, largeur + ' px, longue proposition, erreurs JavaScript'));
      await ctx.close();
    }

    // 8. Première stratégie : rien à comparer, pas de pastilles ; « Annuler » et « Enregistrer ».
    d = copie(); d.courses.find(c => c.id === id(3)).strategie = null;
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(3), 1200, d, {}, PARIS));
    await p.waitForSelector('[data-st="proposer"]'); await p.click('[data-st="proposer"]'); await p.waitForSelector('.st-proposition:not([hidden])');
    pb.push(egal([[], true, false, ['Annuler', 'Enregistrer'], true, true], await choixStrategie(p), 'première stratégie : le texte proposé, « Annuler » et « Enregistrer »'));
    await p.click('[data-st="garder"]');
    pb.push(egal([[[], false, false, [], null, null], 0, true], [await choixStrategie(p), d.ecritures.length, await p.locator('[data-st="proposer"]').isVisible()], 'première stratégie, « Annuler » : rien d\'écrit, « Proposer une stratégie » revenu'));
    pb.push(egal([], erreurs, 'première stratégie, erreurs JavaScript'));
    await ctx.close();
    return pb;
  },
  // Objectif, § 3.9 : Remplir depuis la page de la course ; la fonction « lire-page-course » est remplacée par une réponse fixe.
  // Mode course (§ 3.11) : résumé de la stratégie par l'IA (« OK » le range), puis l'écran unique en Blanc et orange, top départ, passages.
  async modeCourse(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const lac = db.courses.find(c => c.id === id(1));
    lac.strategie = 'Stratégie\n## Bilan\n- Objectif 2:45, arrivée visée 2:38.\n\nBoire et manger\n- 500 ml d\'eau par heure.';
    lac.ravitaillements_km = [7.5, 15.5];
    // Les tronçons d'une vraie stratégie (passage cumulé en secondes, allure telle que le texte la donne).
    const T = [[0, 2.9, 870, '5:00'], [2.9, 7.5, 3354, '9:00'], [7.5, 12.1, 4918, '5:40'], [12.1, 15.5, 5905, '4:50'], [15.5, 16.9, 6327, '5:30/4:50'], [16.9, 17.9, 6867, 'marche']];
    const RESUME = { troncons: T.map(([du_km, au_km, temps_s, allure]) => ({ du_km, au_km, temps_s, allure })),
      eau_ml_h: 500, glucides: '30 g toutes les 30 min', consigne: 'Marche dès que la pente dépasse 15 %' };
    const ANCIEN = { passages: [{ km: 6, nom: 'Ravito 1', temps: '0:42' }, { km: 12.5, nom: 'Ravito 2', temps: '1:28' }, { km: 18, nom: 'Ravito 3', temps: '2:05' }, { km: 24, nom: 'Arrivée', temps: '2:38' }], eau_ml_h: 500, glucides: '', consigne: '' };
    const d = JSON.parse(JSON.stringify(db)); d.persister = true; d.ecritures = []; d.appels = [];
    d.relais = corps => { d.appels.push(corps); return { status: 200, body: RESUME, attente: 400 }; };
    const quand = iso => ({ fuseau: 'Europe/Paris', maintenant: new Date(iso), hauteur: 750 });

    // 1. Page de la course (téléphone) : la pastille « Mode course » sous le titre de la stratégie, à gauche, sans carte ni aperçu, le texte affiché directement ;
    //    stratégie sans tronçons, sans résumé : au toucher, l'écran s'ouvre aussitôt, sans appel, et propose « Préparer avec l'IA » (116) ; touché, l'attente à sa place, le
    //    résumé rangé avec son empreinte, sans aperçu ni OK, puis l'écran se dessine.
    let { p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(1), 390, d, {}, quand('2026-11-14T18:00:00+01:00'));
    await p.waitForSelector('[data-st="mode-course"]');
    pb.push(egal([0, 0, 'Mode course', true, true], await p.evaluate(() => { const b = document.querySelector('.pc-st-tete .st-act [data-st="mode-course"]'), t = document.querySelector('.pc-st-tete'), a = document.querySelector('.st-act');
      return [document.querySelectorAll('.pc-mode-course').length, document.querySelectorAll('.st-digest').length, b && b.textContent.trim(), document.querySelector('.pc-st-texte').getClientRects().length > 0,
        a.getBoundingClientRect().top >= t.querySelector('.mrt-rub-titre').getBoundingClientRect().bottom ? Math.abs(a.getBoundingClientRect().left - t.getBoundingClientRect().left) <= 1 : Math.abs(a.getBoundingClientRect().right - t.getBoundingClientRect().right) <= 1]; }),
      'stratégie sans résumé, téléphone : « Mode course » et les autres actions à droite du titre, ou dessous à gauche si la place manque ; ni carte ni aperçu ; le texte affiché directement'));
    await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco-propose');
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'mode-course-propose-390.png') });
    pb.push(egal([0, 'Ta stratégie n\'a pas de tronçons', 'Pour l\'écran du jour J, il faut des tronçons, des temps de passage, quoi boire et manger. L\'IA les tire de ton texte, sans rien y ajouter.', 'Préparer avec l\'IA', 'mrt-btn mrt-ia', 'Modifier ma stratégie', 1, 0, false],
      await p.evaluate(n => { const t = s => (document.querySelector(s) || {}).textContent; return [n, t('.mco-propose-t'), document.querySelectorAll('.mco-propose p')[1].textContent, t('[data-mco="preparer"]'), document.querySelector('[data-mco="preparer"]').className, t('[data-mco="modifier"]'),
        document.querySelectorAll('.mco [data-mco="fermer"]').length, document.querySelectorAll('.mco-troncon, .mco-chrono').length, document.querySelector('.mco').scrollWidth > innerWidth]; }, d.appels.length),
      'stratégie sans tronçons : l\'écran s\'ouvre sans appel, dit ce qui manque et propose « Préparer avec l\'IA » ou « Modifier ma stratégie »'));
    await p.click('[data-mco="preparer"]'); await p.waitForSelector('.mco .mrt-patience-bloc');
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'attente-mode-course-390.png') });
    pb.push(egal(['Préparation du mode course avec l\'IA…', 0, 1], [(await p.textContent('.mco .mrt-patience-bloc')).trim(), await p.locator('.mco-troncon').count(), await p.locator('.mco [data-mco="fermer"]').count()],
      '« Préparer avec l\'IA » : l\'attente à la place de la proposition (les trois traits, « Préparation du mode course avec l\'IA… »), avec la croix'));
    await p.waitForSelector('.mco-troncon');
    pb.push(egal(['resume', lac.strategie, 6, 0], [d.appels[0] && d.appels[0].mode, d.appels[0] && d.appels[0].strategie, await p.locator('.mco-troncon').count(), await p.locator('.mco-msg, .mco-propose, .mco-maj, .mco .mrt-patience').count()],
      'le texte de la stratégie part à résumer, puis l\'écran se dessine : les six tronçons, plus rien à proposer'));
    const range = (d.ecritures.find(e => e.table === 'courses' && e.corps && e.corps.strategie_course) || {}).corps;
    pb.push(egal([6, 500, true], [range && range.strategie_course.troncons.length, range && range.strategie_course.eau_ml_h, !!(range && range.strategie_course.source)], 'le résumé est rangé avec la course (avec l\'empreinte du texte), sans « OK »'));
    await p.click('[data-mco="fermer"]'); await p.waitForTimeout(100);
    pb.push(egal([0, 0, true], [await p.locator('.mco').count(), await p.locator('.st-digest').count(), await p.locator('.mc-voile .pc-titre').count() > 0], 'fermé : la page de la course, toujours sans aperçu'));
    await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco-troncon');
    pb.push(egal([1, 0, []], [d.appels.length, await p.locator('.mco-msg, .mco-propose, .mco-maj').count(), erreurs], 'second toucher : le résumé rangé s\'ouvre directement, sans nouvel appel'));
    await ctx.close();

    // « Modifier ma stratégie » : l'écran se ferme, la stratégie s'ouvre à l'écriture ; aucun appel.
    {
      const m = JSON.parse(JSON.stringify(db)); m.appels = []; m.relais = corps => { m.appels.push(corps); return { status: 200, body: RESUME }; };
      const o = await ouvrirParcours(nav, 'course.html?id=' + id(1), 390, m, {}, quand('2026-11-14T18:00:00+01:00'));
      await o.p.waitForSelector('[data-st="mode-course"]'); await o.p.click('[data-st="mode-course"]'); await o.p.click('[data-mco="modifier"]');
      await o.p.waitForFunction(() => [...document.querySelectorAll('.pc-strategie textarea')].some(x => x.getClientRects().length));
      pb.push(egal([0, 0, []], [await o.p.locator('.mco').count(), m.appels.length, o.erreurs], '« Modifier ma stratégie » : l\'écran fermé, la stratégie à l\'écriture, aucun appel'));
      await o.ctx.close();
    }

    // 1 bis. Ordinateur : la fenêtre de la taille d'un téléphone sur un fond assombri ; Échap la ferme.
    const deja = JSON.parse(JSON.stringify(db)); deja.courses.find(c => c.id === id(1)).strategie_course = Object.assign({ source: '0' }, RESUME);
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(1), 1280, deja, {}, quand('2026-11-14T18:00:00+01:00')));
    await p.waitForSelector('[data-st="mode-course"]');
    await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco');
    pb.push(egal([true, 390, 1], await p.evaluate(() => { const m = document.querySelector('.mco'), r = m.getBoundingClientRect(); return [m.classList.contains('mco-fenetre'), Math.round(r.width), document.querySelectorAll('.mco-fond').length]; }),
      'ordinateur : le mode course s\'ouvre en fenêtre de 390 px sur un fond assombri'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    pb.push(egal([0, 0], [await p.locator('.mco').count(), await p.locator('.mco-fond').count()], 'Échap ferme la fenêtre et le fond'));
    await ctx.close();

    // 1 ter. Résumé à jour d'un seul passage (l'arrivée) : « Refaire avec l'IA » dit son nom, « IA » seul en Accent ; l'écran s'ouvre sans appel ni attente,
    //       avec eau, glucides (entiers) et consigne.
    const emp = t => { let h = 5381; for (const ch of String(t || '')) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return String(h >>> 0); };
    const un = JSON.parse(JSON.stringify(db)); un.appels = []; un.relais = corps => { un.appels.push(corps); return { status: 200, body: RESUME }; };
    un.courses.find(c => c.id === id(1)).strategie_course = { source: emp(lac.strategie), troncons: [{ du_km: 0, au_km: 24, temps_s: 9480, allure: '6:30' }], eau_ml_h: 475, glucides: '40 à 60 g par heure, toutes les 20-30 min', consigne: 'Pars à 7:00 par km' };
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(1), 1200, un, {}, quand('2026-11-14T18:00:00+01:00')));
    await p.waitForSelector('[data-st="mode-course"]');
    pb.push(egal(['mrt-btn mrt-ia', 'Refaire avec l\'IA', 'Refaire la stratégie avec l\'IA', 'IA', true, false], await p.evaluate(() => { const b = document.querySelector('[data-st="proposer"]'), ia = b.querySelector('.mrt-ia-mot'), c = e => getComputedStyle(e).color;
      const t = document.createElement('i'); t.style.color = 'var(--accent)'; document.body.append(t); const accent = c(t); t.remove();
      return [b.className, b.textContent, b.title, ia.textContent, c(ia) === accent, c(b) === accent]; }), 'avec une stratégie : « Refaire avec l\'IA », « IA » seul en Accent'));
    await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco-troncon');
    pb.push(egal([0, 0, 1, true], [un.appels.length, await p.locator('.mco-msg').count(), await p.locator('.mco-troncon').count(),
      /475 ml\/h/.test(await p.textContent('.mco-nutri')) && /40 à 60 g par heure, toutes les 20-30 min/.test(await p.textContent('.mco-nutri'))], 'résumé à jour : l\'écran s\'ouvre sans appel ; un tronçon, eau et glucides entiers'));
    await ctx.close();

    // 2. L'écran, le jour de la course, avant le top départ : un seul écran (pas de défilement), fond blanc, chrono sur l'heure prévue.
    //    Résumé fait d'après un autre texte : il s'ouvre quand même, la ligne (117) propose de le mettre à jour ; jamais d'office.
    const avec = JSON.parse(JSON.stringify(db)); avec.persister = true; avec.ecritures = []; avec.appels = []; avec.relais = corps => { avec.appels.push(corps); return { status: 200, body: RESUME, attente: 400 }; };
    avec.courses.find(c => c.id === id(1)).strategie_course = Object.assign({ source: 'autre' }, RESUME, { consigne: 'Ancienne consigne' });
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(1), 390, avec, {}, quand('2026-11-15T10:27:15+01:00')));
    await p.waitForSelector('[data-st="mode-course"]');
    await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco-troncon');
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'mode-course-change-390.png') });
    const maj = () => p.evaluate(() => { const m = document.querySelector('.mco-maj'), e = document.querySelector('.mco'); return m ? [m.textContent.replace(/\s+/g, ' ').trim(), e.scrollHeight <= innerHeight + 1, e.scrollWidth <= innerWidth] : null; });
    pb.push(egal([0, 6, '« Ancienne consigne »', ['Ta stratégie a changé depuis.Mettre à jour avec l\'IA', true, true]], [avec.appels.length, await p.locator('.mco-troncon').count(), (await p.textContent('.mco-consigne')).trim(), await maj()],
      'stratégie changée : l\'ancien écran s\'ouvre sans appel, « Ta stratégie a changé depuis. » et « Mettre à jour avec l\'IA », toujours sans défilement'));
    // Au top départ, la ligne disparaît : plus rien à préparer en course.
    await p.click('[data-mco="top"]'); await p.waitForFunction(() => document.querySelector('.mco-top span'));
    pb.push(egal(null, await maj(), 'top départ : la ligne de mise à jour a disparu'));
    await p.evaluate(k => localStorage.removeItem(k), 'mrt-top-' + id(1)); await p.click('[data-mco="fermer"]'); await p.click('[data-st="mode-course"]');
    await p.click('[data-mco="preparer"]'); await p.waitForSelector('.mco-maj .mrt-patience');
    const lisible = await p.locator('.mco-troncon').count();
    await p.waitForSelector('.mco-maj', { state: 'detached' });
    pb.push(egal([6, 1], [lisible, avec.appels.length], 'mise à jour demandée : un appel, l\'attente dans la ligne, l\'écran reste lisible ; faite, la ligne a disparu'));
    const ecran = await p.evaluate(() => { const m = document.querySelector('.mco'), t = s => (m.querySelector(s) || {}).textContent.replace(/\s+/g, ' ').trim();
      return [m.classList.contains('t-blanc-orange'), getComputedStyle(m).backgroundColor, m.scrollHeight <= innerHeight + 1, t('.mco-chrono .mco-grand').slice(0, 5), t('.mco-ou'), [...m.querySelector('.mco-tete').children].map(x => x.textContent).join(' '),
        [...m.querySelectorAll('.mco-troncon')].map(l => { const g = l.querySelector('.mco-ico'), z = g && g.getBoundingClientRect(), k = l.querySelector('.mco-km').getBoundingClientRect();
          return [...l.children].map(x => x.textContent.trim()).join('|') + (g ? (z.right <= k.right + 0.5 ? ' 💧' : ' goutte coupée') : ''); }),
        document.querySelectorAll('.mco-troncon.is-encours').length, t('.mco-nutri'), t('.mco-consigne')]; });
    pb.push(egal([true, 'rgb(255, 255, 255)', true, '1:27:', 'Tronçon 4 · fin dans 11 min', 'N° Km Passage Allure',
      ['1|0 → 2,9|14:30|5:00', '2|2,9 → 7,5|55:54|9:00 💧', '3|7,5 → 12,1|1:21:58|5:40', '4|12,1 → 15,5|1:38:25|4:50 💧', '5|15,5 → 16,9|1:45:27|5:30/4:50', '6|16,9 → 17,9|1:54:27|marche'],
      1, '500 ml/h · 30 g toutes les 30 min', '« Marche dès que la pente dépasse 15 % »'], ecran,
      'mode course : Blanc et orange, un seul écran, chrono depuis le départ prévu (9 h), où j\'en suis (déduit du temps), tous les tronçons (km, passage, allure, goutte aux ravitaillements), boire et manger, consigne'));
    // Toucher le tronçon 1 « fini » : il passe en fait, l'écart s'affiche (retard : 1:27 contre 14:30), le tronçon en cours devient le 2.
    await p.click('[data-mco-troncon="0"]');
    pb.push(egal([true, '✓', '5:00', true, true], await p.evaluate(() => [document.querySelector('[data-mco-troncon="0"]').classList.contains('is-fait'), document.querySelector('[data-mco-troncon="0"] span').textContent, document.querySelector('[data-mco-troncon="0"] .mco-allure').textContent, document.querySelector('[data-mco-troncon="1"]').classList.contains('is-encours'),
      /^Tronçon 2 · .* · \d+ min de retard$/.test(document.querySelector('.mco-ou').textContent.replace(/\s+/g, ' ').trim())]), 'toucher un tronçon : fini (✓ à la place de son numéro), le suivant est en cours, retard calculé'));
    // Top départ : le chrono repart de zéro, les tronçons touchés sont remis à zéro.
    await p.click('[data-mco="top"]'); await p.waitForTimeout(100);
    pb.push(egal(['0:00:00', 0, true], await p.evaluate(() => [document.querySelector('.mco-chrono .mco-grand').textContent, document.querySelectorAll('.mco-troncon.is-fait').length,
      /^Parti à/.test(document.querySelector('.mco-top span').textContent)]), 'top départ : le chrono repart de maintenant, plus de tronçon touché'));
    await p.click('[data-mco="fermer"]');
    pb.push(egal([0, true, []], [await p.locator('.mco').count(), await p.locator('.mc-voile .pc-titre').count() > 0, erreurs], 'la croix ferme le mode course, la page de la course reste'));
    await ctx.close();

    // 3. IA du mois épuisée : sans résumé, le message sous la proposition, dans l'écran du mode course (la croix le ferme) ; avec un ancien résumé, c'est lui qui s'ouvre.
    const plaf = JSON.parse(JSON.stringify(db)); plaf.relais = () => ({ status: 429, body: { code: 'plafond', prochaine: '2026-12-01' } });
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(1), 390, plaf, {}, quand('2026-11-14T18:00:00+01:00')));
    await p.waitForSelector('[data-st="mode-course"]'); await p.click('[data-st="mode-course"]'); await p.click('[data-mco="preparer"]');
    await p.waitForFunction(() => /épuisée/.test((document.querySelector('.mco-msg') || {}).textContent || ''));
    pb.push(egal(['Ton IA du mois est épuisée, elle revient le 1er déc.', 0, true], [(await p.textContent('.mco-msg')).replace(/[\u00a0\u202f]/g, ' ').trim(), await p.locator('.mco-troncon').count(), await p.locator('[data-mco="modifier"]').isVisible()],
      'IA du mois épuisée, pas de résumé : le message sous la proposition, sans passages ; « Modifier ma stratégie » reste'));
    await p.click('[data-mco="fermer"]'); await p.waitForTimeout(100);
    pb.push(egal([0, true], [await p.locator('.mco').count(), await p.locator('.mc-voile .pc-titre').count() > 0], 'la croix ferme l\'écran, la page de la course reste'));
    await ctx.close();
    const ancien = JSON.parse(JSON.stringify(plaf)); ancien.courses.find(c => c.id === id(1)).strategie_course = Object.assign({ source: emp(lac.strategie) }, ANCIEN);
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(1), 390, ancien, {}, quand('2026-11-15T09:30:00+01:00')));
    await p.waitForSelector('[data-st="mode-course"]'); await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco-troncon');
    pb.push(egal(['Cet écran peut être complété.Compléter avec l\'IA', 4, '6 → 12,5', '1:28:00'], [(await p.textContent('.mco-maj')).trim(), await p.locator('.mco-troncon').count(), (await p.textContent('[data-mco-troncon="1"] .mco-km')).trim(), (await p.textContent('[data-mco-troncon="1"] .mco-pass')).trim()],
      'IA du mois épuisée, ancien résumé (ravitaillements seuls) : il s\'ouvre quand même, lu en tronçons d\'un passage au suivant ; « Compléter avec l\'IA »'));
    await ctx.close();

    // 3 bis. Le texte fait foi : un passage mal repris par le résumé est remplacé par celui du bloc (« passage visé : 1:56:40 ») ; une allure absente
    //    du texte se déduit des deux passages, précédée de « ≈ ».
    const foi = JSON.parse(JSON.stringify(db)), lacF = foi.courses.find(c => c.id === id(1));
    lacF.strategie = '## Bilan\n- Objectif.\n\n## Départ · km 0 à 3\n- Plat ; passage visé : 21:00.\n- Pars à 7:00 par km.\n\n## Vallonné · km 3 à 7\n- Passage visé : 48:20.\n- Garde l\'effort.\n\n' +
      '## Milieu · km 7 à 13\n- Passage visé : 1:29:20.\n- Tiens 6:50 par km.';
    lacF.ravitaillements_km = [];
    lacF.strategie_course = { source: emp(lacF.strategie), troncons: [{ du_km: 0, au_km: 3, temps_s: 1260, allure: '7:00' }, { du_km: 3, au_km: 7, temps_s: 2900, allure: '' },
      { du_km: 7, au_km: 13, temps_s: 5000, allure: '6:50' }], eau_ml_h: null, glucides: '', consigne: '' };
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(1), 390, foi, {}, quand('2026-11-14T18:00:00+01:00')));
    await p.waitForSelector('[data-st="mode-course"]'); await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco-troncon');
    pb.push(egal(['1|0 → 3|21:00|7:00', '2|3 → 7|48:20|≈6:50', '3|7 → 13|1:29:20|6:50'],
      await p.evaluate(() => [...document.querySelectorAll('.mco-troncon')].map(l => [...l.children].map(x => x.textContent.trim()).join('|'))),
      'le texte fait foi : passage repris du bloc, allure absente déduite des passages (≈)'));
    await ctx.close();

    // 3 ter. Sans résumé, ou fait d'après un autre texte : les tronçons du texte lui-même (deux au moins avec leur passage visé), sans appel ; « Compléter » ou « Mettre à jour ».
    for (const [quoi, resume, attendue] of [['sans résumé', null, 'Cet écran peut être complété.Compléter avec l\'IA'], ['texte changé', Object.assign({ source: 'autre' }, RESUME), 'Ta stratégie a changé depuis.Mettre à jour avec l\'IA']]) {
      const lu = JSON.parse(JSON.stringify(foi)); lu.appels = []; lu.relais = corps => { lu.appels.push(corps); return { status: 200, body: RESUME }; };
      lu.courses.find(c => c.id === id(1)).strategie_course = resume;
      ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'course.html?id=' + id(1), 390, lu, {}, quand('2026-11-14T18:00:00+01:00')));
      await p.waitForSelector('[data-st="mode-course"]'); await p.click('[data-st="mode-course"]'); await p.waitForSelector('.mco-troncon');
      pb.push(egal([['1|0 → 3|21:00|7:00', '2|3 → 7|48:20|≈6:50', '3|7 → 13|1:29:20|6:50'], attendue, 0, []],
        [await p.evaluate(() => [...document.querySelectorAll('.mco-troncon')].map(l => [...l.children].map(x => x.textContent.trim()).join('|'))), (await p.textContent('.mco-maj')).trim(), lu.appels.length, erreurs],
        quoi + ' : les tronçons lus dans le texte de la stratégie, aucun appel, l\'IA proposée'));
      await ctx.close();
    }

    // 4. Le jour de la course, En un coup d'œil : « C'est aujourd'hui » porte le mode course dans la carte, sans bouton ; « Plein écran » ouvre l'écran.
    const jourJ = JSON.parse(JSON.stringify(db)); jourJ.courses.find(c => c.id === id(1)).strategie_course = Object.assign({ source: 'autre' }, RESUME);
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'index.html', 1200, jourJ, { 'mrt-jourj': id(1) + '|2026-11-15' }, quand('2026-11-15T10:27:15+01:00')));
    await p.waitForSelector('.ac-mode-course.mco .mco-troncon');
    pb.push(egal(['C\'est aujourd\'hui', 6, 0, 0], [(await p.textContent('[data-bloc="prochaine"] .ac-titre span')).trim(), await p.locator('.ac-mode-course .mco-troncon').count(),
      await p.locator('.ac-mode-course [data-st="mode-course"]').count(), await p.locator('.ac-mode-course .mco-maj').count()], 'jour J : « C\'est aujourd\'hui », les six tronçons dans la carte, pas de bouton ni de mise à jour'));
    await p.click('.ac-mode-course [data-mco="plein"]'); await p.waitForSelector('body > .mco');
    pb.push(egal(1, await p.locator('body > .mco').count(), '« Plein écran » ouvre l\'écran du mode course'));
    await ctx.close();

    // 4 bis. La veille : la carte reste « Prochaine course », sans mode course.
    ({ p, ctx, erreurs } = await ouvrirParcours(nav, 'index.html', 1200, jourJ, { 'mrt-jourj': id(1) + '|2026-11-14' }, quand('2026-11-14T10:27:15+01:00')));
    await p.waitForTimeout(800);
    pb.push(egal(0, await p.locator('.ac-mode-course').count(), 'la veille : pas de mode course dans la carte'));
    await ctx.close();
    return pb;
  },

  async remplir(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const commun = { course: 'Trail des Hauts', lieu: 'Mont-Clair', type: 'trail', description: '', lien: 'https://example.org/hauts', ouverture_inscriptions: '2026-12-01', ouverture_heure: '', inscription: 'https://example.org/hauts/inscription', dmoins: '' };
    const DEUX = { parcours: [Object.assign({}, commun, { parcours: 'Le 25', date: '2027-06-13', heure: '09:00', format: '', distance: '25', dplus: '900', prix: '35' }),
      Object.assign({}, commun, { parcours: 'Le 50', date: '2027-06-12', heure: '06:00', format: '', distance: '50', dplus: '2400', prix: '60' })] };
    const copie = rep => { const d = JSON.parse(JSON.stringify(db)); d.persister = true; d.ecritures = []; d.appels = [];
      d.relais = corps => { d.appels.push(corps); return rep || { status: 200, body: DEUX }; }; return d; };
    const v = (p, k) => p.inputValue('#fc-' + k);
    const msg = p => p.evaluate(() => (document.querySelector('.fc-rp-msg') || {}).textContent || '');
    const remplis = p => p.evaluate(() => [...document.querySelectorAll('.fc-rempli [data-k]')].map(e => e.dataset.k));
    const vue = p => p.evaluate(() => ['.fc-rp-ferme', '.fc-rp-ouvert', '.fc-rp-choix'].filter(s => !document.querySelector(s).hidden).map(s => s.slice(7)));
    const ajouter = async (largeur, d) => {
      const o = await ouvrir(nav, 'objectif.html', largeur, d, {}, PARIS);
      await o.p.click('[data-cs="ajouter"]'); await o.p.waitForSelector('.fc-fiche');
      return o;
    };
    const coller = async (p, texte) => {
      await p.click('[data-fc="rp-ouvrir"]');
      await p.fill('.fc-rp-texte', texte);
      await p.click('[data-fc="rp-remplir"]');
    };

    // 1. L'encart en tête de la fiche ; « Remplir » grisé tant que la zone est vide ; deux parcours : le choix.
    let d = copie();
    let { p, ctx, erreurs } = await ajouter(1200, d);
    pb.push(egal(['Tu as la page de la course (Finishers, site officiel…) ?', 'Remplir depuis la page de la course', ['ferme'], true],
      [await p.textContent('.fc-rp-phrase'), await p.textContent('[data-fc="rp-ouvrir"]'), await vue(p),
        await p.evaluate(() => { const r = document.querySelector('.fc-remplir'); return r.compareDocumentPosition(document.querySelector('.fc-bloc')) === Node.DOCUMENT_POSITION_FOLLOWING; })],
      'ajout : l\'encart avant le bloc Course, fermé'));
    await p.click('[data-fc="rp-ouvrir"]');
    pb.push(egal([['ouvert'], true, 'Colle ici le texte de la page'], [await vue(p), await p.isDisabled('[data-fc="rp-remplir"]'), await p.getAttribute('.fc-rp-texte', 'placeholder')], 'ouvert : consigne, zone de collage, « Remplir » grisé'));
    await p.fill('.fc-rp-texte', 'Trail des Hauts, édition 2027 : Le 25 et Le 50…');
    await p.click('[data-fc="rp-remplir"]');
    await p.waitForSelector('.fc-rp-choix:not([hidden])');
    pb.push(egal(['Plusieurs épreuves trouvées : laquelle ?', ['Le 25 · 25 km · 900 m D+', 'Le 50 · 50 km · 2 400 m D+']],
      [await p.textContent('.fc-rp-question'), await p.evaluate(() => [...document.querySelectorAll('[data-rp]')].map(b => b.textContent))], 'deux parcours : la question et un bouton par parcours'));
    const appel = d.appels[0] || {};
    pb.push(egal([1, 'Trail des Hauts, édition 2027 : Le 25 et Le 50…', '2026-10-20', true, true],
      [d.appels.length, appel.texte, appel.aujourdhui, (appel.types || []).some(t => t.id === 'trail'), (appel.formats || []).some(f => f.id === 'trail_long' && f.type === 'trail')], 'appel : le texte, la date du jour, les types et les formats'));
    await p.click('[data-rp="1"]');
    const champs = ['course', 'parcours', 'date', 'heure', 'lieu', 'type', 'format', 'distance', 'dplus', 'lien', 'ouverture_inscriptions', 'inscription', 'prix', 'statut', 'objectif_type', 'inscrit'];
    const lu = async () => { const o = {}; for (const k of champs) o[k] = k === 'inscrit' ? await p.isChecked('#fc-inscrit') : await v(p, k); return o; };
    pb.push(egal({ course: 'Trail des Hauts', parcours: 'Le 50', date: '2027-06-12', heure: '06:00', lieu: 'Mont-Clair', type: 'trail', format: 'trail_long', distance: '50', dplus: '2400',
      lien: 'https://example.org/hauts', ouverture_inscriptions: '2026-12-01', inscription: 'https://example.org/hauts/inscription', prix: '60', statut: 'confirmee', objectif_type: '', inscrit: false }, await lu(),
      '« Le 50 » : la fiche remplie ; statut, objectif et « Inscrit » inchangés'));
    pb.push(egal([['course', 'parcours', 'date', 'type', 'distance', 'dplus', 'heure', 'lieu', 'lien', 'ouverture_inscriptions', 'inscription', 'prix'], ['ferme'], '12 champs remplis : vérifie-les avant d\'enregistrer.'],
      [await remplis(p), await vue(p), await msg(p)],
      'liseré sur les champs remplis, encart replié, message'));
    pb.push(egal([false, false], await p.evaluate(() => [document.querySelector('#fc-course').closest('.fc-grille').hidden, document.querySelector('.fc-bloc-titre[data-bloc="plus"]').nextElementSibling.hidden]), 'Course et « Plus de détails » ouverts'));
    pb.push(egal(true, await p.evaluate(() => getComputedStyle(document.getElementById('fc-distance')).borderTopColor === getComputedStyle(document.querySelector('.fc-oblig')).color), 'liseré en Accent'));
    await p.fill('#fc-distance', '51');
    pb.push(egal(false, (await remplis(p)).includes('distance'), 'distance changée à la main : plus de liseré'));
    await p.click('.fc-plein');
    await p.waitForSelector('.fc-fiche', { state: 'detached' });
    const ins = (d.ecritures.find(e => e.methode === 'POST' && e.table === 'courses') || {}).corps || {};
    pb.push(egal({ course: 'Trail des Hauts', parcours: 'Le 50', date: '2027-06-12', heure: '06:00', lieu: 'Mont-Clair', format: 'trail_long', distance: 51, dplus: 2400, prix: 60, ouverture_inscriptions: '2026-12-01', statut: 'confirmee' },
      (({ course, parcours, date, heure, lieu, format, distance, dplus, prix, ouverture_inscriptions, statut }) => ({ course, parcours, date, heure, lieu, format, distance, dplus, prix, ouverture_inscriptions, statut }))(ins), '« Enregistrer » : la course rangée avec les valeurs affichées'));
    pb.push(egal([], erreurs, 'remplir, erreurs JavaScript'));
    await ctx.close();

    // 2. Un seul parcours ; un nom déjà saisi reste ; format hors liste et lien sans https:// laissés de côté, date passée aussi.
    const UN = { parcours: [Object.assign({}, commun, { parcours: '', date: '2026-06-13', heure: '9h', format: 'trail_inconnu', distance: '25,5', dplus: '900 ', prix: '', lien: 'example.org/hauts', inscription: 'ftp://x' })] };
    d = copie({ status: 200, body: UN });
    ({ p, ctx, erreurs } = await ajouter(1200, d));
    await p.fill('#fc-course', 'Trail des Hautes Terres');
    await coller(p, 'texte');
    await p.waitForFunction(() => /rempli/.test((document.querySelector('.fc-rp-msg') || {}).textContent || ''));
    pb.push(egal({ course: 'Trail des Hautes Terres', lieu: 'Mont-Clair', type: 'trail', format: 'trail_court', distance: '25,5', dplus: '900', date: '', heure: '', lien: '', inscription: '', msg: '5 champs remplis : vérifie-les avant d\'enregistrer.' },
      { course: await v(p, 'course'), lieu: await v(p, 'lieu'), type: await v(p, 'type'), format: await v(p, 'format'), distance: await v(p, 'distance'), dplus: await v(p, 'dplus'), date: await v(p, 'date'), heure: await v(p, 'heure'), lien: await v(p, 'lien'), inscription: await v(p, 'inscription'), msg: await msg(p) },
      'un parcours : rempli aussitôt (lieu, type, distance, D+, ouverture ; le format suit la distance) ; le nom saisi reste ; date passée, format hors liste et liens illisibles laissés de côté, sans message'));
    // Recommencer : seuls les champs encore vides sont remplis ; rien à ajouter.
    d.relais = () => ({ status: 200, body: { parcours: [Object.assign({}, commun, { parcours: '', date: '', heure: '', format: '', distance: '30', dplus: '', prix: '', lien: '', inscription: '', ouverture_inscriptions: '' , lieu: 'Ailleurs', course: 'Autre' })] } });
    await coller(p, 'autre texte');
    await p.waitForFunction(() => /Aucune/.test((document.querySelector('.fc-rp-msg') || {}).textContent || ''));
    pb.push(egal(['Aucune information à ajouter n\'a été trouvée dans ce texte.', '25,5', 'Mont-Clair'], [await msg(p), await v(p, 'distance'), await v(p, 'lieu')], 'tout déjà rempli : message, rien de changé'));
    await ctx.close();

    // 3. Mois seul, réponse vide, compte non pilote, panne ; « Fermer ».
    d = copie({ status: 200, body: { parcours: [Object.assign({}, commun, { parcours: '', date: '2027-07', heure: '08:00', format: '', distance: '', dplus: '', prix: '', ouverture_inscriptions: '2027-01' })] } });
    ({ p, ctx, erreurs } = await ajouter(1200, d));
    await coller(p, 'texte');
    await p.waitForFunction(() => /rempli/.test((document.querySelector('.fc-rp-msg') || {}).textContent || ''));
    pb.push(egal([true, '2027-07', '', true, '2027-01'], [await p.isChecked('#fc-date_approx'), await v(p, 'date'), await v(p, 'heure'), await p.isChecked('#fc-ouverture_approx'), await v(p, 'ouverture_inscriptions')],
      'mois seul : « Seul le mois est connu » coché, sans heure (date et ouverture)'));
    await ctx.close();
    for (const [rep, texte] of [[{ status: 200, body: { parcours: [] } }, 'Aucune information à ajouter n\'a été trouvée dans ce texte.'], [{ status: 403, body: { code: 'reserve' } }, 'Réservé aux comptes pilotes pour l\'instant.'],
      [{ status: 429, body: { code: 'plafond', prochaine: '2026-11-01' } }, 'Ton IA du mois est épuisée, elle revient le 1er nov.'],
      [{ status: 502, body: { code: 'ia' } }, 'La lecture n\'a pas abouti. Réessaie dans un moment, ou remplis la fiche à la main.']]) {
      d = copie(rep);
      ({ p, ctx, erreurs } = await ajouter(1200, d));
      await coller(p, 'texte');
      await p.waitForFunction(t => ((document.querySelector('.fc-rp-msg') || {}).textContent || '').replace(/[\u00a0\u202f]/g, ' ') === t, texte);
      pb.push(egal([texte, ''], [await msg(p), await v(p, 'course')], 'réponse ' + rep.status + (rep.body.code ? ' ' + rep.body.code : ' vide') + ' : message, fiche inchangée'));
      await ctx.close();
    }
    d = copie();
    ({ p, ctx } = await ajouter(1200, d));
    await p.click('[data-fc="rp-ouvrir"]'); await p.fill('.fc-rp-texte', 'texte');
    await p.click('.fc-rp-ouvert [data-fc="rp-fermer"]');
    pb.push(egal([['ferme'], '', '', 0], [await vue(p), await p.inputValue('.fc-rp-texte'), await v(p, 'course'), d.appels.length], '« Fermer » : l\'encart replié, la zone vidée, la fiche inchangée'));
    await ctx.close();

    // 4. Pas d'encart pour une course existante (crayon) ; téléphone : rien ne dépasse.
    ({ p, ctx } = await ouvrir(nav, 'course.html?id=' + id(3), 1200, copie(), {}, PARIS));
    await toutModifier(p); await p.waitForSelector('.fc-fiche');
    pb.push(egal(0, await p.locator('.fc-remplir').count(), 'course existante : pas d\'encart'));
    await ctx.close();
    ({ p, ctx, erreurs } = await ajouter(390, copie()));
    await coller(p, 'texte');
    await p.waitForSelector('.fc-rp-choix:not([hidden])');
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'remplir-telephone.png') });
    pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth || [...document.querySelectorAll('.fc-remplir, .fc-remplir *')].some(e => e.getBoundingClientRect().right > window.innerWidth + 0.5)), 'téléphone : rien ne dépasse'));
    pb.push(egal([], erreurs, 'téléphone, erreurs JavaScript'));
    await ctx.close();
    return pb;
  },
};
